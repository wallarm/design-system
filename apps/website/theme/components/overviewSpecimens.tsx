import type { ReactNode } from 'react';

import { ArrowRight } from '@wallarm-org/design-system/icons/ArrowRight';
import { Calendar } from '@wallarm-org/design-system/icons/Calendar';
import { ChevronDown } from '@wallarm-org/design-system/icons/ChevronDown';
import { ChevronLeft } from '@wallarm-org/design-system/icons/ChevronLeft';
import { ChevronRight } from '@wallarm-org/design-system/icons/ChevronRight';
import { Clock } from '@wallarm-org/design-system/icons/Clock';
import { Layers } from '@wallarm-org/design-system/icons/Layers';
import { Pin } from '@wallarm-org/design-system/icons/Pin';
import { Shapes } from '@wallarm-org/design-system/icons/Shapes';
import { Target } from '@wallarm-org/design-system/icons/Target';
import { cn } from '@wallarm-org/design-system/utils/cn';

/** A small swatch, bar or plate of a specimen: drawn from tokens, never from literal values. */
export const INK = 'border border-border-primary bg-bg-surface-1';
/** A line of text in a schematic: a thin stroke, never real words. */
export const LINE = 'h-2 rounded-full bg-border-strong-primary';
/**
 * The primary action of a schematic. A schematic is a wireframe: outlines only, no solid color.
 * The primary part is told apart by a darker outline and a faint tint, not by a fill.
 */
export const PRIMARY = 'border border-text-secondary bg-states-primary-pressed';
/** The line of text inside the primary part. */
export const LINE_PRIMARY = 'h-2 rounded-full bg-text-secondary';

/**
 * The picture of a card is a specimen of the thing the page is about, standing on a drafting
 * sheet (`.overview-sheet`): swatches for color, letters for type, bars for spacing. A page with
 * nothing to show has no picture, and its card is words only. Keyed by the page's route.
 */
/** A field of a schematic: the plate every input is drawn in. */
export const FIELD = cn('flex h-36 items-center gap-8 rounded-8 px-12 text-text-secondary', INK);
/** The mark between the segments of a date or a time. */
export const MARK = 'font-mono text-xs text-text-secondary';

/** A date as a field shows it: three segments of lines, month, day and year. */
function DateSegments() {
  return (
    <span className='flex items-center gap-4'>
      <span className={cn('w-12', LINE)} />
      <span className={MARK}>/</span>
      <span className={cn('w-12', LINE)} />
      <span className={MARK}>/</span>
      <span className={cn('w-24', LINE)} />
    </span>
  );
}

/** Four weeks of a month as dots, one day picked and one more in the picked range. */
const CALENDAR_DAYS = Array.from({ length: 28 }, (_, day) => day);

/**
 * Letters drawn the way the landing draws its door marks: a dashed outline with a light fill
 * inside. One drawing holds every sample, so they share a baseline.
 */
export function Glyphs({
  width,
  samples,
}: {
  width: number;
  samples: { x: number; size: number; face: string; text?: string }[];
}) {
  return (
    <svg
      width={width}
      height={100}
      viewBox={`0 0 ${width} 100`}
      className='overflow-visible text-text-secondary'
    >
      {samples.map(sample => (
        <text
          key={sample.x}
          x={sample.x}
          y={76}
          fontSize={sample.size}
          className={cn(
            '[fill:var(--color-states-primary-pressed)] [stroke:currentColor] [stroke-width:1px] [stroke-dasharray:4_3] [stroke-linejoin:round]',
            sample.face,
          )}
        >
          {sample.text ?? 'Ag'}
        </text>
      ))}
    </svg>
  );
}

export const SPECIMENS: Record<string, ReactNode> = {
  '/foundations/scrolling': (
    <span className={cn('flex h-96 w-176 flex-col justify-center gap-8 rounded-8 px-16', INK)}>
      <span className={cn('w-96 opacity-30', LINE)} />
      <span className={cn('w-120 opacity-60', LINE)} />
      <span className={cn('flex h-20 items-center rounded-4 px-8', PRIMARY)}>
        <span className={cn('w-80', LINE_PRIMARY)} />
      </span>
      <span className={cn('w-120 opacity-60', LINE)} />
      <span className={cn('w-96 opacity-30', LINE)} />
    </span>
  ),
  // Color is the subject, so each swatch keeps one small dot of it; the swatch itself is an outline.
  '/foundations/color': (
    <span className='flex items-center gap-8'>
      {[
        'bg-[var(--color-w-orange-600)]',
        'bg-[var(--color-blue-600)]',
        'bg-[var(--color-emerald-600)]',
        'bg-[var(--color-violet-600)]',
        'bg-text-primary',
      ].map(color => (
        <span key={color} className={cn('flex size-32 items-center justify-center rounded-8', INK)}>
          <span className={cn('size-10 rounded-full', color)} />
        </span>
      ))}
    </span>
  ),
  // One large glyph: the letter is the subject.
  '/foundations/running-text': (
    <span className='flex w-176 flex-col gap-8'>
      <span className={cn('w-112 rounded-4 p-4', PRIMARY)}>
        <span className={cn('block w-full', LINE_PRIMARY)} />
      </span>
      <span className={cn('w-full', LINE)} />
      <span className={cn('w-144', LINE)} />
      {[96, 112, 80].map(width => (
        <span key={width} className='flex items-center gap-8'>
          <span className='size-2 rounded-full bg-border-strong-primary' />
          <span className={cn(LINE, width === 96 ? 'w-96' : width === 112 ? 'w-112' : 'w-80')} />
        </span>
      ))}
    </span>
  ),
  '/foundations/typography': (
    <Glyphs width={124} samples={[{ x: 0, size: 96, face: 'font-sans-display font-medium' }]} />
  ),
  // A redline: two blocks and the measured gap between them. The number is the point.
  '/foundations/spacing': (
    <span className='flex items-stretch'>
      <span className={cn('flex h-48 w-56 items-center rounded-8 px-12', INK)}>
        <span className={cn(LINE, 'w-full')} />
      </span>
      <span className='flex w-32 flex-col items-center justify-center gap-4'>
        <span className={MARK}>16</span>
        <span className='flex h-8 w-full items-center border-x border-text-secondary'>
          <span className='h-1 w-full bg-text-secondary' />
        </span>
      </span>
      <span className={cn('flex h-48 w-56 items-center rounded-8 px-12', INK)}>
        <span className={cn(LINE, 'w-full')} />
      </span>
    </span>
  ),
  // Corners grow left to right; height is a second outline set off behind, never a shadow.
  '/foundations/radius-elevation': (
    <span className='flex items-center gap-20'>
      {[
        { corner: 'rounded-2', lift: '' },
        { corner: 'rounded-8', lift: 'translate-3' },
        { corner: 'rounded-[16px]', lift: 'translate-6' },
      ].map(shape => (
        <span key={shape.corner} className='relative size-40'>
          {shape.lift && (
            <span
              className={cn(
                'absolute inset-0 border border-border-primary',
                shape.corner,
                shape.lift,
              )}
            />
          )}
          <span className={cn('absolute inset-0', shape.corner, INK)} />
        </span>
      ))}
    </span>
  ),
  // Three plates one over another; the top one is the layer in question.
  '/foundations/layering': (
    <span className='relative h-64 w-[104px]'>
      <span className={cn('absolute top-0 left-0 h-40 w-64 rounded-8', INK)} />
      <span className={cn('absolute top-12 left-20 h-40 w-64 rounded-8', INK)} />
      <span
        className={cn(
          'absolute top-24 left-40 flex h-40 w-64 items-center rounded-8 bg-bg-surface-1',
        )}
      >
        <span className={cn('flex size-full items-center rounded-8 px-12', PRIMARY)}>
          <span className={cn(LINE_PRIMARY, 'w-24')} />
        </span>
      </span>
    </span>
  ),
  // A control and the ring around it.
  '/foundations/focus': (
    <span className='flex items-center gap-16'>
      <span className={cn('flex h-28 items-center rounded-8 px-12', INK)}>
        <span className={cn(LINE, 'w-32')} />
      </span>
      <span className='rounded-[11px] border border-text-secondary p-2'>
        <span className={cn('flex h-28 items-center rounded-8 px-12', PRIMARY)}>
          <span className={cn(LINE_PRIMARY, 'w-32')} />
        </span>
      </span>
    </span>
  ),
  // Successive positions of a moving surface, ending on the emphasized outline.
  '/foundations/motion': (
    <span className='flex items-center gap-12'>
      <span className={cn('size-24 rounded-6 border-dashed', INK)} />
      <span className={cn('size-28 rounded-6', INK)} />
      <span className={cn('size-32 rounded-8', PRIMARY)} />
    </span>
  ),
  // A block of code: a column of line numbers, indented lines, one line marked.
  '/foundations/code': (
    <span className={cn('flex w-[168px] flex-col gap-8 rounded-8 px-12 py-12', INK)}>
      {[
        { cls: 'w-72' },
        { cls: 'ml-12 w-96', marked: true },
        { cls: 'ml-12 w-56' },
        { cls: 'w-24' },
      ].map((line, index) => (
        <span key={index} className='flex items-center gap-8'>
          <span className='size-2 rounded-full bg-border-strong-primary' />
          <span className={cn(line.cls, line.marked ? LINE_PRIMARY : LINE)} />
        </span>
      ))}
    </span>
  ),
  '/foundations/icons': (
    <span className='flex items-center gap-8 text-text-secondary'>
      {[Shapes, Target, Layers].map((Icon, index) => (
        <span
          key={index}
          className={cn(
            'flex size-36 items-center justify-center rounded-8',
            index === 1 ? PRIMARY : INK,
          )}
        >
          <Icon size='sm' />
        </span>
      ))}
    </span>
  ),
  '/components/button': (
    <div className='flex items-center gap-12'>
      <span className={cn('flex h-36 w-[104px] items-center justify-center rounded-8', PRIMARY)}>
        <span className={cn('w-48', LINE_PRIMARY)} />
      </span>
      <span className={cn('flex h-36 w-[88px] items-center justify-center rounded-8', INK)}>
        <span className={cn('w-40', LINE)} />
      </span>
    </div>
  ),
  '/components/dropdown-menu': (
    <div className='flex flex-col items-start gap-4'>
      <span className={cn('flex h-28 items-center gap-8 rounded-8 px-12', INK)}>
        <span className={cn('w-40', LINE)} />
        <ChevronDown size='xs' className='text-text-secondary' />
      </span>
      <span className={cn('flex w-[144px] flex-col gap-4 rounded-8 p-4', INK)}>
        <span className='flex h-20 items-center rounded-4 bg-states-primary-hover px-8'>
          <span className={cn('w-64', LINE)} />
        </span>
        <span className='flex h-20 items-center px-8'>
          <span className={cn('w-48', LINE)} />
        </span>
        <span className='flex h-20 items-center px-8'>
          <span className={cn('w-[72px]', LINE)} />
        </span>
      </span>
    </div>
  ),
  '/components/split-button': (
    <div className='flex items-center'>
      <span className={cn('flex h-36 w-[104px] items-center justify-center rounded-l-8', PRIMARY)}>
        <span className={cn('w-48', LINE_PRIMARY)} />
      </span>
      <span
        className={cn(
          '-ml-1 flex size-36 items-center justify-center rounded-r-8 text-text-secondary',
          PRIMARY,
        )}
      >
        <ChevronDown size='sm' />
      </span>
    </div>
  ),
  '/components/toggle-button': (
    <div className='flex items-center gap-12'>
      <span
        className={cn(
          'flex size-36 items-center justify-center rounded-8 text-text-secondary',
          INK,
        )}
      >
        <Pin size='sm' />
      </span>
      <span className='flex size-36 items-center justify-center rounded-8 border border-text-secondary bg-states-primary-pressed text-text-primary'>
        <Pin size='sm' />
      </span>
    </div>
  ),
  '/components/calendar': (
    <div className={cn('flex flex-col gap-8 rounded-8 p-12', INK)}>
      <div className='flex items-center justify-between text-text-secondary'>
        <ChevronLeft size='xs' />
        <span className={cn('w-40', LINE)} />
        <ChevronRight size='xs' />
      </div>
      <div className='grid grid-cols-7 gap-4'>
        {CALENDAR_DAYS.map(day => (
          <span
            key={day}
            className={cn(
              'size-12 rounded-full',
              day === 16 ? PRIMARY : 'border border-border-primary',
            )}
          />
        ))}
      </div>
    </div>
  ),
  '/components/date-input': (
    <span className={FIELD}>
      <DateSegments />
      <Calendar size='sm' className='ml-16' />
    </span>
  ),
  '/components/date-range-input': (
    <span className={FIELD}>
      <DateSegments />
      <ArrowRight size='xs' />
      <DateSegments />
      <Calendar size='sm' className='ml-8' />
    </span>
  ),
  '/components/time-input': (
    <span className={FIELD}>
      <span className='flex items-center gap-4'>
        <span className={cn('w-12', LINE)} />
        <span className={MARK}>:</span>
        <span className={cn('w-12', LINE)} />
      </span>
      <span className={cn('flex h-20 items-center rounded-4 px-6', PRIMARY)}>
        <span className={cn('w-12', LINE_PRIMARY)} />
      </span>
      <Clock size='sm' className='ml-8' />
    </span>
  ),
  '/foundations/tokens': (
    <span
      className={cn(
        'flex h-32 items-center gap-8 rounded-full px-12 font-mono text-xs text-text-primary',
        INK,
      )}
    >
      <span className='size-12 rounded-full bg-bg-fill-brand' />
      color-bg-fill-brand
    </span>
  ),
};
