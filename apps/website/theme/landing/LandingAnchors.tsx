import { useEffect, useRef, useState } from 'react';

// The rail of atlassian.design at two thirds of its size: 8px dots 14px apart on a white pill with 5px
// of padding, and an indicator that stretches and contracts between them.
const DOT = 8;
const PITCH = 22; // a dot plus the gap to the next
/** How far the next section travels up the window while the indicator moves to its dot. */
const TRAVEL = 0.85;
/** The share of that travel spent stretching; the rest is spent letting go of the old dot. */
const STRETCH = 0.45;

/**
 * The page as a column of dots, pinned to the bottom left: one dot per section (every element
 * marked `data-anchor`, in page order) and one orange indicator. Nothing here runs on time: the
 * indicator is a function of scroll. As the next section comes up, it first stretches down to
 * that section's dot, then lets go of the old one, so between two sections it reads as one soft
 * body crossing over, never as a jump. A click on a dot scrolls to its section.
 */
export function LandingAnchors() {
  const [names, setNames] = useState<string[]>([]);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const sections = useRef<HTMLElement[]>([]);

  useEffect(() => {
    const found = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
    sections.current = found;
    // oxlint-disable-next-line react/set-state-in-effect -- The sections are other components' committed DOM; they can only be read after mount.
    setNames(found.map(el => el.dataset.anchor ?? ''));
  }, []);

  useEffect(() => {
    const indicator = indicatorRef.current;
    if (!indicator || names.length < 2) return;
    let tops: number[] = [];
    let pageHeight = 0;
    let raf = 0;

    const measure = () => {
      tops = sections.current.map(el => el.getBoundingClientRect().top + window.scrollY);
      pageHeight = document.documentElement.scrollHeight;
    };
    const draw = () => {
      raf = 0;
      const height = window.innerHeight;
      const bottom = window.scrollY + height;
      // Each boundary adds its own progress, so short sections that share the window move the
      // indicator together instead of making it jump.
      let at = 0;
      for (let i = 1; i < tops.length; i++) {
        const top = tops[i] ?? 0;
        // The last sections cannot travel the full distance: the page ends first. They get the
        // distance that is there, so the indicator is on the last dot when the page is.
        const travel = Math.max(1, Math.min(TRAVEL * height, pageHeight - top));
        at += Math.min(1, Math.max(0, (bottom - top) / travel));
      }
      const from = Math.min(Math.floor(at), tops.length - 1);
      const t = at - from;
      const release = Math.max(0, (t - STRETCH) / (1 - STRETCH));
      const size = t < STRETCH ? DOT + PITCH * (t / STRETCH) : DOT + PITCH * (1 - release);
      indicator.style.transform = `translate3d(0,${((from + release) * PITCH).toFixed(2)}px,0)`;
      indicator.style.height = `${size.toFixed(2)}px`;
    };
    const schedule = () => {
      raf ||= requestAnimationFrame(draw);
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    remeasure();
    // The page grows as stories and cards load: every change of its height moves the sections.
    const observer = new ResizeObserver(remeasure);
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', remeasure);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', remeasure);
    };
  }, [names]);

  if (names.length < 2) return null;
  return (
    <nav
      aria-label='Sections of this page'
      data-slot='landing-anchors'
      className='fixed bottom-40 left-40 z-40 rounded-full bg-bg-surface-1/50 p-[5px] backdrop-blur-md max-md:hidden'
    >
      <div className='relative flex flex-col gap-[14px]'>
        {names.map((name, i) => (
          <button
            key={name}
            type='button'
            aria-label={name}
            title={name}
            className='relative block size-8 cursor-pointer rounded-full border-0 bg-border-primary-light p-0 before:absolute before:-inset-6 before:content-[""]'
            onClick={() => {
              const section = sections.current[i];
              if (!section) return;
              const top = section.getBoundingClientRect().top + window.scrollY;
              // Far enough that the indicator has fully arrived on this dot.
              window.scrollTo({
                top: i === 0 ? 0 : top - (1 - TRAVEL) * window.innerHeight,
                behavior: 'smooth',
              });
            }}
          />
        ))}
        <span
          ref={indicatorRef}
          aria-hidden='true'
          className='pointer-events-none absolute top-0 left-0 w-8 rounded-[4px] bg-bg-fill-brand will-change-transform'
          style={{ height: DOT }}
        />
      </div>
    </nav>
  );
}
