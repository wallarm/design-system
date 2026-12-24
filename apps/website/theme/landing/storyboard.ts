// Landing scenes move as a storyboard: a few whole frames, one after another, with no typing (the
// idea is orca.dev's feature cards). What a frame adds eases in (`landing-scene-in`), and before
// the loop restarts the scene fades out (`landing-scene` with `data-leaving`), so nothing snaps.
// These hooks keep the time; the two classes are in styles/global.css.
import { useEffect, useRef, useState } from 'react';

import { useReducedMotion } from './useReducedMotion';

/** One beat of a storyboard, and how long the last frame is held before the loop restarts. */
export const BEAT_MS = 900;
export const HOLD_MS = 2400;
/** How long before the restart the scene starts to fade. */
const LEAVE_MS = 280;

export interface Storyboard {
  /** The frame to show, out of `frames`. */
  frame: number;
  /** True for the last moment of the last frame, when the loop is about to restart. */
  leaving: boolean;
}

const FIRST: Storyboard = { frame: 0, leaving: false };

/**
 * While playing, the storyboard loops from frame 0. At rest (not playing, or reduced motion) it
 * is the last frame: the finished picture.
 */
export function useStoryboard(frames: number, playing: boolean): Storyboard {
  const last = frames - 1;
  const reduced = useReducedMotion();
  const animate = playing && !reduced;
  // The timers' frame; read only while animating, and back at frame 0 whenever they stop.
  const [state, setState] = useState<Storyboard>(FIRST);
  useEffect(() => {
    if (!animate) return;
    let current = 0;
    let timer = 0;
    let fade = 0;
    const next = () => {
      if (current === last) {
        fade = window.setTimeout(
          () => setState({ frame: last, leaving: true }),
          HOLD_MS - LEAVE_MS,
        );
      }
      timer = window.setTimeout(
        () => {
          current = current === last ? 0 : current + 1;
          setState({ frame: current, leaving: false });
          next();
        },
        current === last ? HOLD_MS : BEAT_MS,
      );
    };
    next();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fade);
      setState(FIRST);
    };
  }, [animate, last]);
  return animate ? state : { frame: last, leaving: false };
}

/** True while at least 40% of the element is on screen. */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.4,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, inView };
}

/**
 * A scene that does not compete for attention: it plays once when it scrolls into view, then
 * stands on its finished picture and plays again only while the pointer is on it. Put `ref` and
 * the two handlers on the element that frames the scene.
 */
export function useQuietScene<T extends Element>(frames: number) {
  const { ref, inView } = useInView<T>();
  const [hovered, setHovered] = useState(false);
  const [seen, setSeen] = useState(false);
  const { frame, leaving } = useStoryboard(frames, hovered || (inView && !seen));
  useEffect(() => {
    // The first pass ends on the last frame: from then on only a hover starts it again. It stops
    // before the fade would start, so the finished picture simply stays.
    if (!inView || seen || frame !== frames - 1) return;
    const timer = window.setTimeout(() => setSeen(true), HOLD_MS - LEAVE_MS - 200);
    return () => window.clearTimeout(timer);
  }, [inView, seen, frame, frames]);
  return {
    ref,
    frame,
    leaving,
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => setHovered(false),
  };
}
