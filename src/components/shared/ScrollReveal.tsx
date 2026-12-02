"use client";

import { useEffect } from "react";

/**
 * Scroll reveal. Any element with a `data-reveal` attribute starts hidden and
 * fades / slides in the first time it scrolls into view (the animation itself
 * lives in globals.css).
 *
 * It works on attributes rather than wrapper components on purpose: wrapping
 * would break `position: sticky` children and shift the layout. Elements that
 * show up later (a list expanding, a route change) are picked up as well.
 *
 * When several elements come into view in the same moment (page load) they are
 * staggered top to bottom instead of all appearing at once.
 */

const STAGGER_MS = 70;
const MAX_STEPS = 6;

export default function ScrollReveal() {
  useEffect(() => {
    // Reveals a little after the element's top edge enters the screen, so it
    // is not already half way up by the time it animates.
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top ||
              a.boundingClientRect.left - b.boundingClientRect.left
          )
          .forEach((entry, i) => {
            const el = entry.target as HTMLElement;
            el.style.setProperty(
              "--reveal-delay",
              `${Math.min(i, MAX_STEPS) * STAGGER_MS}ms`
            );
            el.setAttribute("data-revealed", "");
            io.unobserve(el);
          });
      },
      { rootMargin: "0px 0px -48px 0px" }
    );

    const watch = (root: Element | Document) => {
      if (root instanceof Element && root.matches("[data-reveal]")) {
        if (!root.hasAttribute("data-revealed")) io.observe(root);
      }
      root
        .querySelectorAll("[data-reveal]:not([data-revealed])")
        .forEach((el) => io.observe(el));
    };

    watch(document);

    const mutations = new MutationObserver((records) => {
      records.forEach((record) =>
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) watch(node);
        })
      );
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mutations.disconnect();
    };
  }, []);

  return null;
}
