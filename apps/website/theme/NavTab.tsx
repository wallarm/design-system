import { useRef } from 'react';

import { Link } from '@rspress/core/theme-original';

/** How fast the run goes: 1 is the base timing below, higher is quicker. */
const SPEED = 1.6;
/** Milliseconds before the first letter lands, and between one letter and the next. */
const LEAD = 170;
const STAGGER = 55;
/** How often a letter still running changes its digit. */
const TICK = 48;

export interface NavTabProps {
  href: string;
  text: string;
  /** The section the reader is in: marked with crop marks (`.site-tab-word` in global.css). */
  current?: boolean;
}

/**
 * A tab of the site header. Under the pointer its letters run through zeros and ones in Geist
 * Mono and settle left to right into the word. The word keeps its width the whole time: letters
 * still running share what the landed ones have left, so the tabs beside it never move.
 */
export function NavTab({ href, text, current = false }: NavTabProps) {
  const label = useRef<HTMLSpanElement>(null);
  const overlay = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);

  const decode = () => {
    const word = label.current;
    const fx = overlay.current;
    const holder = word?.parentElement;
    if (!word || !fx || !holder) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen) return;
    cancelAnimationFrame(frame.current);

    const style = getComputedStyle(word);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const letters = Array.from(text);
    const measured = letters.map(letter => pen.measureText(letter).width);
    const total = word.getBoundingClientRect().width;
    const scale = total / measured.reduce((sum, width) => sum + width, 0);
    const widths = measured.map(width => width * scale);

    // A hidden letter in the text face first, so the line keeps the word's baseline while every
    // visible cell is still in mono.
    const strut = document.createElement('span');
    strut.dataset.strut = '';
    strut.textContent = 'x';
    const cells = letters.map(() => {
      const cell = document.createElement('span');
      cell.dataset.bit = '';
      return cell;
    });
    fx.replaceChildren(strut, ...cells);
    holder.dataset.decoding = '';

    const parts = letters.map((letter, index) => ({
      letter,
      width: widths[index] ?? 0,
      at: LEAD + index * STAGGER,
      landed: false,
    }));
    const start = performance.now();
    let lastTick = -1;
    const step = (now: number) => {
      const elapsed = (now - start) * SPEED;
      const tick = Math.floor(elapsed / TICK);
      let left = total;
      let running = 0;
      for (const part of parts) {
        if (elapsed >= part.at) left -= part.width;
        else running += 1;
      }
      cells.forEach((cell, index) => {
        const part = parts[index];
        if (!part) return;
        if (elapsed >= part.at) {
          if (part.landed) return;
          part.landed = true;
          delete cell.dataset.bit;
          cell.textContent = part.letter;
          cell.style.width = `${part.width}px`;
        } else {
          cell.style.width = `${left / running}px`;
          if (tick !== lastTick) cell.textContent = Math.random() < 0.5 ? '0' : '1';
        }
      });
      lastTick = tick;
      if (running > 0) {
        frame.current = requestAnimationFrame(step);
      } else {
        delete holder.dataset.decoding;
        fx.replaceChildren();
      }
    };
    frame.current = requestAnimationFrame(step);
  };

  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className='font-medium text-text-primary'
    >
      <span className='site-tab-word' onPointerEnter={decode}>
        <span ref={label} className='site-tab-label'>
          {text}
        </span>
        <span ref={overlay} aria-hidden className='site-tab-fx' />
      </span>
    </Link>
  );
}

NavTab.displayName = 'NavTab';
