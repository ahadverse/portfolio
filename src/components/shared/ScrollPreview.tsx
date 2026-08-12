"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaPause, FaPlay } from "react-icons/fa";

interface ScrollPreviewProps {
  src: string;
  alt: string;
  speed?: number;
  className?: string;
}

const ScrollPreview: React.FC<ScrollPreviewProps> = ({
  src,
  alt,
  speed = 200,
  className = "",
}) => {
  const windowRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [distance, setDistance] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [frozenOffset, setFrozenOffset] = useState(0);
  const [startOffset, setStartOffset] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const measure = useCallback(() => {
    const viewport = windowRef.current;
    const image = imageRef.current;
    if (!viewport || !image?.naturalWidth) return;

    const renderedHeight =
      (viewport.clientWidth * image.naturalHeight) / image.naturalWidth;
    setDistance(Math.max(0, renderedHeight - viewport.clientHeight));
  }, []);

  const readOffset = useCallback(() => {
    const image = imageRef.current;
    if (!image) return 0;

    const { transform } = getComputedStyle(image);
    if (!transform || transform === "none") return 0;

    try {
      return -new DOMMatrixReadOnly(transform).m42;
    } catch {
      return 0;
    }
  }, []);

  useEffect(() => {
    const viewport = windowRef.current;
    if (!viewport) return;

    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(query.matches);

    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const canScroll = distance > 0 && !prefersReducedMotion;

  const heldOffset = Math.min(frozenOffset, distance);
  const target = isPaused ? heldOffset : isHovered && canScroll ? distance : 0;
  const durationMs = isPaused
    ? 0
    : Math.round((Math.abs(target - startOffset) / speed) * 1000);

  const handleEnter = () => {
    setStartOffset(readOffset());
    setIsHovered(true);
  };

  const handleLeave = () => {
    setStartOffset(readOffset());
    setIsHovered(false);
  };

  const togglePause = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    const current = readOffset();
    setStartOffset(current);

    if (isPaused) {
      setIsPaused(false);
    } else {
      setFrozenOffset(current);
      setIsPaused(true);
    }
  };

  return (
    <div
      ref={windowRef}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className={`group relative overflow-hidden bg-theme-secondary ${className}`}
    >
      <img
        ref={imageRef}
        src={src}
        alt={alt}
        onLoad={measure}
        className='w-full h-auto will-change-transform'
        style={{
          transform: `translateY(-${target}px)`,
          transitionProperty: "transform",
          transitionTimingFunction: "linear",
          transitionDuration: `${durationMs}ms`,
        }}
      />

      {canScroll && (
        <>
          <span className='pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-medium text-white transition-opacity duration-300 group-hover:opacity-0'>
            Hover to scroll
          </span>

          <button
            type='button'
            onClick={togglePause}
            aria-label={isPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
            className={`absolute bottom-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition-opacity duration-300 hover:bg-black/90 focus-visible:opacity-100 ${
              isPaused ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            {isPaused ? (
              <FaPlay className='text-[11px] translate-x-[1px]' />
            ) : (
              <FaPause className='text-[11px]' />
            )}
          </button>
        </>
      )}
    </div>
  );
};

export default ScrollPreview;
