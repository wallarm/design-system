import { type PointerEvent, useRef, useState } from 'react';

import {
  createVelocityTracker,
  projectDistance,
  rubberBand,
  solveSpring,
} from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses } from '../../../../recipes';

// A puck you throw along a track: it follows the pointer, stretches past the ends on a rubber band,
// and on release coasts to the stop nearest where the fling would end, on a spring.

const meta = {
  title: 'Behaviors/Examples/Utilities/Gestures',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const TRACK = 320;
const PUCK = 40;
const STOPS = [0, (TRACK - PUCK) / 2, TRACK - PUCK];
// A scroll view's `.normal` deceleration, and a spring that bounces a little.
const RATE = 0.998;

const surface = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'h-auto w-[360px] max-w-full flex-col items-stretch gap-12 p-16',
);
const track = 'relative h-40 w-[320px] rounded-8 bg-bg-light-primary';
const stop = 'absolute top-0 size-40 rounded-8 border border-dashed border-border-primary';
const puck = cn(
  focusRingClasses,
  'absolute top-0 left-0 size-40 cursor-grab touch-none rounded-8 bg-bg-fill-brand active:cursor-grabbing',
);
const readout = 'grid grid-cols-[auto_1fr] gap-x-16 gap-y-4 font-mono text-xs';
const term = 'text-text-secondary';
const value = 'text-text-primary';

const nearest = (x: number) =>
  STOPS.reduce((best, at) => (Math.abs(at - x) < Math.abs(best - x) ? at : best));

/** Drag the puck past an end: it stretches less the further you pull. Throw it: it lands on the stop nearest where the fling would coast to, and the readout shows the release speed and that projection. */
export const Basic: StoryFn<typeof meta> = () => {
  const puckRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ origin: 0, start: 0, x: 0, frame: 0 });
  const [tracker] = useState(createVelocityTracker);
  const [release, setRelease] = useState({ velocity: 0, projected: 0 });

  const paint = (x: number) => {
    drag.current.x = x;
    if (puckRef.current) puckRef.current.style.transform = `translateX(${x}px)`;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    cancelAnimationFrame(drag.current.frame);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current.origin = event.clientX;
    drag.current.start = drag.current.x;
    tracker.reset();
    tracker.add(event.timeStamp, drag.current.x);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const raw = drag.current.start + event.clientX - drag.current.origin;
    const end = TRACK - PUCK;
    const x =
      raw < 0 ? -rubberBand(-raw, PUCK) : raw > end ? end + rubberBand(raw - end, PUCK) : raw;
    paint(x);
    tracker.add(event.timeStamp, x);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const velocity = tracker.velocity(event.timeStamp);
    const projected = drag.current.x + projectDistance(velocity, RATE);
    const target = nearest(projected);
    setRelease({ velocity, projected });
    const spring = solveSpring(0.4, 0.8, drag.current.x - target, velocity);
    const started = performance.now();
    const step = (now: number) => {
      const t = now - started;
      const offset = spring.position(t);
      paint(target + offset);
      if (Math.abs(offset) > 0.5 || Math.abs(spring.velocity(t)) > 0.02) {
        drag.current.frame = requestAnimationFrame(step);
      } else paint(target);
    };
    drag.current.frame = requestAnimationFrame(step);
  };

  return (
    <div className={surface} data-testid='gesture-basic'>
      <div className={track}>
        {STOPS.map(at => (
          <div key={at} className={stop} style={{ left: at }} />
        ))}
        <div
          ref={puckRef}
          className={puck}
          role='presentation'
          data-testid='gesture-basic-puck'
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>
      <dl className={readout} data-testid='gesture-basic-readout'>
        <dt className={term}>Release</dt>
        <dd className={value}>{release.velocity.toFixed(2)} px/ms</dd>
        <dt className={term}>Would coast to</dt>
        <dd className={value}>{Math.round(release.projected)} px</dd>
      </dl>
    </div>
  );
};
