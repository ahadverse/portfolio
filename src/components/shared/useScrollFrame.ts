"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Calls `onFrame` once on mount, then at most once per animation frame while
 * the page scrolls, the window resizes or the page changes height (images and
 * sections loading in). Read `window.scrollY` etc. inside `onFrame`.
 *
 * Write straight to the DOM (or set state only when a value actually changes)
 * from the callback so scrolling never triggers a re-render per frame.
 */
export function useScrollFrame(onFrame: () => void) {
  const frame = useEffectEvent(onFrame);

  useEffect(() => {
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        frame();
      });
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resizeObserver.disconnect();
    };
  }, []);
}
