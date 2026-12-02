"use client";

import React, { useState } from "react";

/**
 * A project's own logo (its site favicon) shown before the title, drawn
 * directly on the page (no background). When there is no icon, or it fails to
 * load, a letter badge in the primary colour is shown instead so titles stay
 * aligned.
 */
export default function ProjectIcon({
  src,
  title,
  size = 24,
}: {
  src?: string;
  title: string;
  /** Chip size in px. */
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };

  if (!src || failed) {
    return (
      <span
        aria-hidden='true'
        className='bg-theme-primary flex shrink-0 items-center justify-center rounded-md font-bold text-white'
        style={{ ...box, fontSize: Math.round(size * 0.5) }}
      >
        {title.trim().charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <span
      aria-hidden='true'
      className='flex shrink-0 items-center justify-center'
      style={box}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=''
        className='project-icon h-full w-full object-contain'
        onError={() => setFailed(true)}
      />
    </span>
  );
}
