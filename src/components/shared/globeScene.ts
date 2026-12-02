/**
 * Engine for the 3D network-globe scenes (page background + banner).
 *
 * A globe is a set of points on a sphere, linked to their nearest neighbours,
 * optionally with orbit rings, satellites and data pulses travelling along the
 * links. It is real 3D maths (rotation + perspective projection) on a plain 2D
 * canvas, so there is no extra dependency.
 *
 * Motion is eased toward the cursor (and optionally the scroll position) and
 * is time based (`dt`), so it is smooth at any refresh rate. Depth is shown
 * with fog: far parts are thinner and fainter, near parts brighter. Links,
 * points and rings are batched into a few strokes per depth layer, which keeps
 * a frame well under a millisecond of script time.
 */

const NODE_COUNT = 220; // points on a globe
const NEIGHBORS = 3; // links per point (to its nearest points)
const BUCKETS = 5; // depth layers (far -> near) used for fog
const PERSPECTIVE = 3.2; // camera distance, in globe radii
const SPIN = 0.07; // idle rotation, rad/s
const MOUSE_TILT = 0.3; // extra rotation following the cursor, rad
const SCROLL_SPIN = 0.0009; // extra rotation per px scrolled, rad
const BASE_PITCH = 0.38; // resting tilt of the globe, rad
const RING_SEGMENTS = 96;

type V3 = [number, number, number];
type Pulse = { a: number; b: number; t: number; dur: number };

export type GlobePlacement = {
  /** Centre and radius in CSS px, relative to the canvas. */
  cx: number;
  cy: number;
  R: number;
  /** 1 = rotates one way, -1 = the other (default 1). */
  dir?: 1 | -1;
  /** Draw the orbit rings and satellites (default true). */
  rings?: boolean;
  /** Number of data pulses (default 7). */
  pulses?: number;
};

export type SceneOptions = {
  /** Canvas size follows the window or its parent element. */
  size: "window" | "parent";
  /** Globes to draw for the current size and (eased) page scroll. */
  layout: (w: number, h: number, scroll: number) => GlobePlacement[];
  /** Colour: "r,g,b" and a strength multiplier. Read every frame, so a theme switch is picked up. */
  palette: () => { accent: string; k: number };
  /** Also rotate the globe as the page scrolls. */
  followScroll?: boolean;
  /** Pause drawing while the canvas is scrolled out of view. */
  pauseOffscreen?: boolean;
};

// ── Geometry (built once, shared by every scene) ───────────────────────────

/** Evenly spread points on a unit sphere (Fibonacci / golden-angle spiral). */
function fibonacciSphere(n: number): V3[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts: V3[] = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = golden * i;
    pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  return pts;
}

/** Link every point to its k nearest neighbours (no duplicates). */
function buildEdges(pts: V3[], k: number) {
  const seen = new Set<number>();
  const edges: [number, number][] = [];
  const adjacency: number[][] = pts.map(() => []);

  pts.forEach((p, i) => {
    pts
      .map((q, j) => ({
        j,
        d: (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2,
      }))
      .filter(({ j }) => j !== i)
      .sort((u, v) => u.d - v.d)
      .slice(0, k)
      .forEach(({ j }) => {
        const a = Math.min(i, j);
        const b = Math.max(i, j);
        const key = a * pts.length + b;
        if (seen.has(key)) return;
        seen.add(key);
        edges.push([a, b]);
        adjacency[a].push(b);
        adjacency[b].push(a);
      });
  });
  return { edges, adjacency };
}

const NODES = fibonacciSphere(NODE_COUNT);
const { edges: EDGES, adjacency: ADJACENCY } = buildEdges(NODES, NEIGHBORS);

/** A circle in the XZ plane, tilted. Rings are drawn around the globe. */
const RINGS = [
  { radius: 1.28, tiltX: 1.2, tiltZ: 0.15, speed: 0.42, phase: 0 },
  { radius: 1.5, tiltX: 0.35, tiltZ: -0.85, speed: -0.3, phase: 2.2 },
];

// ── Small maths helpers ────────────────────────────────────────────────────

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const easeInOut = (q: number) => 0.5 - 0.5 * Math.cos(Math.PI * q);
/** Frame-rate independent easing factor: higher `rate` = snappier. */
const smoothing = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

const newPulse = (): Pulse => {
  const a = Math.floor(Math.random() * NODE_COUNT);
  const b = ADJACENCY[a][Math.floor(Math.random() * ADJACENCY[a].length)];
  return { a, b, t: Math.random(), dur: 1.8 + Math.random() * 1.8 };
};

// ── The scene ──────────────────────────────────────────────────────────────

/** Starts the scene on `canvas`. Returns a function that stops it. */
export function startGlobeScene(
  canvas: HTMLCanvasElement,
  options: SceneOptions
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  let W = 0;
  let H = 0;
  let raf = 0;
  let last = 0;
  let onScreen = true;

  // Animated state
  let spin = 0.6;
  let mouseX = 0; // eased, -1..1
  let mouseY = 0;
  let targetX = 0;
  let targetY = 0;
  let scrollEased = 0; // eased scrollY, px

  // Per-globe state (data pulses), created on demand.
  const pulseSets: Pulse[][] = [];

  // Scratch buffers (projected points), reused every frame.
  const sx = new Float32Array(NODE_COUNT);
  const sy = new Float32Array(NODE_COUNT);
  const sd = new Float32Array(NODE_COUNT); // depth 0 (far) .. 1 (near)
  const rx = new Float32Array(RING_SEGMENTS + 1); // projected ring points
  const ry = new Float32Array(RING_SEGMENTS + 1);
  const rd = new Float32Array(RING_SEGMENTS + 1);
  const tmp: V3 = [0, 0, 0];
  const tmp2: V3 = [0, 0, 0];

  // Current globe's transform.
  let cx = 0;
  let cy = 0;
  let R = 0;
  let cosY = 1;
  let sinY = 0;
  let cosX = 1;
  let sinX = 0;

  /** Rotate a point (yaw about Y, then pitch about X) and project it. */
  const project = (x: number, y: number, z: number, out: V3): V3 => {
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const s = PERSPECTIVE / (PERSPECTIVE - z2);
    out[0] = cx + x1 * R * s;
    out[1] = cy + y2 * R * s;
    out[2] = clamp((z2 + 1.5) / 3, 0, 1); // depth 0..1
    return out;
  };

  /** Point on a tilted ring at angle `a`. */
  const ringPoint = (ring: (typeof RINGS)[number], a: number, out: V3) => {
    const x = Math.cos(a) * ring.radius;
    const z0 = Math.sin(a) * ring.radius;
    // tilt about X (the ring starts flat in the XZ plane, so y = 0)
    const y1 = -z0 * Math.sin(ring.tiltX);
    const z = z0 * Math.cos(ring.tiltX);
    // tilt about Z
    const x2 = x * Math.cos(ring.tiltZ) - y1 * Math.sin(ring.tiltZ);
    const y2 = x * Math.sin(ring.tiltZ) + y1 * Math.cos(ring.tiltZ);
    return project(x2, y2, z, out);
  };

  const bucketOf = (depth: number) =>
    Math.min(BUCKETS - 1, Math.floor(depth * BUCKETS));

  // ── Drawing ─────────────────────────────────────────────────────────────
  const drawGlobe = (
    place: GlobePlacement,
    index: number,
    dt: number,
    accent: string,
    k: number
  ) => {
    cx = place.cx;
    cy = place.cy;
    R = place.R;
    const unit = clamp(R / 420, 0.7, 1.25);
    const dir = place.dir ?? 1;

    const yaw =
      dir * spin + scrollEased * SCROLL_SPIN * dir + mouseX * MOUSE_TILT;
    const pitch = BASE_PITCH + mouseY * MOUSE_TILT * 0.6;
    cosY = Math.cos(yaw);
    sinY = Math.sin(yaw);
    cosX = Math.cos(pitch);
    sinX = Math.sin(pitch);

    // Project all points once.
    for (let i = 0; i < NODE_COUNT; i++) {
      const p = NODES[i];
      project(p[0], p[1], p[2], tmp);
      sx[i] = tmp[0];
      sy[i] = tmp[1];
      sd[i] = tmp[2];
    }

    ctx.lineCap = "round";

    // Links, far -> near. One stroke per depth layer keeps this cheap.
    for (let b = 0; b < BUCKETS; b++) {
      const near = (b + 0.5) / BUCKETS;
      ctx.beginPath();
      for (let e = 0; e < EDGES.length; e++) {
        const [i, j] = EDGES[e];
        if (bucketOf((sd[i] + sd[j]) / 2) !== b) continue;
        ctx.moveTo(sx[i], sy[i]);
        ctx.lineTo(sx[j], sy[j]);
      }
      ctx.strokeStyle = `rgba(${accent},${((0.1 + 0.34 * near) * k).toFixed(3)})`;
      ctx.lineWidth = 0.7 + 1.1 * near;
      ctx.stroke();
    }

    // Points, far -> near.
    for (let b = 0; b < BUCKETS; b++) {
      const near = (b + 0.5) / BUCKETS;
      const r = (1.2 + 2.4 * near) * unit;
      ctx.beginPath();
      for (let i = 0; i < NODE_COUNT; i++) {
        if (bucketOf(sd[i]) !== b) continue;
        ctx.moveTo(sx[i] + r, sy[i]);
        ctx.arc(sx[i], sy[i], r, 0, Math.PI * 2);
      }
      ctx.fillStyle = `rgba(${accent},${((0.2 + 0.6 * near) * k).toFixed(3)})`;
      ctx.fill();
    }

    // Orbit rings + satellites.
    if (place.rings !== false) {
      for (const ring of RINGS) {
        for (let s = 0; s <= RING_SEGMENTS; s++) {
          ringPoint(ring, (s / RING_SEGMENTS) * Math.PI * 2, tmp);
          rx[s] = tmp[0];
          ry[s] = tmp[1];
          rd[s] = tmp[2];
        }
        for (let b = 0; b < BUCKETS; b++) {
          const near = (b + 0.5) / BUCKETS;
          ctx.beginPath();
          for (let s = 1; s <= RING_SEGMENTS; s++) {
            if (bucketOf((rd[s - 1] + rd[s]) / 2) !== b) continue;
            ctx.moveTo(rx[s - 1], ry[s - 1]);
            ctx.lineTo(rx[s], ry[s]);
          }
          ctx.strokeStyle = `rgba(${accent},${((0.08 + 0.3 * near) * k).toFixed(3)})`;
          ctx.lineWidth = 0.7 + 1.1 * near;
          ctx.stroke();
        }
      }

      for (const ring of RINGS) {
        ringPoint(ring, ring.phase + spin * 6 * ring.speed, tmp);
        const near = tmp[2];
        ctx.beginPath();
        ctx.arc(tmp[0], tmp[1], (5 + 7 * near) * unit, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accent},${((0.05 + 0.1 * near) * k).toFixed(3)})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tmp[0], tmp[1], (1.6 + 1.6 * near) * unit, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accent},${((0.35 + 0.5 * near) * k).toFixed(3)})`;
        ctx.fill();
      }
    }

    // Data pulses hopping from point to point along the links.
    const count = place.pulses ?? 7;
    const pulses = (pulseSets[index] ??= []);
    while (pulses.length < count) pulses.push(newPulse());
    pulses.length = count;

    for (const pulse of pulses) {
      pulse.t += dt / pulse.dur;
      if (pulse.t >= 1) {
        const next = ADJACENCY[pulse.b];
        const options = next.filter((n) => n !== pulse.a);
        const pool = options.length ? options : next;
        pulse.a = pulse.b;
        pulse.b = pool[Math.floor(Math.random() * pool.length)];
        pulse.t = 0;
        pulse.dur = 1.8 + Math.random() * 1.8;
      }
      const e = easeInOut(Math.min(1, pulse.t));
      const A = NODES[pulse.a];
      const B = NODES[pulse.b];
      project(
        A[0] + (B[0] - A[0]) * e,
        A[1] + (B[1] - A[1]) * e,
        A[2] + (B[2] - A[2]) * e,
        tmp2
      );
      const near = tmp2[2];
      // Fade in and out at the ends of each hop.
      const fade = Math.sin(Math.min(1, pulse.t) * Math.PI);
      ctx.beginPath();
      ctx.arc(tmp2[0], tmp2[1], (4 + 6 * near) * unit, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${accent},${(0.14 * fade * k).toFixed(3)})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tmp2[0], tmp2[1], (1.3 + 1.5 * near) * unit, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${accent},${(0.9 * fade * Math.min(1, k)).toFixed(3)})`;
      ctx.fill();
    }
  };

  const draw = (dt: number) => {
    const { accent, k } = options.palette();
    ctx.clearRect(0, 0, W, H);
    options.layout(W, H, scrollEased).forEach((place, i) => {
      drawGlobe(place, i, dt, accent, k);
    });
  };

  // ── Size ────────────────────────────────────────────────────────────────
  const measure = () => {
    if (options.size === "window") {
      W = window.innerWidth;
      H = window.innerHeight;
    } else {
      const box = canvas.parentElement?.getBoundingClientRect();
      W = Math.round(box?.width ?? 0);
      H = Math.round(box?.height ?? 0);
    }
  };

  const resize = () => {
    measure();
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduceMotion) draw(0);
  };

  // ── Loop ────────────────────────────────────────────────────────────────
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;

    mouseX += (targetX - mouseX) * smoothing(dt, 3);
    mouseY += (targetY - mouseY) * smoothing(dt, 3);
    if (options.followScroll) {
      scrollEased += (window.scrollY - scrollEased) * smoothing(dt, 4);
    }
    spin += SPIN * dt;

    draw(dt);
    raf = requestAnimationFrame(frame);
  };

  const start = () => {
    cancelAnimationFrame(raf);
    if (document.hidden || !onScreen) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => cancelAnimationFrame(raf);

  const onVisibility = () => (document.hidden ? stop() : start());
  const onMove = (e: MouseEvent) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  const onLeave = () => {
    targetX = 0;
    targetY = 0;
  };

  if (options.followScroll) scrollEased = window.scrollY;
  resize();
  window.addEventListener("resize", resize);

  // The banner changes size with its container, not only the window.
  let resizeObserver: ResizeObserver | undefined;
  if (options.size === "parent" && canvas.parentElement) {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas.parentElement);
  }

  let themeObserver: MutationObserver | undefined;
  let visibilityObserver: IntersectionObserver | undefined;

  if (reduceMotion) {
    // Static scene: repaint only when the theme changes.
    themeObserver = new MutationObserver(() => draw(0));
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
  } else {
    window.addEventListener("mousemove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);

    if (options.pauseOffscreen) {
      visibilityObserver = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) start();
        else stop();
      });
      visibilityObserver.observe(canvas);
    }
    start();
  }

  return () => {
    stop();
    resizeObserver?.disconnect();
    themeObserver?.disconnect();
    visibilityObserver?.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("mousemove", onMove);
    document.documentElement.removeEventListener("mouseleave", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
