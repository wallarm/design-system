// The Wallarm wordmark that builds itself: the last shot of the agents launch film, without its
// sound. The word comes left to right out of nothing in a stop-motion flicker. Each letter tries
// on a few stand-ins, held one to four frames each at 30 a second: an agent's face, the letter as
// a drafting outline, the letter in that agent's color, the letter in Geist Mono. Then it locks
// into the real wordmark. The film plays this once; here it loops for as long as the card is on
// screen: the word holds, leaves letter by letter, and builds again.
//
// The letters, the faces and the frame-by-frame schedule are the film's own (its seeded random
// run, written out below), so the two never drift apart by accident. The faces are the design
// system's live characters, not pictures of them.
import { useEffect, useRef } from 'react';

import { AgentAvatar } from '@wallarm-org/design-system/AgentAvatar';

import {
  type AgentCharacterId,
  type AgentShapeId,
  CAST,
  COLORS,
} from '../../../../packages/design-system/src/lib/agent-characters/data.gen';

type Stand = 'outline' | 'mono' | 'color' | 'final' | AgentCharacterId;

// The wordmark from the design system's Logo, in its own units, cut into its seven letters.
const WORD_W = 73.89;
const WORD_H = 20;
const BASELINE = 17.7;
const X_HEIGHT = 11.6; // of the lowercase letters
const MONO_SIZE = X_HEIGHT / 0.53; // Geist Mono's x-height is 0.53 em: its letters match ours
const LETTERS = 'wallarm';
const SHAPES: { d: string; x0: number; x1: number; tall: boolean }[] = [
  {
    d: 'M7.39274 6.09793H9.499L12.137 14.012L14.2433 6.09793H16.8813L13.1902 17.7032H11.0839L8.44587 9.78909L5.80784 17.7032H3.70158L0 6.09793H2.63803L4.74428 14.012L7.38232 6.09793H7.39274Z',
    x0: 0,
    x1: 16.88,
    tall: false,
  },
  {
    d: 'M18.4662 6.69227C19.4359 6.34818 20.4995 6.12922 21.8967 6.12922C25.2646 6.12922 26.9121 7.80796 26.9121 10.8526V17.7136H24.2741V16.3164C23.492 17.2444 22.3555 17.9534 20.6246 17.9534C18.4662 17.9534 16.5685 16.723 16.5685 14.4291V14.3874C16.5685 11.9266 18.5392 10.7171 21.1877 10.7171C22.5745 10.7171 23.3878 10.9152 24.2741 11.1967V10.9152C24.2741 9.34073 23.3461 8.47529 21.5318 8.47529C20.3535 8.47529 19.4151 8.72554 18.4662 9.10091V6.71313V6.69227ZM21.2502 15.9827C22.9811 15.9827 24.2741 15.013 24.2741 13.5845V12.8651C23.6067 12.6044 22.6787 12.4063 21.6569 12.4063C20.0198 12.4063 19.0397 13.0736 19.0397 14.2414V14.2831C19.0397 15.3675 20.0094 15.9723 21.2398 15.9723L21.2502 15.9827Z',
    x0: 16.57,
    x1: 26.91,
    tall: false,
  },
  { d: 'M28.497 17.7032V1.875H31.135V17.7032H28.497Z', x0: 28.5, x1: 31.14, tall: true },
  { d: 'M32.7199 17.7032V1.875H35.358L35.4101 17.7032H32.7199Z', x0: 32.72, x1: 35.41, tall: true },
  {
    d: 'M38.5278 6.69227C39.487 6.34818 40.561 6.12922 41.9582 6.12922C45.3262 6.12922 46.9632 7.80796 46.9632 10.8526V17.7136H44.3252V16.3164C43.5431 17.2444 42.4066 17.9534 40.6757 17.9534C38.5173 17.9534 36.6196 16.723 36.6196 14.4291V14.3874C36.6196 11.9266 38.5903 10.7171 41.2388 10.7171C42.6256 10.7171 43.4389 10.9152 44.3252 11.1967V10.9152C44.3252 9.34073 43.3972 8.47529 41.5829 8.47529C40.4046 8.47529 39.4662 8.72554 38.5173 9.10091V6.71313L38.5278 6.69227ZM41.3118 15.9827C43.0427 15.9827 44.3356 15.013 44.3356 13.5845V12.8651C43.6683 12.6044 42.7403 12.4063 41.7184 12.4063C40.0814 12.4063 39.1012 13.0736 39.1012 14.2414V14.2831C39.1012 15.3675 40.071 15.9723 41.3013 15.9723L41.3118 15.9827Z',
    x0: 36.62,
    x1: 46.96,
    tall: false,
  },
  {
    d: 'M48.5481 17.7032V6.09793H51.1861V8.6734C51.8952 6.96338 53.1881 5.79555 55.1901 5.88939V8.65255H55.0441C52.7502 8.65255 51.1861 10.1436 51.1861 13.1674V17.7136H48.5481V17.7032Z',
    x0: 48.55,
    x1: 55.19,
    tall: false,
  },
  {
    d: 'M73.8857 10.227V17.7136H71.2477V11.1759C71.2477 9.36159 70.4344 8.23547 68.9642 8.23547C67.494 8.23547 66.5034 9.34073 66.5034 11.1759V17.7136H63.8654V11.0091C63.8654 9.23646 63.0521 8.23547 61.6027 8.23547C60.1534 8.23547 59.1107 9.40329 59.1107 11.1759V17.7136H56.4726V6.09793H59.1107V7.82882C59.851 6.8174 60.8832 5.85811 62.635 5.85811C64.272 5.85811 65.419 6.66099 66.0238 7.87052C66.9518 6.66099 68.1613 5.85811 69.8922 5.85811C72.3738 5.85811 73.8857 7.43259 73.8857 10.227Z',
    x0: 56.47,
    x1: 73.89,
    tall: false,
  },
];

// One face per letter, and a second one borrowed from three letters along.
const FACES: AgentCharacterId[] = ['bard', 'replay', 'radar', 'tune', 'sift', 'patch', 'seek'];
const second = (i: number) => FACES[(i + 3) % FACES.length];

// What each letter shows from which frame of the film's shot, until it locks ('final').
const STEPS: [number, Stand][][] = [
  [
    [35, 'outline'],
    [38, 'tune'],
    [40, 'bard'],
    [42, 'mono'],
    [44, 'color'],
    [48, 'mono'],
    [51, 'tune'],
    [52, 'bard'],
    [53, 'outline'],
    [55, 'color'],
    [56, 'mono'],
    [58, 'color'],
    [59, 'final'],
  ],
  [
    [39, 'replay'],
    [42, 'outline'],
    [43, 'mono'],
    [47, 'outline'],
    [48, 'mono'],
    [50, 'color'],
    [52, 'sift'],
    [53, 'replay'],
    [56, 'outline'],
    [57, 'replay'],
    [61, 'color'],
    [63, 'outline'],
    [64, 'final'],
  ],
  [
    [43, 'outline'],
    [45, 'color'],
    [47, 'patch'],
    [49, 'color'],
    [51, 'radar'],
    [54, 'color'],
    [57, 'outline'],
    [59, 'color'],
    [63, 'radar'],
    [64, 'mono'],
    [65, 'final'],
  ],
  [
    [46, 'tune'],
    [50, 'seek'],
    [52, 'color'],
    [56, 'mono'],
    [58, 'outline'],
    [60, 'tune'],
    [64, 'outline'],
    [66, 'tune'],
    [67, 'mono'],
    [69, 'final'],
  ],
  [
    [51, 'outline'],
    [54, 'bard'],
    [58, 'color'],
    [60, 'mono'],
    [62, 'sift'],
    [64, 'mono'],
    [68, 'bard'],
    [69, 'sift'],
    [71, 'bard'],
    [73, 'final'],
  ],
  [
    [55, 'outline'],
    [58, 'patch'],
    [59, 'mono'],
    [61, 'replay'],
    [62, 'mono'],
    [63, 'patch'],
    [65, 'outline'],
    [66, 'replay'],
    [70, 'mono'],
    [71, 'color'],
    [75, 'mono'],
    [78, 'final'],
  ],
  [
    [59, 'seek'],
    [62, 'outline'],
    [65, 'seek'],
    [66, 'radar'],
    [68, 'mono'],
    [72, 'radar'],
    [76, 'seek'],
    [77, 'color'],
    [79, 'mono'],
    [81, 'final'],
  ],
];
const FPS = 30;
const FIRST = 34; // the film's frame this card starts on: one frame before the first letter
const HOLD_FROM = 82 - FIRST; // every letter has locked
const LEAVE_FROM = HOLD_FROM + 3.5 * FPS; // the word holds, then leaves
const LEAVE_STEP = 2; // frames between two letters leaving, and how long each shows its outline
const CYCLE = LEAVE_FROM + LEAVE_STEP * (LETTERS.length + 1) + 0.6 * FPS; // then a beat of nothing

function standAt(letter: number, frame: number): Stand | 'none' {
  if (frame < LEAVE_FROM) {
    let stand: Stand | 'none' = 'none';
    for (const [from, next] of STEPS[letter] ?? []) {
      if (frame + FIRST < from) break;
      stand = next;
    }
    return stand;
  }
  const leaving = frame - LEAVE_FROM - letter * LEAVE_STEP;
  if (leaving < 0) return 'final';
  return leaving < LEAVE_STEP ? 'outline' : 'none';
}

// Where a character's body is on its 120-unit grid: left, right and top (it stands on 108).
const BODY: Partial<Record<AgentShapeId, [number, number, number]>> = {
  cloud: [11.69, 108.51, 41.59],
  pebble: [12, 108, 40],
  gumdrop: [14, 106, 16],
  safe: [14, 106, 30],
  cushion: [14, 106, 27.5],
  egg: [22, 98, 20],
};

/**
 * A face in a letter's place: its body centred on the letter, standing on the baseline, as tall
 * as the lowercase letters and never much wider than the letter it stands in for. Returned as
 * the avatar's box in percent of the wordmark's.
 */
function faceBox(id: AgentCharacterId, letter: number) {
  const shape = SHAPES[letter];
  const preset = CAST.find(agent => agent.id === id);
  const body = preset && BODY[preset.shape];
  if (!shape || !body) return null;
  const [left, right, top] = body;
  const room = shape.x1 - shape.x0 + (shape.tall ? 0.22 : 0.2) * X_HEIGHT;
  // Wordmark units per unit of the character's grid.
  const k = Math.min(X_HEIGHT / (108 - top), room / (right - left));
  const floorX = (shape.x0 + shape.x1) / 2 - ((left + right) / 2 - 60) * k;
  // The avatar's box is 136 x 128 grid units, with the floor point 68 across and 122 down.
  return {
    left: `${(((floorX - 68 * k) / WORD_W) * 100).toFixed(3)}%`,
    top: `${(((BASELINE - 122 * k) / WORD_H) * 100).toFixed(3)}%`,
    '--agent-w': `${(((136 * k) / WORD_W) * 100).toFixed(3)}%`,
    '--agent-h': `${(((128 * k) / WORD_H) * 100).toFixed(3)}%`,
  };
}

const colorOf = (id: AgentCharacterId) => {
  const preset = CAST.find(agent => agent.id === id);
  return COLORS.find(color => color.id === preset?.color)?.hex;
};

// Two faces a letter, each already in its place.
const HEADS = SHAPES.flatMap((_, letter) =>
  [FACES[letter], second(letter)].flatMap(id => {
    const box = id && faceBox(id, letter);
    return box ? [{ letter, id, box }] : [];
  }),
);

const HIDDEN = { opacity: 0 };

export function LogoFlicker() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stands = SHAPES.map((_, i) => [
      ...root.querySelectorAll<HTMLElement | SVGElement>(`[data-letter='${i}']`),
    ]);
    const shown: (Stand | 'none')[] = SHAPES.map(() => 'final');
    // Opacity, not visibility: the board hides a sheet that is off screen with visibility, and a
    // child that sets its own would show through. A stand-in is touched only when it changes.
    const show = (letter: number, stand: Stand | 'none') => {
      if (shown[letter] === stand) return;
      shown[letter] = stand;
      for (const node of stands[letter] ?? []) {
        node.style.opacity = node.dataset.stand === stand ? '1' : '0';
      }
    };
    let raf = 0;
    let startedAt = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const at = Math.floor((((now - startedAt) / 1000) * FPS) % CYCLE);
      for (let i = 0; i < SHAPES.length; i++) show(i, standAt(i, at));
    };
    // Plays only while the card is on screen, from the top each time it comes back.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry?.isIntersecting) {
        startedAt = performance.now();
        raf = requestAnimationFrame(frame);
      } else {
        for (let i = 0; i < SHAPES.length; i++) show(i, 'final');
      }
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className='flex w-[440px] items-center px-40 py-68'>
      <div ref={rootRef} className='relative aspect-[73.89/20] w-full text-text-primary'>
        <svg
          viewBox={`0 0 ${WORD_W} ${WORD_H}`}
          role='img'
          aria-label='Wallarm'
          className='absolute inset-0 size-full overflow-visible'
        >
          {SHAPES.map((shape, i) => {
            const at = { 'data-letter': i, d: shape.d, fillRule: 'evenodd' } as const;
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: the letters never reorder
              <g key={i}>
                <path {...at} data-stand='final' fill='currentColor' />
                <path
                  {...at}
                  data-stand='outline'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth={0.32}
                  strokeLinejoin='round'
                  style={HIDDEN}
                />
                <path
                  {...at}
                  data-stand='color'
                  fill={colorOf(FACES[i] ?? 'bard')}
                  style={HIDDEN}
                />
                <text
                  data-letter={i}
                  data-stand='mono'
                  x={(shape.x0 + shape.x1) / 2}
                  y={BASELINE}
                  textAnchor='middle'
                  fontSize={MONO_SIZE}
                  fontWeight={450}
                  fill='currentColor'
                  className='font-mono'
                  style={HIDDEN}
                >
                  {LETTERS[i]}
                </text>
              </g>
            );
          })}
        </svg>
        {HEADS.map(({ letter, id, box }) => (
          <AgentAvatar
            key={`${letter}-${id}`}
            agent={id}
            seed={`wordmark-${letter}-${id}`}
            size={128}
            shadow
            data-letter={letter}
            data-stand={id}
            className='absolute'
            style={{ ...box, ...HIDDEN }}
          />
        ))}
      </div>
    </div>
  );
}
