// A picture board: a split-flap wall whose flaps carry no letters, only colors of the palette.
// Together they draw a word or a small chart, then every flap turns through its drum, in order,
// to the next picture. The board fills the card it is put in and runs past its edges, which cut
// the outer flaps: the number of columns and rows is
// counted from the card's size. A click calls the next picture, a flap spins under the pointer.
// The words are placeholders to be edited.
import { useEffect, useRef } from 'react';

import { flap as clack } from '../sound';

const GAP = 3; // px between flaps, see .landing-picture in global.css
const CELL = 19; // px a flap wants to be wide: 31 columns in the wide bento card, room for five letters
const MIN_COLS = 25; // enough for a four-letter word with a margin
const STEP = 70; // ms one flap takes to fall
const RIPPLE = 14; // ms of delay per cell of distance from the top left corner
const HOLD = 6000; // ms a picture stays

/** The drum every flap carries, in the order it turns: empty, then the colors in global.css. */
const DRUM = '0123456';
const EMPTY = '0';
const BRAND = '1';
const INK = '2';

/** Five by seven letters, row by row. */
const FONT: Record<string, string> = {
  A: '01110100011000111111100011000110001',
  B: '11110100011000111110100011000111110',
  C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110',
  E: '11111100001000011110100001000011111',
  F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101110',
  H: '10001100011000111111100011000110001',
  I: '11111001000010000100001000010011111',
  K: '10001100101010011000101001001010001',
  L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001',
  N: '10001110011010110011100011000110001',
  O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000',
  R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110',
  T: '11111001000010000100001000010000100',
  U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100',
  W: '10001100011000110101101011101110001',
  X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100',
  '0': '01110100011001110101110011000101110',
  '1': '00100011000010000100001000010001110',
  '2': '01110100010000100010001000100011111',
  '3': '11110000010000101110000010000111110',
  '4': '00010001100101010010111110001000010',
  '+': '00000001000010011111001000010000000',
};

/** A word and the color of each of its letters: a digit of the drum per letter. */
export const PICTURE_WORDS: [text: string, colors: string][] = [
  ['WADS', '2221'],
  ['110+', '2221'],
  ['SHIP', '2222'],
  ['AGENT', '22222'],
  ['MCP', '111'],
  ['A11Y', '2112'],
  ['FIGMA', '13456'],
  ['DARK', '2222'],
  ['REACT', '33333'],
  ['TOKEN', '22212'],
  ['4PX', '122'],
  ['CALM', '5555'],
  ['BLOCK', '22222'],
  ['HELLO', '22221'],
];

type Scene = (x: number, y: number, cols: number, rows: number) => string;

const word =
  (text: string, colors: string): Scene =>
  (x, y, cols, rows) => {
    const lx = x - Math.floor((cols - (text.length * 6 - 1)) / 2);
    const ly = y - Math.floor((rows - 7) / 2);
    if (lx < 0 || ly < 0 || ly > 6 || lx % 6 === 5) return EMPTY;
    const at = Math.floor(lx / 6);
    const glyph = FONT[text[at] ?? ''];
    return glyph?.[ly * 5 + (lx % 6)] === '1' ? (colors[at] ?? INK) : EMPTY;
  };

/** A steady, uneven number between 0 and 1 for a column: the same on every visit. */
const noise = (x: number) => {
  const v = Math.sin(x * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

/** Requests over time: ink bars, the spikes in the brand color. */
const bars: Scene = (x, y, _cols, rows) => {
  const level = 0.25 + 0.75 * noise(x + 3);
  if (rows - y > Math.max(1, Math.round(level * (rows - 1)))) return EMPTY;
  return level > 0.86 ? BRAND : INK;
};

/** The palette in diagonal bands. */
const bands: Scene = (x, y) => String(1 + (Math.floor((x + y * 2) / 4) % 6));

/** A line chart: a wave two flaps thick, with one flap of the brand color at each crest. */
const wave: Scene = (x, y, _cols, rows) => {
  const line = (rows - 2) / 2 + Math.sin(x * 0.42) * ((rows - 3) / 2);
  const d = y - Math.round(line);
  if (d !== 0 && d !== 1) return EMPTY;
  return d === 0 && Math.sin(x * 0.42) < -0.96 ? BRAND : '3';
};

const PATTERNS: Scene[] = [bars, bands, wave];

const DOWN: Keyframe[] = [
  { transform: 'perspective(500px) rotateX(0deg)' },
  { transform: 'perspective(500px) rotateX(-90deg)', offset: 0.5 },
  { transform: 'perspective(500px) rotateX(-90deg)' },
];
const UP: Keyframe[] = [
  { transform: 'perspective(500px) rotateX(90deg)' },
  { transform: 'perspective(500px) rotateX(90deg)', offset: 0.5 },
  { transform: 'perspective(500px) rotateX(0deg)' },
];

interface Flap {
  /** Shows a face at once. */
  put: (face: string) => void;
  /** Turns through the drum to a face, after a delay. */
  set: (face: string, delay: number) => void;
  /** One full turn of the drum, back to the face it shows. */
  spin: () => void;
  stop: () => void;
}

function makeFlap(parent: HTMLElement, calm: boolean): Flap {
  const el = document.createElement('span');
  el.className = 'landing-picture-flap';
  const half = (name: string) => {
    const h = document.createElement('i');
    h.dataset.half = name;
    el.appendChild(h);
    return h;
  };
  // Two still halves, and two that turn: the top one falls away, the bottom one lands.
  const top = half('top');
  const bottom = half('bottom');
  const falling = half('top-turn');
  const landing = half('bottom-turn');
  parent.appendChild(el);

  let cur = 0;
  let target = 0;
  let extra = 0; // faces still to pass before the flap may stop
  let busy = false;
  let waiting = 0;
  let dead = false;

  const show = (i: number) => {
    for (const h of [top, bottom, falling, landing]) h.dataset.c = DRUM[i];
  };
  const run = () => {
    if (dead || (cur === target && extra === 0)) {
      busy = false;
      return;
    }
    if (extra > 0) extra--;
    const next = (cur + 1) % DRUM.length;
    const face = DRUM[next];
    top.dataset.c = face;
    landing.dataset.c = face;
    const down = falling.animate(DOWN, { duration: STEP, fill: 'forwards' });
    const up = landing.animate(UP, { duration: STEP });
    up.onfinish = () => {
      cur = next;
      bottom.dataset.c = face;
      falling.dataset.c = face;
      down.cancel();
      // Small flaps: a lighter, higher clack than the letter board's.
      clack(0.3, 1.6);
      run();
    };
  };
  const start = (delay: number) => {
    if (busy) return;
    busy = true;
    if (delay) waiting = window.setTimeout(run, delay);
    else run();
  };

  return {
    put: face => {
      cur = target = Math.max(0, DRUM.indexOf(face));
      show(cur);
    },
    set: (face, delay) => {
      target = Math.max(0, DRUM.indexOf(face));
      if (calm) {
        cur = target;
        show(cur);
      } else if (cur !== target) start(delay);
    },
    spin: () => {
      if (calm || busy) return;
      extra = DRUM.length;
      start(0);
    },
    stop: () => {
      dead = true;
      window.clearTimeout(waiting);
    },
  };
}

export function LandingPictureBoard({ className = '' }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let flaps: Flap[] = [];
    let cols = 0;
    let rows = 0;
    let scenes: Scene[] = [];
    let at = 0;
    let visible = false;

    const paint = (now: boolean) => {
      const scene = scenes[at % scenes.length];
      if (!scene) return;
      flaps.forEach((flap, i) => {
        const x = i % cols;
        const y = Math.floor(i / cols);
        const face = scene(x, y, cols, rows);
        if (now) flap.put(face);
        else flap.set(face, (x + y) * RIPPLE);
      });
    };
    const next = () => {
      at++;
      paint(false);
    };

    // Counts the flaps that fit the card and lays the board out again when the count changes.
    const build = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const nextCols = Math.max(MIN_COLS, Math.round((w + GAP) / (CELL + GAP)));
      const cell = (w - (nextCols - 1) * GAP) / nextCols;
      const nextRows = Math.max(9, Math.round((h + GAP) / (cell + GAP)));
      if (nextCols === cols && nextRows === rows) return;
      for (const flap of flaps) flap.stop();
      el.replaceChildren();
      cols = nextCols;
      rows = nextRows;
      el.style.setProperty('--cols', String(cols));
      el.style.setProperty('--rows', String(rows));
      flaps = Array.from({ length: cols * rows }, () => makeFlap(el, calm));
      // Words that fit this width, with a pattern after every second one.
      const words = PICTURE_WORDS.filter(([text]) => text.length * 6 + 1 <= cols);
      scenes = [];
      words.forEach(([text, colors], i) => {
        scenes.push(word(text, colors));
        if (i % 2 === 1) scenes.push(PATTERNS[((i - 1) / 2) % PATTERNS.length] ?? bars);
      });
      paint(true);
    };
    build();

    const resized = new ResizeObserver(build);
    resized.observe(el);
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
      },
      { threshold: 0.3 },
    );
    seen.observe(el);
    const timer = calm
      ? 0
      : window.setInterval(() => {
          if (visible && !document.hidden) next();
        }, HOLD);

    const onClick = () => next();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      next();
    };
    const onOver = (event: PointerEvent) => {
      const cell = (event.target as HTMLElement).closest('.landing-picture-flap');
      if (!cell) return;
      flaps[Array.prototype.indexOf.call(el.children, cell)]?.spin();
    };
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', onKey);
    el.addEventListener('pointerover', onOver);

    return () => {
      resized.disconnect();
      seen.disconnect();
      window.clearInterval(timer);
      el.removeEventListener('click', onClick);
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('pointerover', onOver);
      for (const flap of flaps) flap.stop();
      el.replaceChildren();
    };
  }, []);

  return (
    <div
      data-slot='landing-picture'
      className={`landing-picture-card rp-not-doc landing-round relative overflow-hidden border border-border-primary-light bg-bg-light-primary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-focus-primary ${className}`}
    >
      <div
        ref={root}
        role='button'
        tabIndex={0}
        aria-label='Picture board. Press for the next picture'
        className='landing-picture'
      />
    </div>
  );
}

LandingPictureBoard.displayName = 'LandingPictureBoard';
