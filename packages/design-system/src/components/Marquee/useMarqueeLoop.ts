import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { getReducedMotionMediaQuery } from '../../utils/prefersReducedMotion';

const subscribe = (listener: () => void) => {
  const query = getReducedMotionMediaQuery();
  query?.addEventListener('change', listener);
  return () => query?.removeEventListener('change', listener);
};
const staticSnapshot = () =>
  getReducedMotionMediaQuery()?.matches === true || typeof Element.prototype.animate !== 'function';
const serverSnapshot = () => false;
export const useMarqueeStatic = () =>
  useSyncExternalStore(subscribe, staticSnapshot, serverSnapshot);

interface LoopOptions {
  viewportRef: RefObject<HTMLDivElement | null>;
  trackRef: RefObject<HTMLDivElement | null>;
  listRef: RefObject<HTMLUListElement | null>;
  speed: number;
  gap: 'sm' | 'md' | 'lg';
  reverse: boolean;
  stopped: boolean;
  isStatic: boolean;
}

/** One compositor animation, rebuilt only when its measured geometry or rate changes. */
export const useMarqueeLoop = ({
  viewportRef,
  trackRef,
  listRef,
  speed,
  gap,
  reverse,
  stopped,
  isStatic,
}: LoopOptions) => {
  const [copyCount, setCopyCount] = useState(2);
  const animationRef = useRef<Animation | null>(null);
  const geometryRef = useRef({ period: 0, duration: 0, progress: 0 });
  const stoppedRef = useRef(stopped);

  useEffect(() => {
    stoppedRef.current = stopped;
    const animation = animationRef.current;
    if (stopped) animation?.pause();
    else animation?.play();
  }, [stopped]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const list = listRef.current;
    if (isStatic || !viewport || !track || !list) return;
    let previousPeriod = 0;
    let previousWidth = -1;
    const measure = () => {
      const copy = list.nextElementSibling;
      if (!(copy instanceof HTMLElement)) return;
      const period = Math.abs(copy.offsetLeft - list.offsetLeft);
      if (period <= 0) return;
      const width = viewport.clientWidth;
      setCopyCount(Math.min(32, Math.max(2, Math.ceil(width / period) + 1)));
      if (previousPeriod === period && previousWidth === width) return;
      previousPeriod = period;
      previousWidth = width;
      const old = animationRef.current;
      const geometry = geometryRef.current;
      const time = old?.currentTime;
      const progress =
        typeof time === 'number' && geometry.duration > 0
          ? (time % geometry.duration) / geometry.duration
          : geometry.progress;
      old?.cancel();
      animationRef.current = null;
      if (!Number.isFinite(speed) || speed <= 0) return;
      const duration = (period / speed) * 1000;
      const animation = track.animate([{ translate: '0' }, { translate: `${-period}px` }], {
        duration,
        iterations: Infinity,
        easing: 'linear',
        direction: reverse ? 'reverse' : 'normal',
      });
      animation.currentTime = progress * duration;
      if (stoppedRef.current) animation.pause();
      geometryRef.current = { period, duration, progress };
      animationRef.current = animation;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(list);
    return () => {
      observer.disconnect();
      const animation = animationRef.current;
      const time = animation?.currentTime;
      const geometry = geometryRef.current;
      if (typeof time === 'number' && geometry.duration > 0) {
        geometry.progress = (time % geometry.duration) / geometry.duration;
      }
      animation?.cancel();
      animationRef.current = null;
    };
  }, [viewportRef, trackRef, listRef, speed, gap, reverse, isStatic]);

  const reveal = (target: HTMLElement) => {
    const animation = animationRef.current;
    const viewport = viewportRef.current;
    if (!animation || !viewport) return;
    animation.pause();
    // Hidden overflow can still scroll when the browser focuses a translated link.
    viewport.scrollLeft = 0;
    const box = target.getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    const delta =
      box.left < bounds.left
        ? box.left - bounds.left
        : box.right > bounds.right
          ? box.right - bounds.right
          : 0;
    const { period, duration } = geometryRef.current;
    const time = animation.currentTime;
    if (!delta || !period || typeof time !== 'number') return;
    const phase = ((time % duration) + duration) % duration;
    // Clamp to this copy: wrapping would move focus into an inert duplicate.
    animation.currentTime = Math.min(
      duration - 0.001,
      Math.max(0, phase + (((reverse ? -1 : 1) * delta) / period) * duration),
    );
  };
  return { copyCount: isStatic ? 1 : copyCount, reveal };
};
