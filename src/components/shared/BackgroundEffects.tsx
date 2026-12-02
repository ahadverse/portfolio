"use client";

import { useEffect, useRef } from "react";

/**
 * Page background: a magnetic dot grid plus two soft corner glows, drawn on a
 * fixed full-screen canvas behind everything. Dots near the cursor are pushed
 * away and light up in the accent colour.
 *
 * Ported from StoreTunnel's BackgroundEffects. Same look, but it only repaints
 * when something changes (cursor, window size, theme) instead of every frame,
 * so it costs nothing while the page is idle.
 */

// Accent as "r,g,b": the portfolio's primary colour, #0A66C2 (keep in sync
// with --primary in globals.css). StoreTunnel used red ("208,36,36").
const ACCENT = "10,102,194";

const SPACING = 22; // distance between dots, px
const RADIUS = 110; // how far the cursor's pull reaches, px
const PUSH = 9; // how far the nearest dots are pushed away, px
// Parallax: the grid drifts up at this fraction of the page's scroll speed, so
// the dots seem to sit behind the content instead of being painted on it.
const PARALLAX = 0.3;

export default function BackgroundEffects() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let W = 0;
    let H = 0;
    let raf = 0;
    // Cursor position in px, off-screen until the mouse moves.
    let mx = -9999;
    let my = -9999;
    // How far the grid is shifted up by scrolling, wrapped to one cell.
    let drift = 0;

    const isDark = () => document.documentElement.classList.contains("dark");

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const dark = isDark();
      const accent = ACCENT;

      // 1. Magnetic dot grid: dots near the cursor push away and glow.
      const baseAlpha = dark ? 0.16 : 0.1;
      const idleFill = dark
        ? `rgba(255,255,255,${baseAlpha})`
        : `rgba(20,20,20,${baseAlpha})`;

      for (let x = SPACING / 2; x < W; x += SPACING) {
        // Start one row above the screen so the drift never leaves a gap.
        for (let y = SPACING / 2 - drift; y < H + SPACING; y += SPACING) {
          const dx = x - mx;
          const dy = y - my;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const t = Math.max(0, 1 - dist / RADIUS);

          let px = x;
          let py = y;
          if (t > 0) {
            const angle = Math.atan2(dy, dx);
            const push = t * PUSH;
            px = x + Math.cos(angle) * push;
            py = y + Math.sin(angle) * push;
          }

          ctx.beginPath();
          ctx.arc(px, py, 1.1 + t * 2.2, 0, Math.PI * 2);
          ctx.fillStyle =
            t > 0.04
              ? `rgba(${accent},${(0.25 + t * 0.65).toFixed(3)})`
              : idleFill;
          ctx.fill();
        }
      }

      // 2. Static corner glows (top-right, bottom-left).
      const tr = ctx.createRadialGradient(W, 0, 0, W, 0, dark ? 380 : 300);
      tr.addColorStop(0, `rgba(${accent},${dark ? 0.14 : 0.07})`);
      tr.addColorStop(1, `rgba(${accent},0)`);
      ctx.fillStyle = tr;
      ctx.fillRect(0, 0, W, H);

      const bl = ctx.createRadialGradient(0, H, 0, 0, H, dark ? 300 : 240);
      bl.addColorStop(0, `rgba(${accent},${dark ? 0.09 : 0.04})`);
      bl.addColorStop(1, `rgba(${accent},0)`);
      ctx.fillStyle = bl;
      ctx.fillRect(0, 0, W, H);
    };

    // Coalesce any number of triggers into one repaint per frame.
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
    };

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      schedule();
    };

    const onScroll = () => {
      drift = (window.scrollY * PARALLAX) % SPACING;
      schedule();
    };

    const onLeave = () => {
      mx = -9999;
      my = -9999;
      schedule();
    };

    resize();
    window.addEventListener("resize", resize);

    // Repaint when the theme is toggled (class on <html> changes).
    const themeObserver = new MutationObserver(schedule);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // With reduced motion the grid stays static: no cursor tracking.
    // ...and no parallax either.
    if (!reduceMotion) {
      window.addEventListener("mousemove", onMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      document.documentElement.addEventListener("mouseleave", onLeave);
      onScroll(); // the page may load already scrolled
    }

    return () => {
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div
      aria-hidden='true'
      className='pointer-events-none fixed inset-0 -z-10'
    >
      <canvas ref={canvasRef} className='absolute inset-0' />
    </div>
  );
}
