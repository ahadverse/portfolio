"use client";

import { useEffect, useRef } from "react";
import { startGlobeScene } from "@/components/shared/globeScene";

/**
 * Two 3D network globes for the profile banner, cropped by the left and right
 * edges so they frame the centred "Software Engineer" artwork instead of
 * drawing across it. They counter-rotate and follow the cursor. The banner
 * cover is dark navy in both themes, so the colours are fixed (light blue).
 *
 * Must be placed inside a `relative overflow-hidden` element: the canvas fills
 * its parent.
 */
export default function BannerGlobes() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    return startGlobeScene(canvas, {
      size: "parent",
      pauseOffscreen: true, // nothing to draw once the banner has scrolled away
      palette: () => ({ accent: "125,185,255", k: 1.25 }),
      layout: (w, h) => {
        // On a phone the banner is short and the artwork fills most of it, so
        // the globes get smaller and sit further out.
        const small = w < 520;
        const R = h * (small ? 0.52 : 0.76);
        const edge = small ? -0.03 : 0.01;
        return [
          { cx: w * edge, cy: h * 0.55, R, dir: 1, rings: false, pulses: 4 },
          { cx: w * (1 - edge), cy: h * 0.45, R, dir: -1, rings: false, pulses: 4 },
        ];
      },
    });
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className='pointer-events-none absolute inset-0'
    />
  );
}
