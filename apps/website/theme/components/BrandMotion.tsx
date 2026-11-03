import { type CSSProperties, useState } from 'react';

import { Button } from '@wallarm-org/design-system/Button';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { cn } from '@wallarm-org/design-system/utils/cn';

type Bezier = readonly [number, number, number, number];

// Values mirror what the components ship today: Tailwind's default transition curve, the
// animation library's default, `ease-out`, and the constants in AppShell and the agent characters.
const CURVES: { name: string; bezier: Bezier; use: string }[] = [
  { name: 'Standard', bezier: [0.4, 0, 0.2, 1], use: 'Hover, press, size and place changes' },
  { name: 'Ease', bezier: [0.25, 0.1, 0.25, 1], use: 'Overlays entering and leaving' },
  { name: 'Ease out', bezier: [0, 0, 0.2, 1], use: 'Things that arrive or fill' },
  { name: 'Emphasized', bezier: [0.05, 0.7, 0.1, 1], use: 'The app shell reveal' },
  { name: 'Settle', bezier: [0.22, 1, 0.36, 1], use: 'Agent characters, this site' },
];

const DURATIONS: { ms: number; use: string }[] = [
  { ms: 150, use: 'Hover, small overlays, any exit' },
  { ms: 200, use: 'A change inside the view' },
  { ms: 220, use: 'Content that changes height' },
  { ms: 300, use: 'A surface entering the page' },
  { ms: 500, use: 'A whole-screen change' },
];

type Surface = 'popover' | 'drawer' | 'bulk-bar';

const SURFACES: {
  value: Surface;
  label: string;
  enter: number;
  exit: number;
  /** Where the surface rests on the stage. */
  place: string;
  /** Where it comes from and goes back to. */
  hidden: string;
  note: string;
}[] = [
  {
    value: 'popover',
    label: 'Popover',
    enter: 150,
    exit: 150,
    place: 'left-1/2 top-[72px] w-[240px] -translate-x-1/2 origin-top',
    hidden: '-translate-y-8 scale-95 opacity-0',
    note: 'Fades, scales from 95 percent and moves 8px from its trigger. 150 ms in, 150 ms out.',
  },
  {
    value: 'drawer',
    label: 'Drawer',
    enter: 300,
    exit: 150,
    place: 'inset-y-8 right-8 w-[240px]',
    hidden: 'translate-x-1/4 opacity-0',
    note: 'Fades and slides a quarter of its width from its edge. 300 ms in, 150 ms out.',
  },
  {
    value: 'bulk-bar',
    label: 'Bulk bar',
    enter: 300,
    exit: 150,
    place: 'bottom-16 left-1/2 w-[320px] -translate-x-1/2',
    hidden: 'translate-y-full opacity-0',
    note: 'Fades and slides up from the bottom edge. 300 ms in, 150 ms out.',
  },
];

const SPEEDS = [
  { value: '1', label: 'Real time' },
  { value: '4', label: 'Slowed 4x' },
];

const css = (bezier: Bezier) => `cubic-bezier(${bezier.join(', ')})`;

/** The curve drawn in a 40px box: time runs left to right, progress bottom to top. */
function CurvePlot({ bezier: [x1, y1, x2, y2] }: { bezier: Bezier }) {
  const size = 40;
  const point = (x: number, y: number) => `${x * size},${size - y * size}`;

  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      aria-hidden='true'
      className='size-[44px] shrink-0 overflow-visible rounded-6 border border-border-primary-light bg-bg-surface-1 text-text-brand'
    >
      <path
        d={`M${point(0, 0)} C${point(x1, y1)} ${point(x2, y2)} ${point(1, 1)}`}
        fill='none'
        stroke='currentColor'
        strokeWidth='1.5'
        strokeLinecap='round'
      />
    </svg>
  );
}

/** A dot that crosses its track when `moved` flips. Only `transform` is animated. */
function Runner({ moved, style }: { moved: boolean; style: CSSProperties }) {
  return (
    <div className='relative h-[12px] min-w-0 flex-1 rounded-full bg-border-primary-light'>
      <div
        style={style}
        className={cn(
          'absolute inset-0 transition-transform motion-reduce:transition-none',
          moved ? 'translate-x-[calc(100%-12px)]' : 'translate-x-0',
        )}
      >
        <span className='block size-[12px] rounded-full bg-bg-fill-brand' />
      </div>
    </div>
  );
}

function Toolbar({
  moved,
  onPlay,
  speed,
  onSpeed,
}: {
  moved: boolean;
  onPlay: () => void;
  speed: string;
  onSpeed: (value: string) => void;
}) {
  return (
    <div className='flex flex-wrap items-center gap-12'>
      <Button variant='outline' color='neutral' size='medium' onClick={onPlay}>
        {moved ? 'Play back' : 'Play'}
      </Button>
      <SegmentedControl value={speed} onChange={onSpeed} aria-label='Playback speed'>
        {SPEEDS.map(({ value, label }) => (
          <SegmentedControlItem key={value} value={value}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}

const ROW = 'flex items-center gap-16';
const LABEL = 'flex w-[220px] shrink-0 flex-col max-sm:w-[132px]';
const STAGE = 'doc-canvas rounded-12 border border-border-primary-light';

function Curves() {
  const [moved, setMoved] = useState(false);
  const [speed, setSpeed] = useState('4');
  const duration = 300 * Number(speed);

  return (
    <>
      <Toolbar moved={moved} onPlay={() => setMoved(v => !v)} speed={speed} onSpeed={setSpeed} />
      <div className={cn(STAGE, 'flex flex-col gap-16 p-24')}>
        {CURVES.map(({ name, bezier, use }) => (
          <div key={name} className={ROW}>
            <CurvePlot bezier={bezier} />
            <div className={LABEL}>
              <span className='text-sm font-medium text-text-primary'>{name}</span>
              <span className='truncate font-mono text-xs text-text-secondary'>
                {bezier.join(', ')}
              </span>
              <span className='text-xs text-text-secondary'>{use}</span>
            </div>
            <Runner
              moved={moved}
              style={{ transitionDuration: `${duration}ms`, transitionTimingFunction: css(bezier) }}
            />
          </div>
        ))}
      </div>
      <p className='m-0 text-sm text-text-secondary'>
        Every dot travels for {duration} ms. Only the curve differs.
      </p>
    </>
  );
}

function Durations() {
  const [moved, setMoved] = useState(false);
  const [speed, setSpeed] = useState('1');

  return (
    <>
      <Toolbar moved={moved} onPlay={() => setMoved(v => !v)} speed={speed} onSpeed={setSpeed} />
      <div className={cn(STAGE, 'flex flex-col gap-16 p-24')}>
        {DURATIONS.map(({ ms, use }) => (
          <div key={ms} className={ROW}>
            <div className={LABEL}>
              <span className='font-mono text-sm font-medium text-text-primary'>{ms} ms</span>
              <span className='text-xs text-text-secondary'>{use}</span>
            </div>
            <Runner
              moved={moved}
              style={{
                transitionDuration: `${ms * Number(speed)}ms`,
                transitionTimingFunction: css([0.4, 0, 0.2, 1]),
              }}
            />
          </div>
        ))}
      </div>
      <p className='m-0 text-sm text-text-secondary'>
        Every dot uses the standard curve. Only the time differs.
      </p>
    </>
  );
}

function Enter() {
  const [surface, setSurface] = useState<Surface>('popover');
  const [open, setOpen] = useState(true);
  const [speed, setSpeed] = useState('1');
  const current = SURFACES.find(s => s.value === surface) ?? SURFACES[0];
  if (!current) return null;

  return (
    <>
      <div className='flex flex-wrap items-center gap-12'>
        <SegmentedControl
          value={surface}
          onChange={value => {
            setSurface(value as Surface);
            setOpen(true);
          }}
          aria-label='Surface'
        >
          {SURFACES.map(({ value, label }) => (
            <SegmentedControlItem key={value} value={value}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Button variant='outline' color='neutral' size='medium' onClick={() => setOpen(v => !v)}>
          {open ? 'Hide' : 'Show'}
        </Button>
        <SegmentedControl value={speed} onChange={setSpeed} aria-label='Playback speed'>
          {SPEEDS.map(({ value, label }) => (
            <SegmentedControlItem key={value} value={value}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <div className={cn(STAGE, 'relative h-[280px] overflow-hidden')}>
        {surface === 'popover' ? (
          <span className='absolute top-24 left-1/2 -translate-x-1/2 rounded-8 border border-border-primary bg-bg-surface-1 px-12 py-6 text-sm text-text-primary'>
            Trigger
          </span>
        ) : null}
        <div
          // Remount per surface, so switching shows the new surface at rest instead of
          // animating from the previous one's place.
          key={surface}
          aria-hidden={!open}
          style={{
            transitionDuration: `${(open ? current.enter : current.exit) * Number(speed)}ms`,
            transitionTimingFunction: css([0.25, 0.1, 0.25, 1]),
          }}
          className={cn(
            'absolute flex flex-col gap-8 rounded-12 border border-border-primary-light bg-bg-surface-1 p-16 shadow-lg',
            'transition-[translate,scale,opacity] motion-reduce:transition-none',
            current.place,
            open ? null : current.hidden,
          )}
        >
          <span className='h-[8px] w-2/3 rounded-full bg-border-primary' />
          <span className='h-[8px] w-full rounded-full bg-border-primary-light' />
          <span className='h-[8px] w-4/5 rounded-full bg-border-primary-light' />
        </div>
      </div>
      <p className='m-0 text-sm text-text-secondary'>{current.note}</p>
    </>
  );
}

const DEMOS = { curves: Curves, durations: Durations, enter: Enter } as const;

export interface BrandMotionProps {
  demo?: keyof typeof DEMOS;
}

/** Live motion specs: the curves, the durations, and how a surface enters and leaves. */
export function BrandMotion({ demo = 'curves' }: BrandMotionProps) {
  const Demo = DEMOS[demo];

  return (
    <div data-slot='brand-motion' className='rp-not-doc flex flex-col gap-12'>
      <Demo />
    </div>
  );
}

export default BrandMotion;
