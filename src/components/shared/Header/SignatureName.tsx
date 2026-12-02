"use client";

import { useEffect, useRef } from "react";
import {
  SIGNATURE_INK,
  SIGNATURE_STROKES,
  SIGNATURE_VIEWBOX,
} from "./signaturePaths";

/**
 * The name, signed by a fountain pen.
 *
 * Ink and pen are driven by ONE clock (requestAnimationFrame). Every frame:
 *   1. the current stroke's ink is revealed up to `progress * length`
 *      (its mask path's stroke-dashoffset), and
 *   2. the nib is placed on `path.getPointAtLength(progress * length)`
 * so the nib is always exactly on the head of the line. Between strokes the
 * pen lifts, travels to the next stroke's start and comes back down.
 *
 * It repeats: REPEAT_AFTER_MS after a pass finishes, the signature fades out
 * and is written again, for as long as the page is open.
 */

const START_DELAY_MS = 450; // wait before the first stroke
const SPEED = 7500; // pen speed while writing, in signature units / second
const MIN_STROKE_MS = 70; // so tiny strokes (the "i" dot) are still visible
const LIFT = 100; // how high the pen rises between strokes (units)
const FINISH_MS = 380; // pen floats away after the last stroke
const REPEAT_AFTER_MS = 30_000; // written again this long after it finishes
const FADE_MS = 450; // the old signature fades out before it is rewritten
const PEN_SCALE = 22; // pen art is ~27 long; this makes it ~0.6em tall
const PEN_ANGLE = -50; // pen leans up-right (low enough to stay inside the header)
// Wide enough to cover the thickest part of the calligraphic ink shape. Butt
// caps (below) mean the mask ends flat exactly at the pen nib.
const MASK_WIDTH = 130;

type Point = { x: number; y: number };
type Segment =
  | { kind: "draw"; index: number; t0: number; t1: number }
  | { kind: "move"; from: Point; to: Point; t0: number; t1: number };

const easeInOut = (q: number) => 0.5 - 0.5 * Math.cos(Math.PI * q);

const SignatureName = ({ label }: { label: string }) => {
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const penRef = useRef<SVGGElement | null>(null);
  const inkRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const paths = pathRefs.current.filter(
      (p): p is SVGPathElement => p !== null
    );
    const pen = penRef.current;
    const ink = inkRef.current;
    if (!pen || !ink || paths.length === 0) return;

    const showAll = () =>
      paths.forEach((p) => {
        p.style.visibility = "visible";
        p.style.strokeDasharray = "none";
        p.style.strokeDashoffset = "0";
      });

    // Respect "reduce motion": just show the finished signature.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      showAll();
      pen.style.display = "none";
      return;
    }

    // --- measure ---------------------------------------------------------
    const lengths = paths.map((p) => p.getTotalLength());
    const starts: Point[] = paths.map((p) => p.getPointAtLength(0));
    const ends: Point[] = paths.map((p, i) => p.getPointAtLength(lengths[i]));

    // Hide every stroke again. Runs at the start of each pass (which also
    // makes React StrictMode's double effect harmless).
    const resetStrokes = () =>
      paths.forEach((p, i) => {
        p.style.visibility = "hidden";
        p.style.strokeDasharray = `${lengths[i]}`;
        p.style.strokeDashoffset = `${lengths[i]}`;
      });

    // --- timeline --------------------------------------------------------
    const segments: Segment[] = [];
    let t = START_DELAY_MS;
    paths.forEach((_, i) => {
      if (i > 0) {
        const dist = Math.hypot(
          starts[i].x - ends[i - 1].x,
          starts[i].y - ends[i - 1].y
        );
        const dur = Math.min(260, Math.max(90, 80 + dist / 14));
        segments.push({
          kind: "move",
          from: ends[i - 1],
          to: starts[i],
          t0: t,
          t1: t + dur,
        });
        t += dur;
      }
      const dur = Math.max(MIN_STROKE_MS, (lengths[i] / SPEED) * 1000);
      segments.push({ kind: "draw", index: i, t0: t, t1: t + dur });
      t += dur;
    });
    const writingEnd = t;

    // The pen art has its nib at the local origin, so translating to `tip`
    // puts the nib exactly on that point. Tilt rotates around the nib.
    const place = (tip: Point, lift: number, dx: number, tilt: number) => {
      pen.setAttribute(
        "transform",
        `translate(${tip.x + dx} ${tip.y - lift}) rotate(${tilt}) scale(${PEN_SCALE})`
      );
    };

    const finishStroke = (index: number) => {
      const p = paths[index];
      p.style.visibility = "visible";
      p.style.strokeDasharray = "none";
      p.style.strokeDashoffset = "0";
    };

    // --- animate ---------------------------------------------------------
    let raf = 0;
    let timer = 0;
    let next = 0; // first segment that is not finished yet
    let t0 = 0;

    // Write the whole signature once.
    const start = () => {
      resetStrokes();
      ink.style.transition = "none";
      ink.style.opacity = "1";
      next = 0;
      // Pen waits, lifted, at the first stroke's start.
      place(starts[0], LIFT * 0.6, 0, 0);
      pen.style.opacity = "1";
      t0 = performance.now();
      raf = requestAnimationFrame(frame);
    };

    // After a pause, fade the finished signature away and write it again.
    const scheduleReplay = () => {
      timer = window.setTimeout(() => {
        ink.style.transition = `opacity ${FADE_MS}ms ease`;
        ink.style.opacity = "0";
        timer = window.setTimeout(start, FADE_MS + 50);
      }, REPEAT_AFTER_MS);
    };

    const frame = (now: number) => {
      const el = now - t0;

      while (next < segments.length && el >= segments[next].t1) {
        const done = segments[next];
        if (done.kind === "draw") finishStroke(done.index);
        next++;
      }

      if (next >= segments.length) {
        // All strokes written: pen lifts away and fades.
        const q = Math.min(1, (el - writingEnd) / FINISH_MS);
        const e = easeInOut(q);
        place(ends[ends.length - 1], e * 280, e * 220, 0);
        pen.style.opacity = `${1 - q}`;
        if (q >= 1) {
          scheduleReplay();
          return;
        }
        raf = requestAnimationFrame(frame);
        return;
      }

      const seg = segments[next];
      if (el < seg.t0) {
        // Still in the initial delay.
        place(starts[0], LIFT * 0.6, 0, 0);
      } else if (seg.kind === "draw") {
        const path = paths[seg.index];
        const len = lengths[seg.index];
        const progress = easeInOut((el - seg.t0) / (seg.t1 - seg.t0));
        path.style.visibility = "visible";
        path.style.strokeDashoffset = `${len * (1 - progress)}`;
        // The nib sits on the very point the ink has reached.
        const tip = path.getPointAtLength(len * progress);
        place(tip, 0, 0, Math.sin(el / 55) * 2.5);
      } else {
        const q = (el - seg.t0) / (seg.t1 - seg.t0);
        const e = easeInOut(q);
        place(
          {
            x: seg.from.x + (seg.to.x - seg.from.x) * e,
            y: seg.from.y + (seg.to.y - seg.from.y) * e,
          },
          Math.sin(Math.PI * q) * LIFT,
          0,
          0
        );
      }
      raf = requestAnimationFrame(frame);
    };

    start();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      {/* Real text for screen readers, crawlers and copy/paste. */}
      <span className='sr-only'>{label}</span>
      <svg
        viewBox={SIGNATURE_VIEWBOX}
        aria-hidden='true'
        focusable='false'
        className='block h-auto w-[clamp(100px,calc(100vw-232px),230px)] overflow-visible sm:h-10 sm:w-auto lg:h-11'
      >
        <defs>
          {SIGNATURE_STROKES.map((d, i) => (
            <mask
              key={i}
              id={`sig-mask-${i}`}
              maskUnits='userSpaceOnUse'
              x={-400}
              y={-1000}
              width={7200}
              height={1400}
            >
              <path
                d={d}
                ref={(el) => {
                  pathRefs.current[i] = el;
                }}
                fill='none'
                stroke='#fff'
                strokeWidth={MASK_WIDTH}
                strokeLinecap='butt'
                strokeLinejoin='round'
                style={{ visibility: "hidden" }}
              />
            </mask>
          ))}
          <linearGradient
            id='sig-pen-gold'
            gradientUnits='userSpaceOnUse'
            x1='0'
            y1='-3'
            x2='0'
            y2='3'
          >
            <stop offset='0' stopColor='#fff3b8' />
            <stop offset='0.45' stopColor='#e4b84e' />
            <stop offset='1' stopColor='#a8781a' />
          </linearGradient>
          <linearGradient
            id='sig-pen-barrel'
            gradientUnits='userSpaceOnUse'
            x1='0'
            y1='-3'
            x2='0'
            y2='3'
          >
            <stop offset='0' stopColor='#7a1328' />
            <stop offset='0.28' stopColor='#e2546d' />
            <stop offset='0.6' stopColor='#a51d3a' />
            <stop offset='1' stopColor='#5a0e20' />
          </linearGradient>
          <linearGradient
            id='sig-pen-grip'
            gradientUnits='userSpaceOnUse'
            x1='0'
            y1='-3'
            x2='0'
            y2='3'
          >
            <stop offset='0' stopColor='#4a4a56' />
            <stop offset='0.35' stopColor='#1c1c22' />
            <stop offset='1' stopColor='#2c2c34' />
          </linearGradient>
        </defs>

        {/* Calligraphic ink: one filled shape per stroke, each revealed by its
            own centre-line mask. */}
        <g ref={inkRef} fill='currentColor'>
          {SIGNATURE_INK.map((d, i) => (
            <path key={i} d={d} mask={`url(#sig-mask-${i})`} />
          ))}
        </g>

        {/* Fountain pen. Drawn along +x, nib tip at the origin (0,0). */}
        <g ref={penRef} style={{ opacity: 0 }} pointerEvents='none'>
          <g transform={`rotate(${PEN_ANGLE})`}>
            {/* nib: gold, with slit and breather hole */}
            <path
              d='M0 0 C1.2 -0.5 3.8 -1.9 6.8 -2.3 L6.8 2.3 C3.8 1.9 1.2 0.5 0 0 Z'
              fill='url(#sig-pen-gold)'
            />
            <path
              d='M0.3 0 L4.1 0'
              stroke='#6f4f0e'
              strokeWidth='0.2'
              strokeLinecap='round'
            />
            <circle cx='4.6' cy='0' r='0.4' fill='#6f4f0e' />
            {/* grip section */}
            <path
              d='M6.4 -2.25 L12.2 -2.75 L12.2 2.75 L6.4 2.25 Z'
              fill='url(#sig-pen-grip)'
            />
            {/* gold ring */}
            <rect
              x='12.2'
              y='-2.9'
              width='0.9'
              height='5.8'
              rx='0.25'
              fill='url(#sig-pen-gold)'
            />
            {/* barrel */}
            <path
              d='M13.1 -3 L24.4 -3 Q27.3 -3 27.3 0 Q27.3 3 24.4 3 L13.1 3 Z'
              fill='url(#sig-pen-barrel)'
            />
            {/* decorative gold bands */}
            <rect
              x='19.6'
              y='-3.05'
              width='0.6'
              height='6.1'
              fill='url(#sig-pen-gold)'
            />
            <rect
              x='20.7'
              y='-3.05'
              width='0.3'
              height='6.1'
              fill='url(#sig-pen-gold)'
            />
            {/* gloss */}
            <rect
              x='14.2'
              y='-2'
              width='11'
              height='0.55'
              rx='0.27'
              fill='#fff'
              opacity='0.4'
            />
          </g>
        </g>
      </svg>
    </>
  );
};

export default SignatureName;
