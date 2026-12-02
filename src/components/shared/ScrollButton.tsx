"use client";

import { useEffect, useRef, useState } from "react";
import { FiArrowUp } from "react-icons/fi";

/**
 * Scroll-to-top button with a circular progress ring: the ring fills up as you
 * scroll down the page (empty at the top, full at the bottom). Appears once
 * you have scrolled a little.
 */

const SIZE = 48; // outer size, px
const STROKE = 3; // ring thickness, px
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SHOW_AFTER_PX = 100;
const DISC = SIZE - 2 * STROKE - 6; // the blue button inside the ring

const ScrollButton = () => {
  const ringRef = useRef<SVGCircleElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      // Written straight to the DOM: no React re-render on every scroll tick.
      ringRef.current?.style.setProperty(
        "stroke-dashoffset",
        String(CIRCUMFERENCE * (1 - progress))
      );
      setVisible(window.scrollY > SHOW_AFTER_PX);
    };

    // One update per frame, however many events fire.
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    schedule(); // initial state (the page may load already scrolled)
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Page height changes as images and sections load: keep the ring accurate.
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resizeObserver.disconnect();
    };
  }, []);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <button
      type='button'
      aria-label='Scroll to top'
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={scrollToTop}
      style={{ width: SIZE, height: SIZE }}
      className={`bg-theme fixed right-5 bottom-5 z-40 grid cursor-pointer place-items-center rounded-full shadow-lg transition-all duration-300 hover:scale-105 ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      {/* Progress ring. Rotated so it starts at 12 o'clock. */}
      <svg
        className='absolute inset-0 -rotate-90'
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden='true'
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill='none'
          stroke='var(--border)'
          strokeWidth={STROKE}
        />
        <circle
          ref={ringRef}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill='none'
          stroke='var(--primary)'
          strokeWidth={STROKE}
          strokeLinecap='round'
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE}
        />
      </svg>

      <span
        className='bg-primary grid place-items-center rounded-full text-white'
        style={{ width: DISC, height: DISC }}
      >
        <FiArrowUp size={18} />
      </span>
    </button>
  );
};

export default ScrollButton;
