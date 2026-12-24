// Landing prototype: the first screen, after ramp.design. Live DS components ride an arc as paper
// sheets: endless marquee, drag a sheet to spin it (blank back), drag the background to scrub.
// Numbers come from a trace of the reference scene (camera z 12 / fov 34, arc, speed, tilt).
import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { BrowserOnly } from '@rspress/core/runtime';
import { AnimatedBackground } from '@wallarm-org/design-system/AnimatedBackground';
import { cn } from '@wallarm-org/design-system/utils/cn';

import { SiteHeader } from '../SiteHeader';
import { play, whoosh } from '../sound';
import { FACES } from './faces';
import { LandingAnchors } from './LandingAnchors';
import { LandingBento } from './LandingBento';

const CAMERA_Z = 12;
const TAN_HALF_FOV = Math.tan((34 / 2) * (Math.PI / 180));
const GAP = 2.3; // world units of air between neighbouring sheets, whatever their widths
const SPEED = 0.95; // world units per second, leftwards (reference: 1.32)
const SHEET_SCALE = 0.92; // on a wide screen; narrower screens scale the sheets down with them
const LEAN = 0.16; // rad: how far a sheet under the pointer tips to face it, at the stage edge
const LEAN_REACH = 4.5; // world units: how far to the sides of the pointer the lean is felt
const TIP = 0.0035; // rad per px of a vertical drag on a sheet
const TIP_MAX = 0.42; // rad: a held sheet tips no further than this
// The opening: the first sheet (the intro card) makes a short turn on a spring, a little past its
// mark and back, a touch larger than life, and its neighbours rise in beside it a beat later. A
// full flip showed its back large first and read as the card being thrown at the reader.
const OPENING = 1.1; // seconds the intro card takes to turn and settle
const OPENING_TURN = 0.65; // rad it turns through
const OPENING_SCALE = 0.05; // how much larger it starts
const FOLLOW = 0.3; // seconds after the intro card that its nearest neighbours start to appear
// Every component mounts before the opening, while the stage is still empty: mounting them
// blocks the page for about a second, and a freeze is only invisible while nothing moves. The
// opening waits for all of them and then for this many smooth frames in a row.
const CALM_FRAMES = 8;
const CALM_MS = 34; // a frame slower than this is not calm
const GIVE_UP = 5000; // ms: open anyway if a component never settles
// Face widths in px, measured once. A sheet has its place in the row before its component has
// mounted, so nothing shifts when the real size arrives. A missing or stale number only costs a
// short glide.
const WIDTH_HINTS: Record<string, number> = {
  intro: 570,
  area: 578,
  code: 590,
  metric: 458,
  timeline: 490,
  wordmark: 490,
  'agent-solo-a': 274,
  calendar: 828,
  funnel: 658,
  thought: 530,
  barlist: 418,
  'agent-blueprint': 458,
  form: 430,
  approval: 490,
  line: 578,
  spike: 594,
  'agent-pair': 408,
  stack: 418,
  pie: 418,
  bar: 618,
  linemetric: 818,
  'agent-solo-b': 274,
  assistant: 530,
  column: 594,
  password: 410,
  chatinput: 450,
  'agent-sketch': 458,
  upload: 410,
  mode: 430,
  tune: 450,
};
// Slow away, slow home: no speed at either end.
const smooth = (p: number) => p * p * (3 - 2 * p);
// A spring that passes its mark by about a tenth and comes back.
const spring = (p: number) => 1 - Math.exp(-7 * p) * Math.cos(10 * p);

const THICKNESS = 10; // px, before SHEET_SCALE: a pane of acrylic, not a sheet of paper
// The body between the two faces, as layers 1px apart, centred on 0. They fill the rounded
// corners; the straight sides are real walls (see the sheet markup). Each layer takes the color
// the wall's gradient has at its depth (rim, shade, core: the same stops as .landing-wall), so a
// corner continues the wall instead of meeting it with a seam.
const edgeColor = (zPx: number) => {
  const at = (0.5 - Math.abs(zPx) / THICKNESS) * 100; // % across the thickness, 0 at a face
  if (at <= 12) return 'var(--acrylic-rim)';
  if (at < 24) {
    return `color-mix(in oklab, var(--acrylic-shade) ${Math.round(((at - 12) / 12) * 100)}%, var(--acrylic-rim))`;
  }
  return `color-mix(in oklab, var(--acrylic-core) ${Math.round(((at - 24) / 26) * 100)}%, var(--acrylic-shade))`;
};
const EDGE_LAYERS = Array.from({ length: THICKNESS - 1 }, (_, i) => {
  const zPx = i + 1 - THICKNESS / 2;
  return { zPx, color: edgeColor(zPx) };
});
const WALLS = [
  'landing-wall-left',
  'landing-wall-right',
  'landing-wall-top',
  'landing-wall-bottom',
] as const;

// Lighting after the reference scene: a key light from the upper left in front, a soft fill from
// straight ahead, and ambient. Vectors are unit length, y up, z towards the viewer.
const norm = (v: [number, number, number]): [number, number, number] => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const KEY = norm([-4, 5, 7]);
const FILL = norm([0, 1.2, 8]);
// Halfway between the key light and the viewer: where the highlight peaks.
const HALF = norm([KEY[0], KEY[1], KEY[2] + 1]);
const dot = (a: [number, number, number], b: [number, number, number]) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** How lit a surface with normal `n` is, 0..1 (1 = facing the lights). */
const lit = (n: [number, number, number]) =>
  Math.min(1, 0.3 + 0.55 * Math.max(0, dot(n, KEY)) + 0.3 * Math.max(0, dot(n, FILL)));
const glint = (n: [number, number, number]) => Math.max(0, dot(n, HALF)) ** 24;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrap = (v: number, loop: number) => ((((v + loop / 2) % loop) + loop) % loop) - loop / 2;
const easeOut = (p: number) => 1 - (1 - p) ** 4;
// Stable per-sheet variance, like the reference's hashed YAW_VAR / PITCH_VAR / ROLL_VAR.
const rand = (i: number, salt: number) => {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

function yawAt(x: number) {
  const a = Math.abs(x);
  const yaw = a < 11 ? a * 0.08 : Math.min(1.2, 0.88 + (a - 11) * 0.045);
  return Math.sign(x) * yaw;
}

interface SheetState {
  spin: number;
  vel: number;
  /** Tilt on the second axis, top or bottom edge forward, and its speed. */
  tilt: number;
  tiltVel: number;
  /** Set by a click: the side the sheet is flipping to. */
  flipTo: number | null;
  /** Position along the row (world units) and where layout wants it. */
  at: number;
  slot: number;
  /** When this sheet's entrance starts, once its component is ready. */
  shownAt: number | null;
  /** Face width in px, kept current by a ResizeObserver (never read from the DOM per frame). */
  width: number;
  // What was last written to the DOM, so a frame only touches what changed.
  hidden: boolean;
  faded: number;
  /** Last written shadow opacity. */
  shadow: number;
  light: number[];
}

/** The elements of one sheet the loop writes to, looked up once. */
interface SheetDom {
  el: HTMLElement;
  faces: HTMLElement[];
  shadow: HTMLElement | null;
  /** shade, glow and band of the front, then of the back. */
  lights: HTMLElement[];
}

const LIGHT_SLOTS = ['shade', 'glow', 'band'] as const;

function Stage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const ready = useRef(new Set<string>());

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sheets: SheetState[] = FACES.map((face, i) => ({
      shownAt: null,
      spin: 0,
      vel: 0,
      tilt: 0,
      tiltVel: 0,
      flipTo: null,
      at: i * 6,
      slot: i * 6,
      width: WIDTH_HINTS[face.key] ?? 480,
      hidden: false,
      faded: -1,
      shadow: -1,
      light: [-1, -1, -1, -1, -1, -1],
    }));
    const n = sheets.length;
    const dom: (SheetDom | null)[] = sheets.map((_, i) => {
      const el = stage.querySelector<HTMLElement>(`[data-sheet='${i}']`);
      if (!el) return null;
      const pick = (side: string, slot: string) =>
        el.querySelector<HTMLElement>(`[data-light='${side}-${slot}']`);
      return {
        el,
        faces: [...el.querySelectorAll<HTMLElement>('[data-fade]')],
        shadow: el.querySelector<HTMLElement>('[data-shadow]'),
        lights: ['front', 'back'].flatMap(side =>
          LIGHT_SLOTS.flatMap(slot => pick(side, slot) ?? []),
        ),
      };
    });

    let stageW = stage.clientWidth;
    let stageH = stage.clientHeight;
    let unit = 100;
    let scale = SHEET_SCALE;
    let loop = n * 6;
    let cull = 20;
    let dirty = true;
    let snap = true;
    let visible = true;
    let offset = 0;
    let scrubVel = 0;
    let openingAt: number | null = null;
    let last = performance.now();
    let raf = 0;
    // Pointer: a drag that starts on a sheet spins it, one that starts on the background scrubs
    // the whole row; a plain click on a sheet flips it over.
    let drag: {
      id: number;
      sheet: SheetState | null;
      x: number;
      y: number;
      t: number;
      moved: number;
    } | null = null;
    // Where a mouse is over the stage, in world units across and -1..1 down: the sheets near it
    // lean a little to face it. A finger has no hover, so touch leaves this empty.
    let hover: { x: number; y: number } | null = null;
    // Where the stage is on screen, read at most once after a resize or a scroll: asking the
    // browser on every pointer move would force a layout pass in the middle of a frame.
    let box: DOMRect | null = null;
    const forgetBox = () => {
      box = null;
    };

    // Lays the row out by the sheets' real widths with the same gap between all. Works from
    // cached sizes only: observers below keep them current and mark the layout dirty.
    const layout = () => {
      const perspective = stageH / 2 / TAN_HALF_FOV;
      unit = perspective / CAMERA_Z;
      // Narrow screens: sheets shrink with the width, but not below about two thirds of a phone.
      scale = SHEET_SCALE * clamp(stageW / 1200, 0.52, 1);
      stage.style.perspective = `${perspective}px`;
      let cursor = 0;
      for (const sheet of sheets) {
        const w = (sheet.width * scale) / unit;
        sheet.slot = cursor + w / 2;
        // The gap shrinks with the sheets, so a phone still shows a neighbour at the edge.
        cursor += w + (GAP * scale) / SHEET_SCALE;
      }
      loop = cursor;
      // Start with the first sheet in the middle of the screen.
      const first = sheets[0]?.slot ?? 0;
      for (const sheet of sheets) {
        sheet.slot -= first;
        if (snap) sheet.at = sheet.slot;
      }
      // Half the row that can be on screen: the far end of the arc sees the most, plus a sheet.
      cull = ((stageW / 2 / unit) * (CAMERA_Z + 4.2)) / CAMERA_Z + 5;
      dirty = false;
      snap = false;
    };

    const stageObserver = new ResizeObserver(([entry]) => {
      if (!entry) return;
      stageW = entry.contentRect.width;
      stageH = entry.contentRect.height;
      dirty = true;
      snap = true; // a resize is not a reason to glide
      box = null;
    });
    stageObserver.observe(stage);
    const faceObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        const face = entry.target as HTMLElement;
        const sheet = sheets[Number(face.dataset.face)];
        // An empty face is a sheet whose component has not mounted yet: its hint stands.
        if (sheet && face.firstElementChild?.childElementCount) sheet.width = face.offsetWidth;
      }
      dirty = true;
      // Until the entrance the row may jump into place; after it a resized neighbour glides.
      if (openingAt === null) snap = true;
    });
    for (const face of stage.querySelectorAll<HTMLElement>('[data-face]')) {
      faceObserver.observe(face);
    }
    // Scrolled away or in a background tab: the loop idles.
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    viewObserver.observe(stage);
    // Under a dialog (feedback, search) the stage holds still. A row that keeps moving under the
    // dialog's blurred backdrop is redrawn and re-blurred every frame, and the dialog's own
    // entrance stutters. Overlays lock the page scroll while open; that is the sign.
    let covered = false;
    const coverObserver = new MutationObserver(() => {
      covered = document.body.style.overflow === 'hidden';
    });
    coverObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });

    const keys = FACES.map(face => face.key);
    const startedAt = performance.now();
    let calm = 0;
    // The intro card makes its opening turn on its own clock until it lands or a hand takes it.
    let leadFree = reduce;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const sinceLast = now - last;
      const dt = Math.min(0.05, sinceLast / 1000);
      last = now;
      if (!visible || covered) return;
      // Everything is mounted and the page has gone quiet (or a component is taking too long):
      // the opening starts, and the backdrop fades in with it.
      if (openingAt === null) {
        const settled = ready.current.size >= n;
        calm = settled && sinceLast < CALM_MS ? calm + 1 : 0;
        if (calm >= CALM_FRAMES || now - startedAt > GIVE_UP) {
          snap = true;
          dirty = true;
          openingAt = now;
          performance.mark('landing-opening'); // how long the stage stayed empty
          document
            .querySelector<HTMLElement>("[data-slot='landing-backdrop']")
            ?.style.setProperty('opacity', '1');
        }
      }
      if (dirty) layout();
      // Seconds into the opening, and into the row's own motion, which starts as the card lands.
      const sinceOpening = openingAt === null ? -1 : (now - openingAt) / 1000;
      const t = sinceOpening < 0 ? -1 : sinceOpening - OPENING * 0.7;
      if (sinceOpening >= OPENING) leadFree = true;
      // How far the intro card is into its entrance, on its own clock, until it lands or a hand
      // takes it: 1 is at rest.
      const entered = leadFree ? 1 : sinceOpening < 0 ? 0 : clamp(sinceOpening / OPENING, 0, 1);
      const scrubbing = drag !== null && drag.sheet === null;

      if (!scrubbing) {
        // The row eases up to its cruise speed over the first seconds instead of starting at it.
        const cruise = clamp(t / 3, 0, 1);
        if (t >= 0 && !reduce) offset += SPEED * cruise * cruise * (3 - 2 * cruise) * dt;
        offset += scrubVel * dt;
        scrubVel *= Math.exp(-3 * dt);
      }
      const glide = 1 - Math.exp(-5 * dt);
      const wobble = now / 1000;

      for (let i = 0; i < n; i++) {
        const sheet = sheets[i];
        const parts = dom[i];
        if (!sheet || !parts) continue;
        if (drag?.sheet !== sheet) {
          if (sheet.flipTo === null && Math.abs(sheet.vel) > 3) {
            // Thrown: spins freely and slows down.
            sheet.vel *= Math.exp(-2.2 * dt);
          } else {
            // Settles like a spring on the side it is flipping to, or on the nearest one.
            const target = sheet.flipTo ?? Math.round(sheet.spin / Math.PI) * Math.PI;
            sheet.vel += ((target - sheet.spin) * 70 - sheet.vel * 13) * dt;
            if (Math.abs(target - sheet.spin) < 0.002 && Math.abs(sheet.vel) < 0.02) {
              sheet.spin = target;
              sheet.vel = 0;
              sheet.flipTo = null;
            }
          }
          sheet.spin += sheet.vel * dt;
        }
        if (i === 0 && !leadFree) {
          sheet.spin = -OPENING_TURN * (1 - spring(entered));
          sheet.vel = 0;
        }
        // A sheet whose slot moved (a neighbour changed size) glides to it.
        sheet.at += (sheet.slot - sheet.at) * glide;
        const x = wrap(sheet.at - offset, loop);
        const ax = Math.abs(x);

        // The second axis: a sheet near the pointer leans to face it, top or bottom edge
        // forward, and a sheet held by the pointer keeps the tilt the hand gave it. A soft
        // spring carries it there and back, so it overshoots a touch, like something with weight.
        if (drag?.sheet !== sheet) {
          const near = hover ? Math.exp(-(((x - hover.x) / LEAN_REACH) ** 2)) : 0;
          const lean = hover && !reduce ? hover.y * LEAN * near : 0;
          sheet.tiltVel += ((lean - sheet.tilt) * 38 - sheet.tiltVel * 7.5) * dt;
          sheet.tilt += sheet.tiltVel * dt;
        }

        // A sheet enters once its component is ready: the nearest neighbours right behind the
        // intro card, the farther ones a little later each.
        if (sheet.shownAt === null && sinceOpening >= 0 && ready.current.has(keys[i] ?? '')) {
          const due = (openingAt ?? now) + (FOLLOW + 0.14 * Math.min(ax / 6, 4)) * 1000;
          sheet.shownAt = Math.max(now, due);
        }

        // Off to the side of the screen: hide it once and skip all the work.
        const hidden = ax > cull;
        if (hidden !== sheet.hidden) {
          sheet.hidden = hidden;
          parts.el.style.visibility = hidden ? 'hidden' : 'visible';
        }
        if (hidden) continue;

        // Entrance: sheets rise out of the depth and unfold towards the viewer, the centre one
        // first.
        // The intro card has its own entrance: it clears quickly as it turns and shrinks to its
        // size, with no rise and no unfold.
        const lead = i === 0;
        const p = lead
          ? sinceOpening < 0
            ? 0
            : smooth(clamp(entered / 0.3, 0, 1))
          : sheet.shownAt === null
            ? 0
            : easeOut(clamp((now - sheet.shownAt) / 1700, 0, 1));
        const unfold = reduce || lead ? 0 : (1 - p) * -0.9;
        const rise = lead ? 0 : 1 - p;
        const grow = lead ? 1 + OPENING_SCALE * (1 - smooth(entered)) : 1;
        const y = Math.max(-1.04, 0.01 - 0.00475 * x * x) - 0.36 * rise;
        const z = Math.max(-4.2, 2.2 - 0.029 * x * x) - 1.85 * rise;
        const yaw = yawAt(x) + rand(i, 1) * 0.05 + sheet.spin + unfold;
        const roll = clamp(x * 0.026, -0.199, 0.199) + rand(i, 2) * 0.03;
        const pitch =
          rand(i, 3) * 0.12 + sheet.tilt + (reduce ? 0 : Math.sin(wobble * 0.9 + i * 1.7) * 0.03);
        parts.el.style.transform = `translate3d(${(x * unit).toFixed(2)}px,${(-y * unit).toFixed(2)}px,${(z * unit).toFixed(2)}px) rotateX(${(-pitch).toFixed(4)}rad) rotateY(${yaw.toFixed(4)}rad) rotateZ(${(-roll).toFixed(4)}rad) scale(${(scale * grow).toFixed(4)})`;

        // Fade-in belongs to the faces (opacity on the sheet itself would flatten its 3D) and is
        // written only while it changes.
        if (p !== sheet.faded) {
          sheet.faded = p;
          const opacity = p.toFixed(3);
          for (const face of parts.faces) face.style.opacity = opacity;
        }

        // Light: the face normal after pitch and yaw decides how deep the shade is and how
        // bright the highlight; each is a ready-made layer whose opacity is all that changes.
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);
        const front: [number, number, number] = [sy, -Math.sin(pitch) * cy, Math.cos(pitch) * cy];
        const back: [number, number, number] = [-front[0], -front[1], -front[2]];

        // The shadow is a flat layer in the sheet's own plane, so it only reads as a shadow while
        // the sheet faces the viewer. Seen edge-on it would be a dark smear under the slab: it
        // fades out before that.
        const cast = p * clamp((Math.abs(front[2]) - 0.3) / 0.45, 0, 1);
        if (parts.shadow && Math.abs(cast - sheet.shadow) >= 0.01) {
          sheet.shadow = cast;
          parts.shadow.style.opacity = cast.toFixed(2);
        }
        const frontGlint = glint(front);
        const backGlint = glint(back);
        const values = [
          1 - lit(front),
          frontGlint,
          frontGlint,
          1 - lit(back),
          backGlint,
          backGlint,
        ];
        for (let k = 0; k < values.length; k++) {
          const value = values[k] ?? 0;
          const layer = parts.lights[k];
          if (!layer || Math.abs(value - (sheet.light[k] ?? -1)) < 0.01) continue;
          sheet.light[k] = value;
          layer.style.opacity = value.toFixed(2);
          // The band also slides across the face as it turns.
          if (k % 3 === 2) layer.style.transform = `translateX(${(-sy * 160).toFixed(1)}%)`;
        }
      }
    };
    raf = requestAnimationFrame(frame);

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = (e.target as HTMLElement).closest<HTMLElement>('[data-sheet]');
      const sheet = target ? (sheets[Number(target.dataset.sheet)] ?? null) : null;
      if (sheet === sheets[0]) leadFree = true;
      drag = {
        id: e.pointerId,
        sheet,
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        moved: 0,
      };
      if (!sheet) scrubVel = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        box ??= stage.getBoundingClientRect();
        hover = {
          x: (e.clientX - box.left - box.width / 2) / unit,
          y: clamp((e.clientY - box.top - box.height / 2) / (box.height / 2), -1, 1),
        };
      }
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      const now = performance.now();
      const dt = Math.max(0.001, (now - drag.t) / 1000);
      const wasClick = drag.moved <= 6;
      drag.moved += Math.abs(dx);
      if (drag.moved <= 6) return;
      if (wasClick) {
        try {
          stage.setPointerCapture(drag.id);
        } catch {
          // The pointer is already gone (released outside the window): the drag just ends.
        }
        if (drag.sheet) {
          drag.sheet.vel = 0;
          drag.sheet.flipTo = null;
        }
      }
      if (drag.sheet) {
        const d = dx * 0.009;
        drag.sheet.spin += d;
        drag.sheet.vel = d / dt;
        // Up and down tips it on the other axis, far less than it spins, and it springs back.
        const tip = clamp(drag.sheet.tilt + dy * TIP, -TIP_MAX, TIP_MAX) - drag.sheet.tilt;
        drag.sheet.tilt += tip;
        drag.sheet.tiltVel = tip / dt;
      } else {
        const d = -dx / (unit * 1.2);
        offset += d;
        scrubVel = d / dt;
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = now;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { sheet } = drag;
      if (drag.moved <= 6) {
        // A click: flip the sheet to its other side.
        if (sheet) {
          const side = Math.round((sheet.flipTo ?? sheet.spin) / Math.PI);
          sheet.flipTo = (side + 1) * Math.PI;
          play('tap');
          whoosh(0.5, 1);
        }
      } else {
        // A release after a pause is not a fling.
        const paused = performance.now() - drag.t > 80;
        if (sheet) {
          sheet.vel = paused ? 0 : clamp(sheet.vel, -14, 14);
          // A real throw is heard; a nudge is not.
          if (Math.abs(sheet.vel) > 5) whoosh(Math.abs(sheet.vel) / 14, Math.sign(sheet.vel));
          sheet.tiltVel = paused ? 0 : clamp(sheet.tiltVel, -3, 3);
        } else scrubVel = paused ? 0 : clamp(scrubVel, -30, 30);
      }
      drag = null;
    };
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    const onLeave = () => {
      hover = null;
    };
    stage.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', forgetBox, { passive: true });
    return () => {
      window.removeEventListener('scroll', forgetBox);
      stage.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
      stageObserver.disconnect();
      faceObserver.disconnect();
      viewObserver.disconnect();
      coverObserver.disconnect();
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const lights = (side: 'front' | 'back') => (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 overflow-hidden rounded-16'
    >
      <div data-light={`${side}-shade`} className='landing-shade absolute inset-0 opacity-0' />
      <div data-light={`${side}-glow`} className='landing-glow absolute inset-0 opacity-0' />
      <div data-light={`${side}-band`} className='landing-band absolute inset-y-0 opacity-0' />
    </div>
  );

  return (
    <div
      ref={stageRef}
      data-slot='landing-stage'
      className='absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing'
    >
      <div className='absolute top-1/2 left-1/2 size-0 [transform-style:preserve-3d]'>
        {/* oxlint-disable-next-line react/refs -- `ready.current` is written only by the `face.render` callback, which faces call from their effects, never during render. */}
        {FACES.map((face, i) => (
          <div
            key={face.key}
            data-sheet={i}
            className='absolute top-0 left-0 origin-top-left cursor-pointer will-change-transform [transform-style:preserve-3d]'
          >
            <div
              className='relative -translate-x-1/2 -translate-y-1/2 [transform-style:preserve-3d]'
              style={{ '--slab': `${THICKNESS}px` } as CSSProperties}
            >
              {/* The slab, after frosted acrylic. Four walls close its straight sides: each is a
                  strip as wide as the slab is thick, turned on edge, with the milky gradient of
                  a cut acrylic edge (bright at both rims, translucent between). */}
              {WALLS.map(wall => (
                <div
                  key={wall}
                  data-fade
                  aria-hidden='true'
                  className={cn('landing-wall absolute opacity-0', wall)}
                />
              ))}
              <div
                data-shadow
                aria-hidden='true'
                className='landing-shadow absolute inset-0 rounded-16 opacity-0'
                style={{ transform: `translateZ(${-THICKNESS / 2}px)` }}
              />
              {/* Layers through the body round the corners the walls leave open. */}
              {EDGE_LAYERS.map(({ zPx, color }) => (
                <div
                  key={zPx}
                  data-fade
                  aria-hidden='true'
                  className='landing-edge absolute rounded-16 opacity-0'
                  style={{ transform: `translateZ(${zPx}px)`, background: color }}
                />
              ))}
              <div
                data-face={i}
                data-fade
                className={`rp-not-doc relative rounded-16 border border-border-primary-light bg-bg-surface-1 opacity-0 [backface-visibility:hidden] ${face.bare ? 'p-8' : 'p-24'}`}
                style={{ transform: `translateZ(${THICKNESS / 2}px)` }}
              >
                {/* Decorative for now: overlays (chart tooltips, menus) portal out of the 3D sheet. */}
                <div inert className='pointer-events-none'>
                  {face.render(() => {
                    ready.current.add(face.key);
                  })}
                </div>
                {lights('front')}
              </div>
              {/* The back of the sheet: what the component is, in one breath. */}
              <div
                data-fade
                className='landing-back absolute inset-0 flex flex-col justify-between overflow-hidden rounded-16 border border-border-primary-light bg-bg-surface-1 p-24 opacity-0 [backface-visibility:hidden]'
                style={{ transform: `rotateY(180deg) translateZ(${THICKNESS / 2}px)` }}
              >
                <span className='font-mono text-xs text-text-secondary'>
                  {String(i + 1).padStart(2, '0')} / {String(FACES.length).padStart(2, '0')}
                </span>
                <div className='flex flex-col gap-8'>
                  <span className='font-sans-display text-3xl font-medium tracking-tight text-text-primary'>
                    {face.title}
                  </span>
                  <span className='max-w-[360px] text-base text-text-primary'>{face.note}</span>
                  {/* Only where the sheet is tall enough to hold it. */}
                  <div className='landing-when mt-8 flex-col gap-4'>
                    <span className='font-mono text-xs text-text-secondary uppercase'>
                      When to use
                    </span>
                    <ul className='m-0 flex list-none flex-col gap-2 p-0 text-sm text-text-primary'>
                      {face.when.map(line => (
                        <li key={line} className='flex gap-8'>
                          <span aria-hidden='true' className='text-text-secondary'>
                            –
                          </span>
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {lights('back')}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The design system's pixel AnimatedBackground behind the sheets (the same sweep of dots as on
 * the sign-in page). It draws on its own canvas with its own loop, so it is mounted only while
 * the first screen is on screen: scrolled away, it costs nothing. It takes no pointer events,
 * so dragging the empty space still scrubs the row of sheets above it. It stays invisible until
 * the opening starts (the stage sets its opacity), so the freeze while components mount is never
 * seen as a stutter in the dots.
 */
function Backdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry?.isIntersecting ?? true),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      data-slot='landing-backdrop'
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 ease-out'
    >
      {onScreen && <AnimatedBackground className='size-full' />}
    </div>
  );
}

// How far the page scrolls while the first screen turns into a card, and how much room the card
// leaves under itself for the next row, both as a share of the viewport height.
const SHRINK_SCROLL = 0.35;
const SHRINK_ROOM = 0.28;
const HEADER_ROOM = 72; // the 64px header plus a little air

export function LandingHero() {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const outlineRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // On scroll the pinned first screen shrinks to a rounded card under the header while the cards
  // below rise to meet it; then they all scroll on as one layout.
  //
  // The frame is a box with `overflow: hidden` and a radius whose four edges move in. Its content
  // keeps the size of the whole screen and is shifted back by the same amount, so nothing inside
  // is ever resized or re-laid out, and the rounded clip is one the compositor does on its own.
  useEffect(() => {
    let raf = 0;
    let lastP = -1;
    const update = () => {
      raf = 0;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const p = clamp(window.scrollY / (vh * SHRINK_SCROLL), 0, 1);
      if (p === lastP) return;
      lastP = p;
      const gutter = vw < 640 ? 16 : 48;
      const side = p * Math.max(gutter, (vw - 1344) / 2 + gutter);
      const top = p * HEADER_ROOM;
      const bottom = p * vh * SHRINK_ROOM;
      const frame = frameRef.current;
      if (frame) {
        frame.style.inset = `${top.toFixed(1)}px ${side.toFixed(1)}px ${bottom.toFixed(1)}px`;
        frame.style.borderRadius = `calc(var(--landing-radius) * ${p.toFixed(3)})`;
      }
      // The outline of a bento card comes in as the screen becomes one.
      if (outlineRef.current) outlineRef.current.style.opacity = p.toFixed(3);
      // The content stays where it was on screen while the frame's edges close in on it.
      if (canvasRef.current) {
        canvasRef.current.style.transform = `translate3d(${(-side).toFixed(1)}px,${(-top).toFixed(1)}px,0)`;
      }
      // The sheets stay centred in what is left of the frame, a little smaller.
      if (innerRef.current) {
        innerRef.current.style.transform = `translate3d(0,${(-(bottom - top) / 2).toFixed(1)}px,0) scale(${(1 - p * 0.14).toFixed(4)})`;
      }
      headerRef.current?.style.setProperty('--landing-p', p.toFixed(3));
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <>
      <div ref={headerRef} className='contents'>
        <SiteHeader floating />
      </div>
      {/* The track is taller than the screen by the shrink distance: the first screen stays
          pinned for exactly that long. */}
      <div style={{ height: `${(1 + SHRINK_SCROLL) * 100}svh` }}>
        <section
          data-slot='landing-hero'
          data-anchor='Top'
          className='sticky top-0 h-svh w-full overflow-hidden'
        >
          <div ref={frameRef} className='landing-smooth absolute inset-0 overflow-hidden'>
            {/* Always the size of the whole screen, whatever the frame around it does. */}
            <div
              ref={canvasRef}
              className='absolute top-0 left-0 h-svh w-screen bg-[radial-gradient(ellipse_at_50%_42%,var(--color-bg-surface-1)_0%,var(--color-bg-light-primary)_100%)] will-change-transform'
            >
              <BrowserOnly fallback={null}>{() => <Backdrop />}</BrowserOnly>
              <div ref={innerRef} className='absolute inset-0 will-change-transform'>
                <BrowserOnly fallback={null}>{() => <Stage />}</BrowserOnly>
              </div>
            </div>
            {/* The same hairline the bento cards wear, drawn over the content so the clip never
                eats it. Invisible while the hero is still the whole screen. */}
            <div
              ref={outlineRef}
              aria-hidden='true'
              className='landing-smooth pointer-events-none absolute inset-0 rounded-[inherit] border border-border-primary-light opacity-0'
            />
          </div>
        </section>
      </div>
      {/* Pulled up into the room the card left, so the next row arrives right under it. */}
      <div style={{ marginTop: `calc(${-SHRINK_ROOM * 100}svh + 16px)` }} className='relative'>
        <LandingBento />
      </div>
      <LandingAnchors />
    </>
  );
}
