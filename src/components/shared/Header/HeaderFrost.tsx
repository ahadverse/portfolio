"use client";

import { useRef } from "react";
import { useScrollFrame } from "../useScrollFrame";

/** Scrolled further than this and the header turns into frosted glass. */
const SCROLLED_AFTER_PX = 8;

/**
 * Flags the header (`data-scrolled`) once the page has moved, which globals.css
 * uses for the frosted-glass look. Renders nothing visible; put it inside
 * <header>.
 */
export default function HeaderFrost() {
  const markerRef = useRef<HTMLSpanElement>(null);

  useScrollFrame(() => {
    markerRef.current
      ?.closest("header")
      ?.toggleAttribute("data-scrolled", window.scrollY > SCROLLED_AFTER_PX);
  });

  return <span ref={markerRef} hidden />;
}
