"use client";

import * as React from "react";
import Box from "@mui/material/Box";
import Modal from "@mui/material/Modal";
import type { SxProps, Theme } from "@mui/material/styles";
import { useForkRef } from "@mui/material/utils";

/**
 * The site's modal. A small blue chip carrying a code icon (</>) flies in from
 * a random side of the page (left, right, top or bottom), settles in the centre
 * with a little bounce, then its outline grows into the modal's own rounded
 * rectangle while the chip turns into the card. As that happens the icon comes
 * apart: its two angle brackets travel to opposite corners of the card (< top
 * left, > bottom right) and stay there as corner marks, while the slash fades
 * out with the chip. Closing plays the same thing backwards: the brackets come
 * back together into the icon, which flies out the side it came from.
 *
 * Use it in place of MUI's `<Modal><Box sx={...}>...</Box></Modal>`: pass the
 * card's styling as `sx` and the card's content as children. Centring is
 * handled here.
 *
 * Everything (outline, chip, background, content) is driven from ONE timeline
 * of keyframes, sampled densely, so the parts never drift apart.
 */

const ENTER_MS = 1000;
const EXIT_MS = 600;
const FRAMES = 120;

/** Timeline (0..1): flight, then a small settle, then the chip becomes the card. */
const FLIGHT_END = 0.46;
const SETTLE_END = 0.6;
const POP_START = 0.56;

/** The chip: its size, corner radius and icon size, px. */
const CHIP = 58;
const CHIP_RADIUS = 15;
const ICON = 30;
/** Stroke thickness of the icon and the corner marks, px (kept constant). */
const STROKE_PX = 2.2;
/** px per icon unit while it is the chip's icon, and on the card's corners. */
const CHIP_UNIT = ICON / 24;
const REST_UNIT = 3;
/** Each bracket's box in icon units (the icon's grid is cropped to it). */
const BRACKET_W = 6;
const BRACKET_H = 10;
/**
 * A bracket is a right angle (its arms are 45 degrees off horizontal), so
 * turned 45 degrees it is a corner: "<" becomes the card's top-left corner and
 * ">" its bottom-right one, arms running along the card's edges. This is how
 * far a turned bracket's tip is from the centre of its box, in icon units.
 */
const TIP = Math.SQRT2;
const CORNER_TURN = 45; // degrees
/** Distance of a corner mark's tip from the card's inner edges, px. */
const CORNER_INSET = 8;
/** How much the chip overshoots its size while settling (0.12 = +12%). */
const BOUNCE = 0.12;

type Side = "left" | "right" | "top" | "bottom";
const SIDES: Side[] = ["left", "right", "top", "bottom"];

interface Offset {
  x: number;
  y: number;
}

/** Where the chip starts, relative to the page centre: just past a random edge. */
const randomStart = (): Offset => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const side = SIDES[Math.floor(Math.random() * SIDES.length)];
  const pad = CHIP + 60; // fully off-screen
  const along = (Math.random() - 0.5) * 0.6; // somewhere along that edge
  switch (side) {
    case "left":
      return { x: -(vw / 2 + pad), y: along * vh };
    case "right":
      return { x: vw / 2 + pad, y: along * vh };
    case "top":
      return { x: along * vw, y: -(vh / 2 + pad) };
    default:
      return { x: along * vw, y: vh / 2 + pad };
  }
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const px = (v: number) => `${v.toFixed(2)}px`;

interface Card {
  /** Card size (border box), px. */
  w: number;
  h: number;
  /** The card's own corner radius and border width, px. */
  radius: number;
  border: number;
  /** The card's background colour as r,g,b, if it could be read. */
  rgb: number[] | null;
  /** The corner brackets' resting colour as r,g,b. */
  accent: number[];
}

const parseRgb = (value: string): number[] | null => {
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const rgb = m[1]
    .split(/[\s,/]+/)
    .slice(0, 3)
    .map(Number);
  return rgb.every((n) => Number.isFinite(n)) ? rgb : null;
};

const readCard = (panel: HTMLElement, bracket: Element): Card => {
  const { width, height } = panel.getBoundingClientRect();
  const cs = getComputedStyle(panel);
  return {
    w: width,
    h: height,
    radius: parseFloat(cs.borderTopLeftRadius) || 0,
    border: parseFloat(cs.borderLeftWidth) || 0,
    rgb: parseRgb(cs.backgroundColor),
    accent: parseRgb(getComputedStyle(bracket).color) ?? [10, 102, 194],
  };
};

/**
 * Sample the whole animation. Returns matching keyframe lists for the card
 * (position, outline, background), for the chip skin, for the content, and for
 * the two angle brackets (each one's transform is relative to its resting
 * corner position).
 */
const buildTimeline = (card: Card, start: Offset) => {
  const { w, h, radius, border, rgb, accent } = card;

  const panel: Keyframe[] = [];
  const skin: Keyframe[] = [];
  const content: Keyframe[] = [];
  const leftBracket: Keyframe[] = [];
  const rightBracket: Keyframe[] = [];

  // Bracket centres, measured from the card's centre. In the icon the "<" sits
  // 8 units left of centre and the ">" 8 units right; at rest, turned into
  // corners, their tips are CORNER_INSET from the card's edges.
  const cornerX = w / 2 - border - CORNER_INSET - TIP * REST_UNIT;
  const cornerY = h / 2 - border - CORNER_INSET - TIP * REST_UNIT;
  const iconX = 8 * CHIP_UNIT;
  const shrink = CHIP_UNIT / REST_UNIT; // drawn smaller while in the chip

  for (let i = 0; i <= FRAMES; i++) {
    const p = i / FRAMES;

    // --- where the chip is, and its size (1 = resting size)
    let x = 0;
    let y = 0;
    let scale = 1;
    if (p < FLIGHT_END) {
      const left = 1 - easeOutCubic(p / FLIGHT_END); // 1 at the edge, 0 at the centre
      x = start.x * left;
      y = start.y * left;
    } else if (p < SETTLE_END) {
      const v = (p - FLIGHT_END) / (SETTLE_END - FLIGHT_END);
      scale = 1 + BOUNCE * Math.exp(-2.2 * v) * Math.sin(v * Math.PI * 3);
    }

    // --- chip -> card
    const q =
      p <= POP_START ? 0 : easeInOutCubic((p - POP_START) / (1 - POP_START));
    const hx = lerp((CHIP / 2) * scale, w / 2, q); // half-width / half-height of the outline
    const hy = lerp((CHIP / 2) * scale, h / 2, q);
    const squareUp = smoothstep(0.25, 1, q); // chip corners -> card corners
    const r = lerp(CHIP_RADIUS * scale, radius, squareUp);
    const rx = Math.min(r, hx);
    const ry = Math.min(r, hy);

    // The card is clipped to the outline, padded a hair so the chip's edge
    // stays crisp. Near the end the clip opens out to reveal the shadow.
    const e = 1.5 + 80 * smoothstep(0.75, 1, q);
    const insetY = h / 2 - hy - e;
    const insetX = w / 2 - hx - e;

    const frame: Keyframe = {
      offset: p,
      transform: `translate(-50%, -50%) translate(${px(x)}, ${px(y)})`,
      clipPath: `inset(${px(insetY)} ${px(insetX)} ${px(insetY)} ${px(insetX)} round ${px(rx + e)} / ${px(ry + e)})`,
    };
    if (rgb) {
      frame.backgroundColor = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${smoothstep(0.25, 0.9, q).toFixed(3)})`;
    }
    panel.push(frame);

    skin.push({
      offset: p,
      left: px(w / 2 - hx - border),
      top: px(h / 2 - hy - border),
      width: px(2 * hx),
      height: px(2 * hy),
      borderRadius: `${px(rx)} / ${px(ry)}`,
      opacity: 1 - smoothstep(0.35, 0.9, q),
    });

    content.push({ offset: p, opacity: smoothstep(0.55, 1, q) });

    // --- the brackets: from their places in the icon to the corners, turning
    // into corner marks on the way and going from the chip's white to the
    // accent colour as the card takes over.
    const paint = smoothstep(0.3, 0.9, q);
    const color = `rgb(${accent.map((c) => Math.round(lerp(255, c, paint))).join(", ")})`;
    const k = lerp(shrink * scale, 1, q);
    const turn = CORNER_TURN * smoothstep(0.05, 0.95, q);
    // Counter the scaling so the stroke stays the same thickness in px.
    const strokeWidth = (STROKE_PX / (REST_UNIT * k)).toFixed(4);
    leftBracket.push({
      offset: p,
      transform: `translate(${px(lerp(-iconX * scale, -cornerX, q) + cornerX)}, ${px(lerp(0, -cornerY, q) + cornerY)}) rotate(${turn.toFixed(3)}deg) scale(${k.toFixed(4)})`,
      color,
      strokeWidth,
    });
    rightBracket.push({
      offset: p,
      transform: `translate(${px(lerp(iconX * scale, cornerX, q) - cornerX)}, ${px(lerp(0, cornerY, q) - cornerY)}) rotate(${turn.toFixed(3)}deg) scale(${k.toFixed(4)})`,
      color,
      strokeWidth,
    });
  }
  return { panel, skin, content, leftBracket, rightBracket };
};

/**
 * Resting style of a bracket: a corner mark. Its box is placed so that, turned
 * by CORNER_TURN about its centre, the tip lands CORNER_INSET from the card's
 * edges (the box's own offsets are measured from the card's padding box).
 */
const BRACKET_STYLE: React.CSSProperties = {
  position: "absolute",
  width: BRACKET_W * REST_UNIT,
  height: BRACKET_H * REST_UNIT,
  color: "var(--primary)",
  overflow: "visible",
  pointerEvents: "none",
  transform: `rotate(${CORNER_TURN}deg)`,
};
const BRACKET_FROM_X = CORNER_INSET + (TIP - BRACKET_W / 2) * REST_UNIT;
const BRACKET_FROM_Y = CORNER_INSET + (TIP - BRACKET_H / 2) * REST_UNIT;

const ModalPanel = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    // Injected by MUI's Modal when closeAfterTransition is set:
    in?: boolean;
    onEnter?: () => void;
    onExited?: () => void;
    sx?: SxProps<Theme>;
  }
>(function ModalPanel(
  { in: inProp = false, onEnter, onExited, sx, children, ...other },
  ref
) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const skinRef = React.useRef<HTMLSpanElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const leftRef = React.useRef<SVGSVGElement>(null);
  const rightRef = React.useRef<SVGSVGElement>(null);
  const startRef = React.useRef<Offset | null>(null);
  const forkedRef = useForkRef(ref, panelRef);

  const notifyEnter = React.useEffectEvent(() => onEnter?.());
  const notifyExited = React.useEffectEvent(() => onExited?.());

  React.useLayoutEffect(() => {
    const panel = panelRef.current;
    const skin = skinRef.current;
    const content = contentRef.current;
    const left = leftRef.current;
    const right = rightRef.current;
    if (!panel || !skin || !content || !left || !right) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (inProp) notifyEnter();
      else notifyExited();
      return;
    }

    const entering = inProp;
    if (entering) {
      notifyEnter();
      startRef.current = randomStart();
    }
    const start = startRef.current ?? randomStart();

    // The card is already laid out at full size: measure it, then build the
    // timeline that turns the chip into exactly that card.
    const timeline = buildTimeline(readCard(panel, left), start);
    const timing: KeyframeAnimationOptions = {
      duration: entering ? ENTER_MS : EXIT_MS,
      direction: entering ? "normal" : "reverse",
      easing: "linear",
      fill: "both",
    };
    const animations = [
      panel.animate(timeline.panel, timing),
      skin.animate(timeline.skin, timing),
      content.animate(timeline.content, timing),
      left.animate(timeline.leftBracket, timing),
      right.animate(timeline.rightBracket, timing),
    ];

    let stale = false;
    Promise.all(animations.map((a) => a.finished))
      .then(() => {
        if (stale) return;
        // Entered: the last frame equals the normal styles, so drop the
        // animation effects. Exited: hand over to MUI, which unmounts us.
        if (entering) animations.forEach((a) => a.cancel());
        else notifyExited();
      })
      .catch(() => {}); // cancelled by a newer open/close

    return () => {
      stale = true;
      animations.forEach((a) => a.cancel());
    };
  }, [inProp]);

  return (
    <Box
      ref={forkedRef}
      {...other}
      sx={[
        {
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          outline: "none",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {/* The chip: sized and faded by the timeline, the icon stays centred. */}
      <Box
        component='span'
        ref={skinRef}
        aria-hidden='true'
        sx={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 0,
          height: 0,
          boxSizing: "border-box",
          pointerEvents: "none",
          opacity: 0,
          display: "grid",
          placeItems: "center",
          color: "#fff",
          background:
            "linear-gradient(145deg, #3b93e6 0%, #0a66c2 55%, #084a8f 100%)",
          border: "1px solid rgba(255,255,255,0.28)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35)",
        }}
      >
        {/* Only the slash lives in the chip; the brackets are separate below. */}
        <svg
          width={ICON}
          height={ICON}
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth={STROKE_PX / CHIP_UNIT}
          strokeLinecap='round'
          strokeLinejoin='round'
        >
          <path d='m14.5 4-5 16' />
        </svg>
      </Box>

      {/* The icon's angle brackets. At rest they are corner marks of the card
          (top left, bottom right); the timeline moves them to and from the
          chip. Each svg is cropped to its own bracket. */}
      <svg
        ref={leftRef}
        aria-hidden='true'
        viewBox='1 7 6 10'
        fill='none'
        stroke='currentColor'
        strokeWidth={STROKE_PX / REST_UNIT}
        strokeLinecap='round'
        strokeLinejoin='round'
        style={{
          ...BRACKET_STYLE,
          left: BRACKET_FROM_X,
          top: BRACKET_FROM_Y,
        }}
      >
        <path d='m6 8-4 4 4 4' />
      </svg>
      <svg
        ref={rightRef}
        aria-hidden='true'
        viewBox='17 7 6 10'
        fill='none'
        stroke='currentColor'
        strokeWidth={STROKE_PX / REST_UNIT}
        strokeLinecap='round'
        strokeLinejoin='round'
        style={{
          ...BRACKET_STYLE,
          right: BRACKET_FROM_X,
          bottom: BRACKET_FROM_Y,
        }}
      >
        <path d='m18 16 4-4-4-4' />
      </svg>

      <div ref={contentRef}>{children}</div>
    </Box>
  );
});

type AnimatedModalProps = {
  open: boolean;
  onClose: () => void;
  /** Styling of the card (background, padding, width, ...). */
  sx?: SxProps<Theme>;
  children: React.ReactNode;
};

export default function AnimatedModal({
  open,
  onClose,
  sx,
  children,
}: AnimatedModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      // Keep the modal mounted until the card has flown back out.
      closeAfterTransition
      slotProps={{
        backdrop: { transitionDuration: { enter: 450, exit: EXIT_MS } },
      }}
    >
      <ModalPanel in={open} sx={sx}>
        {children}
      </ModalPanel>
    </Modal>
  );
}
