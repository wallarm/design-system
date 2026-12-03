// A letter board, after the home page of cds.coinbase.com: twelve by four cells that spell a
// line about the system, then scramble and settle into the next one. Letters that the two lines
// share stay where they are. Now and then a turning cell or two blinks in a soft color of the
// palette. A click skips ahead, a cell scrambles under the pointer, and the last cell is a button
// that calls the next line. Lines are placeholders to be edited.
import { useEffect, useRef, useState } from 'react';
import { RefreshCcw } from '@wallarm-org/design-system/icons/RefreshCcw';

const COLS = 12;
const ROWS = 4;
const CELLS = COLS * ROWS;
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@+/<>~!?';

const TICK = 45; // ms between two faces of a scrambling cell
const HOLD = 6500; // ms a line stays once it has settled
const SETTLE_FROM = 700; // a changing cell scrambles at least this long,
const SETTLE_SPREAD = 1300; // and at most this much longer
const POKE = 420; // ms a cell scrambles under the pointer
const HUES = 6; // colors a turning cell can blink in, see .landing-board-cell[data-hue]
const COLOR_TURNS = 0.85; // share of the reassemblies that show any color at all
const BLINKS = 4; // at most this many cells blink in one reassembly
const BLINK_FROM = 320; // a blink lasts at least this long,
const BLINK_SPREAD = 320; // and at most this much longer

/** Each line fills the board: words up to 12 letters, four rows, the last cell left for the button. */
export const BOARD_LINES = [
  'ONE SYSTEM FOR HUMANS AND THEIR AGENTS',
  'PROTOTYPE IN MINUTES THEN SHIP IT SECURE',
  '110+ COMPONENTS AND ZERO EXCUSES',
  'DARK MODE COMES FREE WITH EVERY COMPONENT',
  'YOUR AGENT HAS ALREADY READ THE DOCS',
  'DENSE SCREENS CALM EYES HAPPY ANALYSTS',
  'DESIGNED IN FIGMA SHIPPED IN REACT',
  'ASK THE MCP IT KNOWS EVERY SINGLE PROP',
  'PIXELS ALIGNED ATTACKS BLOCKED',
  'NEVER BOLD ALWAYS MEDIUM FOREVER',
  'ACCESSIBLE BY DEFAULT NOT BY REQUEST',
  'VIBE CODING WELCOME WE KEEP IT ON BRAND',
  'SAME BUTTON EVERYWHERE SINCE VERSION ONE',
  'COPY A TEMPLATE SWAP THE DATA SHIP',
  'LESS CUSTOM CSS MORE FRIDAY RELEASES',
  'STOP REDRAWING THE SAME DROPDOWN',
  'EVEN YOUR PM CAN PROTOTYPE NOW SORRY',
  'THE FOUR PIXEL GRID IS A LIFESTYLE',
  'FIGMA AND CODE FINALLY AGREE ON NAMES',
  'BUILT FOR SECURITY TEAMS AT 3 AM',
  'YOUR AGENT SHIPS WHILE YOU GET COFFEE',
  'WE READ THE DOCS SO YOUR AGENT CAN TOO',
  'NO YOU CANNOT HAVE A CUSTOM BUTTON',
  'THE AGENT DID IT AND IT IS ON BRAND',
  'YOUR LLM CALLED IT WANTS OUR TOKENS',
  'TRUST THE SYSTEM NOT THE SCREENSHOT',
  'SHIP FIRST ARGUE ABOUT PADDING NEVER',
  'YOUR FIGMA FILE CALLED IT IS JEALOUS',
  'AGENTS DO NOT GUESS HERE THEY LOOK IT UP',
  'CLAUDE ALREADY KNOWS OUR BUTTON',
  'DETACH NOTHING IMPORT EVERYTHING',
  'IT IS NOT MAGIC IT IS AN MCP SERVER',
  'HALLUCINATE LESS IMPORT MORE COMPONENTS',
  'YOUR AGENT IS A BETTER DESIGNER NOW SORRY',
  'STEAL THIS SCREEN WE REALLY INSIST',
  'MADE BY HUMANS LOVED BY THE ROBOTS',
  'TOKENS NOT HEX CODES PRETTY PLEASE',
  'WE DID THE BORING PART YOU ARE WELCOME',
  'RTFM SAID NO AGENT EVER THEY JUST DID',
];

/** Lays a line out on the board: words wrap at the row's end, the rest is padded with spaces. */
export function layoutLine(line: string): string {
  const rows: string[] = [];
  let row = '';
  for (const word of line.split(' ')) {
    if (row && row.length + 1 + word.length > COLS) {
      rows.push(row);
      row = word;
    } else {
      row = row ? `${row} ${word}` : word;
    }
  }
  rows.push(row);
  return rows
    .slice(0, ROWS)
    .map(text => text.padEnd(COLS, ' ').slice(0, COLS))
    .join('')
    .padEnd(CELLS, ' ');
}

const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? ' ';

interface BoardApi {
  skip: () => void;
  poke: (cell: number) => void;
}

export function LandingBoard() {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<BoardApi | null>(null);
  const [faces, setFaces] = useState(() => layoutLine(BOARD_LINES[0] ?? ''));
  const [tints, setTints] = useState(() => '0'.repeat(CELLS));
  const [line, setLine] = useState(BOARD_LINES[0] ?? '');

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The first line is the served one; the rest come in a fresh order on every visit.
    const rest = BOARD_LINES.slice(1).sort(() => Math.random() - 0.5);
    const queue = [BOARD_LINES[0] ?? '', ...rest];
    let at = 0;
    let target = layoutLine(queue[0] ?? '');
    const until: number[] = new Array(CELLS).fill(0);
    const hue: number[] = new Array(CELLS).fill(0);
    const blinkFrom: number[] = new Array(CELLS).fill(0);
    const blinkTo: number[] = new Array(CELLS).fill(0);
    const anyHue = () => 1 + Math.floor(Math.random() * HUES);
    let ticking = 0;
    let waiting = 0;
    let visible = false;

    const tick = () => {
      const now = performance.now();
      let busy = false;
      let next = '';
      let lit = '';
      for (let i = 0; i < CELLS; i++) {
        if ((until[i] ?? 0) > now) {
          busy = true;
          next += glyph();
          lit += now >= (blinkFrom[i] ?? 0) && now < (blinkTo[i] ?? 0) ? (hue[i] ?? 0) : 0;
        } else {
          next += target[i];
          lit += '0';
        }
      }
      setFaces(next);
      setTints(lit);
      ticking = busy ? window.setTimeout(tick, TICK) : 0;
    };
    const run = () => {
      if (!ticking) tick();
    };
    const schedule = (delay: number) => {
      window.clearTimeout(waiting);
      waiting = 0;
      if (visible) waiting = window.setTimeout(advance, delay);
    };
    const advance = () => {
      const previous = target;
      at = (at + 1) % queue.length;
      target = layoutLine(queue[at] ?? '');
      setLine(queue[at] ?? '');
      const now = performance.now();
      let longest = 0;
      const turning: number[] = [];
      for (let i = 0; i < CELLS - 1; i++) {
        const stays = previous[i] === target[i];
        // A letter both lines share holds still; an empty cell that stays empty joins in now and
        // then, so the whole board is seen to turn over.
        if (stays && (target[i] !== ' ' || Math.random() < 0.45)) continue;
        const time = calm ? 0 : SETTLE_FROM * (stays ? 0.4 : 1) + Math.random() * SETTLE_SPREAD;
        until[i] = now + time;
        hue[i] = 0;
        if (time > BLINK_FROM + BLINK_SPREAD) turning.push(i);
        longest = Math.max(longest, time);
      }
      // Color is a rare guest: some reassemblies have none, the rest have one to three cells that
      // blink once at a moment of their own while they turn.
      if (Math.random() < COLOR_TURNS) {
        const count = 1 + Math.floor(Math.random() * BLINKS);
        for (let n = 0; n < count && turning.length; n++) {
          const [i] = turning.splice(Math.floor(Math.random() * turning.length), 1);
          if (i === undefined) break;
          const length = BLINK_FROM + Math.random() * BLINK_SPREAD;
          const room = (until[i] ?? now) - now - length;
          hue[i] = anyHue();
          blinkFrom[i] = now + Math.random() * room;
          blinkTo[i] = (blinkFrom[i] ?? now) + length;
        }
      }
      run();
      schedule(longest + HOLD);
    };

    api.current = {
      skip: advance,
      poke: cell => {
        if (calm) return;
        until[cell] = Math.max(until[cell] ?? 0, performance.now() + POKE);
        run();
      },
    };

    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) schedule(HOLD * 0.5);
        else window.clearTimeout(waiting);
      },
      { threshold: 0.4 },
    );
    seen.observe(el);

    return () => {
      seen.disconnect();
      window.clearTimeout(ticking);
      window.clearTimeout(waiting);
      api.current = null;
    };
  }, []);

  return (
    <div
      ref={root}
      data-slot='landing-board'
      data-anchor='In a few words'
      className='landing-board rp-not-doc relative col-span-12 pt-64 max-sm:pt-32'
    >
      {/* The line itself, for anyone who does not see the cells. */}
      <p className='sr-only' aria-live='off'>
        {line}
      </p>
      <div
        aria-hidden
        className='grid cursor-pointer grid-cols-[repeat(12,minmax(0,1fr))] gap-12 select-none max-sm:gap-6'
        onClick={() => api.current?.skip()}
      >
        {Array.from({ length: CELLS - 1 }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the cells are the grid's fixed positions
            key={i}
            className='landing-board-cell'
            data-hue={tints[i] === '0' ? undefined : tints[i]}
            onPointerEnter={() => api.current?.poke(i)}
          >
            {faces[i] === ' ' ? '' : faces[i]}
          </span>
        ))}
        <span />
      </div>
      <button
        type='button'
        aria-label='Show another line'
        className='landing-board-cell landing-board-next'
        onClick={() => api.current?.skip()}
      >
        <RefreshCcw size='lg' />
      </button>
    </div>
  );
}

LandingBoard.displayName = 'LandingBoard';
