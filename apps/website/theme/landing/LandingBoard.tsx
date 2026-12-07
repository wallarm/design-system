// A letter board, after the home page of cds.coinbase.com, built as a split-flap device in a
// black case (after Solari boards and Vestaboard): twelve by four cells that spell a line about
// the system, then turn over into the next one. Every cell is a drum of flaps in one fixed order:
// to show a new letter it flips through every flap between the old one and the new, the top half
// of each falling over the bottom, so a far letter turns longer than a near one and the line
// comes together unevenly, as on a station board. Letters that the two lines share stay where
// they are. Now and then a turning cell or two blinks in a soft color of the palette. A click
// skips ahead, a cell under the pointer runs its whole drum round, and the last cell is a button
// that calls the next line. Lines are placeholders to be edited.
import { useEffect, useRef, useState } from 'react';
import { RefreshCcw } from '@wallarm-org/design-system/icons/RefreshCcw';
import { flap as clack } from '../sound';

const COLS = 12;
const ROWS = 4;
const CELLS = COLS * ROWS;
// The drum: a blank flap, then the flaps in the order every cell turns through them.
const DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@+/<>~!?';

const FLIP = 45; // ms one flap takes to fall
const FLIP_SPREAD = 0.12; // drums are not twins: each run is this much faster or slower
const START_SPREAD = 160; // ms: cells do not all start on the same frame
const IDLE_TURN = 0.2; // share of the blank cells that run a whole round anyway
const HOLD = 6500; // ms a line stays once it has settled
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

const flapOf = (char: string) => Math.max(0, DRUM.indexOf(char));

interface BoardApi {
  skip: () => void;
  poke: (cell: number) => void;
}

/** One cell's drum: the four text nodes that make a flap, and where the drum is in its turn. */
interface Drum {
  el: HTMLElement;
  leaf: HTMLElement;
  /** Fixed halves: the top shows the flap coming, the bottom the flap leaving. */
  top: Text;
  bottom: Text;
  /** The falling leaf: the leaving flap's top on its front, the coming flap's bottom on its back. */
  front: Text;
  back: Text;
  /** The flap on show, flaps still to fall, when the falling one started and how long each takes. */
  at: number;
  left: number;
  from: number;
  pace: number;
  hue: number;
  blinkFrom: number;
  blinkTo: number;
  lit: number;
}

const FIRST = layoutLine(BOARD_LINES[0] ?? '');
const HALVES = [
  ['top', 'top'],
  ['bottom', 'bottom'],
] as const;

export function LandingBoard() {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<BoardApi | null>(null);
  const [line, setLine] = useState(BOARD_LINES[0] ?? '');

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The cells are drawn once; from here on only their text nodes and the leaf's angle change.
    // A text node's own value, not the element's content: swapping nodes makes the browser
    // restyle the whole page (see theme/textRuler.ts), changing a value does not.
    const drums: Drum[] = [];
    for (const cell of el.querySelectorAll<HTMLElement>('[data-cell]')) {
      const text = (name: string) => cell.querySelector(`[data-flap='${name}']`)?.firstChild;
      const leaf = cell.querySelector<HTMLElement>('[data-leaf]');
      const [top, bottom, front, back] = ['top', 'bottom', 'front', 'back'].map(text);
      if (!leaf || !(top instanceof Text) || !(bottom instanceof Text)) continue;
      if (!(front instanceof Text) || !(back instanceof Text)) continue;
      drums.push({
        el: cell,
        leaf,
        top,
        bottom,
        front,
        back,
        at: flapOf(FIRST[drums.length] ?? ' '),
        left: 0,
        from: 0,
        pace: FLIP,
        hue: 0,
        blinkFrom: 0,
        blinkTo: 0,
        lit: 0,
      });
    }

    // The first line is the served one; the rest come in a fresh order on every visit.
    const rest = BOARD_LINES.slice(1).sort(() => Math.random() - 0.5);
    const queue = [BOARD_LINES[0] ?? '', ...rest];
    let at = 0;
    const anyHue = () => 1 + Math.floor(Math.random() * HUES);
    let raf = 0;
    let waiting = 0;
    let visible = false;

    const flap = (index: number) => DRUM[index % DRUM.length] ?? ' ';
    /** The next flap waits behind the falling leaf and rides on its back. */
    const prime = (drum: Drum) => {
      drum.top.nodeValue = flap(drum.at + 1);
      drum.back.nodeValue = flap(drum.at + 1);
    };
    /** A flap has landed: it is the one on show now. */
    const land = (drum: Drum) => {
      drum.at = (drum.at + 1) % DRUM.length;
      drum.left -= 1;
      drum.bottom.nodeValue = flap(drum.at);
      drum.front.nodeValue = flap(drum.at);
      if (drum.left > 0) prime(drum);
      else drum.leaf.style.transform = '';
      // A flap passing by is quiet; the one the drum stops on is heard.
      clack(drum.left > 0 ? 0.4 : 1);
    };
    const light = (drum: Drum, hue: number) => {
      if (drum.lit === hue) return;
      drum.lit = hue;
      if (hue) drum.el.dataset.hue = String(hue);
      else delete drum.el.dataset.hue;
    };

    const frame = (now: number) => {
      let busy = false;
      for (const drum of drums) {
        if (drum.left <= 0) {
          light(drum, 0);
          continue;
        }
        busy = true;
        light(drum, now >= drum.blinkFrom && now < drum.blinkTo ? drum.hue : 0);
        if (now < drum.from) continue;
        let fallen = (now - drum.from) / drum.pace;
        while (fallen >= 1 && drum.left > 0) {
          land(drum);
          drum.from += drum.pace;
          fallen -= 1;
        }
        if (drum.left > 0) drum.leaf.style.transform = `rotateX(${(-180 * fallen).toFixed(1)}deg)`;
      }
      raf = busy ? requestAnimationFrame(frame) : 0;
    };
    /** Sends a drum on to the flap `flaps` ahead; a drum already turning just gets a new stop. */
    const turn = (drum: Drum, flaps: number, now: number) => {
      const idle = drum.left <= 0;
      drum.left = flaps;
      drum.hue = 0;
      if (!idle || flaps <= 0) return;
      drum.pace = FLIP * (1 + (Math.random() * 2 - 1) * FLIP_SPREAD);
      drum.from = now + Math.random() * START_SPREAD;
      prime(drum);
      raf ||= requestAnimationFrame(frame);
    };
    const show = (drum: Drum, index: number) => {
      drum.at = index;
      drum.left = 0;
      for (const node of [drum.top, drum.bottom, drum.front, drum.back])
        node.nodeValue = flap(index);
    };

    const schedule = (delay: number) => {
      window.clearTimeout(waiting);
      waiting = 0;
      if (visible) waiting = window.setTimeout(advance, delay);
    };
    const advance = () => {
      at = (at + 1) % queue.length;
      const target = layoutLine(queue[at] ?? '');
      setLine(queue[at] ?? '');
      const now = performance.now();
      let longest = 0;
      const turning: Drum[] = [];
      drums.forEach((drum, i) => {
        const goal = flapOf(target[i] ?? ' ');
        // Where the drum will be once the flap in the air has landed.
        const ahead = (goal - drum.at + DRUM.length) % DRUM.length;
        if (calm) return show(drum, goal);
        // A letter both lines share holds still; a blank cell that stays blank runs a whole
        // round now and then, so the whole board is seen to turn over.
        const round = ahead === 0 && goal === 0 && drum.left <= 0 && Math.random() < IDLE_TURN;
        turn(drum, round ? DRUM.length : ahead, now);
        if (drum.left <= 0) return;
        const time = drum.from - now + drum.left * drum.pace;
        if (time > BLINK_FROM + BLINK_SPREAD) turning.push(drum);
        longest = Math.max(longest, time);
      });
      // Color is a rare guest: some reassemblies have none, the rest have a few cells that blink
      // once at a moment of their own while they turn.
      if (Math.random() < COLOR_TURNS) {
        const count = 1 + Math.floor(Math.random() * BLINKS);
        for (let n = 0; n < count && turning.length; n++) {
          const [drum] = turning.splice(Math.floor(Math.random() * turning.length), 1);
          if (!drum) break;
          const length = BLINK_FROM + Math.random() * BLINK_SPREAD;
          const room = drum.left * drum.pace - length;
          drum.hue = anyHue();
          drum.blinkFrom = Math.max(now, drum.from) + Math.random() * room;
          drum.blinkTo = drum.blinkFrom + length;
        }
      }
      schedule(longest + HOLD);
    };

    api.current = {
      skip: advance,
      // Under the pointer a resting drum runs all the way round, back to its own letter.
      poke: cell => {
        const drum = drums[cell];
        if (calm || !drum || drum.left > 0) return;
        turn(drum, DRUM.length, performance.now());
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
      cancelAnimationFrame(raf);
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
      {/* The device: a black case with the flaps set into it. */}
      <div className='landing-board-case'>
        <div
          aria-hidden
          className='landing-board-grid cursor-pointer select-none'
          onClick={() => api.current?.skip()}
        >
          {Array.from({ length: CELLS - 1 }, (_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: the cells are the grid's fixed positions
              key={i}
              data-cell
              className='landing-board-cell'
              onPointerEnter={() => api.current?.poke(i)}
            >
              {HALVES.map(([half, name]) => (
                <span key={name} className='landing-board-half' data-half={half}>
                  <span data-flap={name}>{FIRST[i]}</span>
                </span>
              ))}
              <span data-leaf className='landing-board-leaf'>
                <span className='landing-board-half' data-half='top'>
                  <span data-flap='front'>{FIRST[i]}</span>
                </span>
                <span className='landing-board-half' data-half='bottom' data-back>
                  <span data-flap='back'>{FIRST[i]}</span>
                </span>
              </span>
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
    </div>
  );
}
