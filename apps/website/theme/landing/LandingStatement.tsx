// The statement of the landing page, after the hero of atlassian.design: other people's cursors
// carry each line into place, let go and stay beside it, and while the reader's pointer is over
// the block it becomes one of them, "You". People are set in Geist, the agent in Geist Pixel; each
// has a hue of the palette and the agent wears the brand accent. Copy is placeholder.
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { HEADLINE } from './LandingSections';

type Stage = 'rest' | 'armed' | 'in';
/** Which way the arrow points: up or down, left or right. The tag sits on the opposite side. */
type Point = 'tl' | 'tr' | 'bl' | 'br';

interface Guest {
  name: string;
  agent?: boolean;
  /** Text color class: the pointer and the tag are both filled with it. */
  hue: string;
  /** Which way its arrow points; up and left when not said. */
  point?: Point;
  /** Where the pointer's tip holds the line. */
  hold: string;
  /** How far the cursor steps back after letting go. */
  release: string;
  /** Where the line is carried in from. */
  from: string;
}

const ARTEM: Guest = {
  name: 'Artem',
  hue: 'text-blue-600',
  point: 'br',
  hold: 'top-4 left-[76px]',
  release: 'translate(-6px,-8px)',
  from: 'translate(-620px,-50px) rotate(-4deg)',
};
const ILYA: Guest = {
  name: 'Ilya',
  hue: 'text-violet-600',
  hold: 'top-1/2 left-full',
  release: 'translate(56px,-6px)',
  from: 'translate(720px,-90px) rotate(3deg)',
};
const SERGEI: Guest = {
  name: 'Sergei',
  hue: 'text-emerald-600',
  hold: 'top-1/2 left-full',
  release: 'translate(12px,6px)',
  from: 'translate(-520px,300px) rotate(4deg)',
};
const WALLY: Guest = {
  name: 'Wally',
  agent: true,
  hue: 'text-bg-fill-brand',
  point: 'tr',
  hold: 'top-full left-[150px]',
  release: 'translate(6px,18px)',
  from: 'translate(640px,280px) rotate(-3deg)',
};

const CARRY = 1.6; // seconds a line travels
const STEP = 0.5; // seconds between one cursor setting off and the next
const MOVE = 'cubic-bezier(0.4, 0, 0, 1)';
const POP = 'cubic-bezier(0.34, 1.56, 0.64, 1)';

/**
 * A cursor with its name, drawn as in the Agents launch film (`FX.cursor`, at 1.1 of its base
 * size): a small notched arrow in the guest's color with a white edge and a soft shadow, and a
 * rounded rectangle tag in the same color at its heel. The arrow's tip is the element's origin.
 */
const TURN: Record<Point, string> = {
  tl: '',
  tr: 'rotate-90',
  br: 'rotate-180',
  bl: '-rotate-90',
};

const HEEL: Record<Point, string> = {
  tl: 'top-[21px] left-[18px]',
  tr: 'top-[21px] right-[18px]',
  br: 'right-[18px] bottom-[21px]',
  bl: 'bottom-[21px] left-[18px]',
};

function Tag({ name, agent, hue, point = 'tl' }: Pick<Guest, 'name' | 'agent' | 'hue' | 'point'>) {
  return (
    <span className={`relative block size-0 ${hue}`}>
      <span className='absolute top-0 left-0 block [filter:drop-shadow(0_1.8px_1.8px_rgb(15_23_43/0.28))]'>
        <svg
          aria-hidden='true'
          className={`absolute top-[-3.3px] left-[-3.3px] block origin-[3.3px_3.3px] overflow-visible ${TURN[point]}`}
          width='33'
          height='33'
          viewBox='-3 -3 30 30'
        >
          <path
            d='M1.2 1.2L22.6 9.6Q24.2 10.3 22.6 11.1L13.6 14.2L10.4 23.4Q9.7 25 8.9 23.4Z'
            fill='currentColor'
            stroke='#fff'
            strokeWidth='2'
            strokeLinejoin='round'
          />
        </svg>
      </span>
      <span
        className={`absolute ${HEEL[point]} box-border flex h-[28px] items-center rounded-8 border-2 border-white bg-current px-[9px] shadow-[0_2px_5px_rgb(15_23_43/0.22)] ${
          agent ? 'font-pixel' : 'font-sans'
        }`}
      >
        <span className='text-base leading-none font-medium tracking-normal whitespace-nowrap text-white'>
          {name}
        </span>
      </span>
    </span>
  );
}

interface LineProps {
  guest: Guest;
  index: number;
  stage: Stage;
  className?: string;
  children: ReactNode;
}

/** One line of the statement with the cursor that brings it. */
function Line({ guest, index, stage, className = '', children }: LineProps) {
  const away = stage === 'armed';
  const delay = index * STEP;
  const moving = stage === 'in';
  return (
    <span
      className={`relative block w-fit motion-reduce:transition-none ${className}`}
      style={{
        opacity: away ? 0 : 1,
        transform: away ? guest.from : 'none',
        transition: moving
          ? `transform ${CARRY}s ${MOVE} ${delay}s, opacity 0.6s ease-out ${delay}s`
          : 'none',
      }}
    >
      {children}
      <span
        aria-hidden
        className={`pointer-events-none absolute z-10 size-0 select-none max-md:hidden ${guest.hold}`}
      >
        <span
          className='block motion-reduce:transition-none'
          style={{
            transform: away ? 'none' : guest.release,
            transition: moving ? `transform 0.6s ${POP} ${delay + CARRY}s` : 'none',
          }}
        >
          <span
            className='landing-cursor-sway block'
            style={{
              animationDelay: `${-index * 2.3}s`,
              animationDuration: `${5.3 + index * 1.1}s`,
            }}
          >
            <span
              className='landing-cursor-bob block'
              style={{
                animationDelay: `${-index * 1.3}s`,
                animationDuration: `${7.1 - index * 0.8}s`,
              }}
            >
              <Tag {...guest} />
            </span>
          </span>
        </span>
      </span>
    </span>
  );
}

export function LandingStatement() {
  const block = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>('rest');

  useEffect(() => {
    const el = block.current;
    const tag = you.current;
    if (!el || !tag) return;

    // The lines are in place in the served page. They are taken apart only when the block is
    // still below the fold and motion is welcome, and put together as it scrolls into view.
    let seen: IntersectionObserver | undefined;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm && el.getBoundingClientRect().top > window.innerHeight) {
      setStage('armed');
      seen = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            setStage('in');
            seen?.disconnect();
          }
        },
        { threshold: 0.45 },
      );
      seen.observe(el);
    }

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = el.getBoundingClientRect();
      el.style.cursor = 'none';
      tag.style.opacity = '1';
      tag.style.transform = `translate3d(${event.clientX - box.left}px,${event.clientY - box.top}px,0)`;
    };
    const leave = () => {
      el.style.cursor = '';
      tag.style.opacity = '0';
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      seen?.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.style.cursor = '';
    };
  }, []);

  return (
    <div
      ref={block}
      data-slot='landing-statement'
      data-anchor='What it is'
      className='relative col-span-12 flex flex-col gap-24 px-32 py-[152px] max-sm:px-8 max-sm:py-64'
    >
      <p className={HEADLINE}>
        <Line guest={ARTEM} index={0} stage={stage}>
          Prototype in minutes.
        </Line>
        <Line guest={ILYA} index={1} stage={stage}>
          Build with agents.
        </Line>
        <Line guest={SERGEI} index={2} stage={stage} className='text-text-brand'>
          Ship it secure.
        </Line>
      </p>
      <p className='m-0 text-2xl leading-[32px] text-text-primary max-md:text-lg max-md:leading-[28px]'>
        <Line guest={WALLY} index={3} stage={stage} className='max-w-[720px]'>
          One system for designers, product people, engineers and agents. The React components,
          tokens and AI tooling behind every Wallarm product, from the first sketch to production.
        </Line>
      </p>
      <div
        ref={you}
        aria-hidden
        className='pointer-events-none absolute top-0 left-0 z-20 opacity-0 transition-opacity duration-200 will-change-transform select-none'
      >
        <Tag name='You' hue='text-pink-600' />
      </div>
    </div>
  );
}

LandingStatement.displayName = 'LandingStatement';
