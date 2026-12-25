import type { ReactNode } from 'react';

import { ArrowUp } from '@wallarm-org/design-system/icons/ArrowUp';
import { Bell } from '@wallarm-org/design-system/icons/Bell';
import { Check } from '@wallarm-org/design-system/icons/Check';
import { ChevronDown } from '@wallarm-org/design-system/icons/ChevronDown';
import { ChevronLeft } from '@wallarm-org/design-system/icons/ChevronLeft';
import { ChevronRight } from '@wallarm-org/design-system/icons/ChevronRight';
import { CircleCheck } from '@wallarm-org/design-system/icons/CircleCheck';
import { Copy } from '@wallarm-org/design-system/icons/Copy';
import { ExternalLink } from '@wallarm-org/design-system/icons/ExternalLink';
import { Eye } from '@wallarm-org/design-system/icons/Eye';
import { File } from '@wallarm-org/design-system/icons/File';
import { Folder } from '@wallarm-org/design-system/icons/Folder';
import { Globe } from '@wallarm-org/design-system/icons/Globe';
import { GripVertical } from '@wallarm-org/design-system/icons/GripVertical';
import { Info } from '@wallarm-org/design-system/icons/Info';
import { Lock } from '@wallarm-org/design-system/icons/Lock';
import { Minus } from '@wallarm-org/design-system/icons/Minus';
import { Pencil } from '@wallarm-org/design-system/icons/Pencil';
import { Play } from '@wallarm-org/design-system/icons/Play';
import { Plus } from '@wallarm-org/design-system/icons/Plus';
import { Search } from '@wallarm-org/design-system/icons/Search';
import { ThumbsDown } from '@wallarm-org/design-system/icons/ThumbsDown';
import { ThumbsUp } from '@wallarm-org/design-system/icons/ThumbsUp';
import { Trash2 } from '@wallarm-org/design-system/icons/Trash2';
import { User } from '@wallarm-org/design-system/icons/User';
import { X } from '@wallarm-org/design-system/icons/X';
import { cn } from '@wallarm-org/design-system/utils/cn';

import { FIELD, Glyphs, INK, LINE, LINE_PRIMARY, MARK, PRIMARY } from './overviewSpecimens';

/*
 * The schematics of the Components overview: one wireframe a component, drawn with the same few
 * parts so the whole page reads as one set. Outlines and thin lines only, no solid color and no
 * real words. Every part is a token, so the drawings follow the theme.
 */

/** A quieter line: secondary text, a placeholder, a hint. */
const LINE_FAINT = 'h-2 rounded-full bg-border-primary';
/** The faint tint of a picked, pressed or covered part. */
const TINT = 'bg-states-primary-pressed';
/** A window, page or screen a component lives in. */
const FRAME = cn('relative h-[120px] w-[208px] overflow-hidden rounded-8', INK);
/** A small button inside a schematic. */
const BTN = cn('flex h-20 shrink-0 items-center justify-center rounded-4 px-8', INK);
const BTN_PRIMARY = cn('flex h-20 shrink-0 items-center justify-center rounded-4 px-8', PRIMARY);
/** A square button holding one icon. */
const ICON_BTN = cn(
  'flex size-28 shrink-0 items-center justify-center rounded-8 text-text-secondary',
  INK,
);
/** A filled dot: a bullet, a knob, a hidden character. */
const DOT = 'size-6 shrink-0 rounded-full bg-text-secondary';
/** A row and a column of parts. */
const ROW = 'flex items-center gap-8';
const COL = 'flex flex-col gap-8';
/** A dashed outline: a drop area, a target, the edge of a layout. */
const DASHED = 'border border-dashed border-text-secondary';

/** A line of text of a given width. */
function Ln({ w, tone }: { w: string; tone?: 'primary' | 'faint' }) {
  return (
    <span
      className={cn(
        'shrink-0',
        tone === 'primary' ? LINE_PRIMARY : tone === 'faint' ? LINE_FAINT : LINE,
        w,
      )}
    />
  );
}

/** A face of an agent character: two eyes on a shape. */
function Face({ className }: { className?: string }) {
  return (
    <span className={cn('flex shrink-0 items-center justify-center gap-6', INK, className)}>
      <span className='h-8 w-4 rounded-full bg-text-secondary' />
      <span className='h-8 w-4 rounded-full bg-text-secondary' />
    </span>
  );
}

/** The app frame both shells are drawn in: a rail, a header and the content area. */
function Shell({ children }: { children: ReactNode }) {
  return (
    <span className={cn(FRAME, 'flex')}>
      <span className='flex w-28 shrink-0 flex-col items-center gap-8 border-r border-border-primary py-8'>
        <span className={cn('size-12 rounded-4', PRIMARY)} />
        <span className='size-8 rounded-2 border border-border-strong-primary' />
        <span className='size-8 rounded-2 border border-border-strong-primary' />
        <span className='size-8 rounded-2 border border-border-strong-primary' />
      </span>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='flex h-24 shrink-0 items-center justify-between border-b border-border-primary px-8'>
          <Ln w='w-40' />
          <span className='size-12 rounded-full border border-border-strong-primary' />
        </span>
        <span className='flex min-h-0 flex-1 flex-col gap-8 p-8'>{children}</span>
      </span>
    </span>
  );
}

const INPUTS: Record<string, ReactNode> = {
  '/components/checkbox': (
    <span className={COL}>
      {[
        { box: PRIMARY, line: 'w-64', checked: true },
        { box: INK, line: 'w-48', checked: false },
        { box: PRIMARY, line: 'w-[72px]', checked: true },
      ].map(row => (
        <span key={row.line} className={ROW}>
          <span
            className={cn(
              'flex size-16 items-center justify-center rounded-4 text-text-secondary',
              row.box,
            )}
          >
            {row.checked && <Check size='xs' />}
          </span>
          <Ln w={row.line} />
        </span>
      ))}
    </span>
  ),
  '/components/field': (
    <span className={COL}>
      <Ln w='w-48' tone='primary' />
      <span className={cn(FIELD, 'w-[176px]')}>
        <Ln w='w-64' tone='faint' />
      </span>
      <Ln w='w-[112px]' tone='faint' />
    </span>
  ),
  '/components/file-upload': (
    <span
      className={cn(
        'flex h-[88px] w-[176px] flex-col items-center justify-center gap-8 rounded-8 bg-bg-surface-1 text-text-secondary',
        DASHED,
      )}
    >
      <ArrowUp size='sm' />
      <Ln w='w-[88px]' />
      <Ln w='w-48' tone='faint' />
    </span>
  ),
  '/components/filter-cascade': (
    <span className='flex items-start'>
      <span className={cn('flex w-[96px] flex-col gap-4 rounded-8 p-4', INK)}>
        <span className='flex h-20 items-center px-8'>
          <Ln w='w-40' />
        </span>
        <span
          className={cn(
            'flex h-20 items-center justify-between rounded-4 px-8 text-text-secondary',
            TINT,
          )}
        >
          <Ln w='w-48' />
          <ChevronRight size='xs' />
        </span>
        <span className='flex h-20 items-center px-8'>
          <Ln w='w-32' />
        </span>
      </span>
      <span className={cn('mt-24 -ml-4 flex w-[96px] flex-col gap-4 rounded-8 p-4', INK)}>
        <span className='flex h-20 items-center gap-8 px-8'>
          <span className={cn('size-12 rounded-2', PRIMARY)} />
          <Ln w='w-40' />
        </span>
        <span className='flex h-20 items-center gap-8 px-8'>
          <span className={cn('size-12 rounded-2', INK)} />
          <Ln w='w-32' />
        </span>
      </span>
    </span>
  ),
  '/components/filter-dropdown': (
    <span className={ROW}>
      <span
        className={cn(
          'flex h-28 items-center gap-8 rounded-8 bg-bg-surface-1 px-12 text-text-secondary',
          DASHED,
        )}
      >
        <Plus size='xs' />
        <Ln w='w-40' />
      </span>
      <span className={cn('flex h-28 items-center gap-8 rounded-8 px-12', INK)}>
        <Ln w='w-32' />
        <span className='h-12 w-1 bg-border-primary' />
        <span className={cn('flex h-16 items-center rounded-4 px-4', PRIMARY)}>
          <Ln w='w-16' tone='primary' />
        </span>
      </span>
    </span>
  ),
  '/components/filter-input': (
    <span className={cn(FIELD, 'w-[216px] gap-4 px-8')}>
      <Search size='sm' />
      {['w-16', 'w-24'].map(value => (
        <span key={value} className={cn('flex h-20 items-center gap-4 rounded-4 px-4', PRIMARY)}>
          <Ln w='w-12' tone='primary' />
          <span className={MARK}>=</span>
          <Ln w={value} tone='primary' />
        </span>
      ))}
      <span className='h-16 w-1 bg-text-secondary' />
    </span>
  ),
  '/components/image-cropper': (
    <span
      className={cn('relative flex h-[96px] w-[144px] items-center justify-center rounded-8', INK)}
    >
      <span className={cn('absolute inset-0 rounded-8', TINT)} />
      <span className={cn('relative size-64 rounded-full bg-bg-surface-1', DASHED)} />
    </span>
  ),
  '/components/inline-edit': (
    <span className={ROW}>
      <span className={cn(FIELD, 'h-28 w-[120px]')}>
        <Ln w='w-64' />
        <span className='h-16 w-1 bg-text-secondary' />
      </span>
      <span className={ICON_BTN}>
        <Check size='xs' />
      </span>
      <span className={ICON_BTN}>
        <X size='xs' />
      </span>
    </span>
  ),
  '/components/input': (
    <span className={cn(FIELD, 'w-[176px]')}>
      <Ln w='w-64' />
      <span className='h-16 w-1 bg-text-secondary' />
    </span>
  ),
  '/components/input-group': (
    <span className='flex items-center'>
      <span
        className={cn('flex h-36 w-40 items-center justify-center rounded-l-8 border', PRIMARY)}
      >
        <Ln w='w-16' tone='primary' />
      </span>
      <span className={cn('-ml-1 flex h-36 w-[112px] items-center px-12', INK)}>
        <Ln w='w-48' />
      </span>
      <span
        className={cn(
          '-ml-1 flex h-36 w-36 items-center justify-center rounded-r-8 text-text-secondary',
          INK,
        )}
      >
        <Copy size='sm' />
      </span>
    </span>
  ),
  '/components/input-otp': (
    <span className={ROW}>
      {['a', 'b', 'c'].map(cell => (
        <span key={cell} className={cn('flex size-28 items-center justify-center rounded-8', INK)}>
          <span className={DOT} />
        </span>
      ))}
      <span className={MARK}>-</span>
      <span className={cn('flex size-28 items-center justify-center rounded-8', PRIMARY)}>
        <span className='h-12 w-1 bg-text-secondary' />
      </span>
      {['e', 'f'].map(cell => (
        <span key={cell} className={cn('size-28 rounded-8', INK)} />
      ))}
    </span>
  ),
  '/components/number-input': (
    <span className={cn(FIELD, 'w-[144px] justify-between pr-4')}>
      <Ln w='w-24' />
      <span className='flex items-center gap-4'>
        <span className={cn(ICON_BTN, 'size-24 rounded-4')}>
          <Minus size='xs' />
        </span>
        <span className={cn(ICON_BTN, 'size-24 rounded-4')}>
          <Plus size='xs' />
        </span>
      </span>
    </span>
  ),
  '/components/password-input': (
    <span className={cn(FIELD, 'w-[176px] justify-between')}>
      <span className='flex items-center gap-4'>
        {['a', 'b', 'c', 'd', 'e', 'f'].map(char => (
          <span key={char} className={DOT} />
        ))}
      </span>
      <Eye size='sm' />
    </span>
  ),
  '/components/radio': (
    <span className={COL}>
      {[
        { line: 'w-48', picked: false },
        { line: 'w-64', picked: true },
        { line: 'w-40', picked: false },
      ].map(row => (
        <span key={row.line} className={ROW}>
          <span
            className={cn(
              'flex size-16 items-center justify-center rounded-full',
              row.picked ? PRIMARY : INK,
            )}
          >
            {row.picked && <span className={DOT} />}
          </span>
          <Ln w={row.line} />
        </span>
      ))}
    </span>
  ),
  '/components/search-input': (
    <span className={cn(FIELD, 'w-[176px]')}>
      <Search size='sm' />
      <Ln w='w-64' tone='faint' />
    </span>
  ),
  '/components/toggle-group': (
    <span className={cn(ROW, 'gap-0')}>
      <span className={cn(BTN, 'w-48 rounded-e-none')}>
        <Ln w='w-24' />
      </span>
      <span className={cn(BTN, PRIMARY, 'relative -ms-px w-48 rounded-none')}>
        <Ln w='w-24' tone='primary' />
      </span>
      <span className={cn(BTN, '-ms-px w-48 rounded-s-none')}>
        <Ln w='w-24' />
      </span>
    </span>
  ),
  '/components/segmented-control': (
    <span className={cn('flex items-center gap-2 rounded-8 p-2', INK)}>
      <span className='flex h-28 w-48 items-center justify-center'>
        <Ln w='w-24' />
      </span>
      <span className={cn('flex h-28 w-48 items-center justify-center rounded-6', PRIMARY)}>
        <Ln w='w-24' tone='primary' />
      </span>
      <span className='flex h-28 w-48 items-center justify-center'>
        <Ln w='w-24' />
      </span>
    </span>
  ),
  '/components/select': (
    <span className='flex flex-col gap-4'>
      <span className={cn(FIELD, 'h-28 w-[160px] justify-between')}>
        <Ln w='w-64' />
        <ChevronDown size='xs' />
      </span>
      <span className={cn('flex w-[160px] flex-col gap-4 rounded-8 p-4', INK)}>
        <span
          className={cn(
            'flex h-20 items-center justify-between rounded-4 px-8 text-text-secondary',
            TINT,
          )}
        >
          <Ln w='w-64' />
          <Check size='xs' />
        </span>
        <span className='flex h-20 items-center px-8'>
          <Ln w='w-48' />
        </span>
        <span className='flex h-20 items-center px-8'>
          <Ln w='w-[72px]' />
        </span>
      </span>
    </span>
  ),
  '/components/slider': (
    <span className='relative flex h-20 w-[176px] items-center'>
      <span className='h-2 w-full rounded-full bg-border-primary' />
      <span className='absolute left-0 h-2 w-[104px] rounded-full bg-text-secondary' />
      <span className={cn('absolute left-[96px] size-16 rounded-full', PRIMARY)} />
    </span>
  ),
  '/components/switch': (
    <span className={ROW}>
      <span className={cn('flex h-20 w-36 items-center rounded-full px-2', INK)}>
        <span className='size-12 rounded-full border border-border-strong-primary' />
      </span>
      <span className={cn('flex h-20 w-36 items-center justify-end rounded-full px-2', PRIMARY)}>
        <span className='size-12 rounded-full bg-text-secondary' />
      </span>
    </span>
  ),
  '/components/textarea': (
    <span className={cn('flex h-[88px] w-[176px] flex-col gap-8 rounded-8 p-12', INK)}>
      <Ln w='w-full' />
      <Ln w='w-[120px]' />
      <Ln w='w-[88px]' />
      <span className='mt-auto h-8 w-8 self-end border-r border-b border-text-secondary' />
    </span>
  ),
};

const DATA_DISPLAY: Record<string, ReactNode> = {
  '/components/marquee': (
    <span className={cn(FRAME, 'flex items-center')}>
      <span className='flex w-max -translate-x-20 items-center gap-8'>
        <span className={cn(DASHED, 'flex h-40 w-48 items-center justify-center rounded-8')}>
          <Ln w='w-24' tone='faint' />
        </span>
        <span className={cn(INK, 'flex h-40 w-48 items-center justify-center rounded-8')}>
          <Ln w='w-24' />
        </span>
        <span className={cn(PRIMARY, 'flex h-40 w-48 items-center justify-center rounded-8')}>
          <Ln w='w-24' tone='primary' />
        </span>
        <span className={cn(INK, 'flex h-40 w-48 items-center justify-center rounded-8')}>
          <Ln w='w-24' />
        </span>
        <span className={cn(DASHED, 'flex h-40 w-48 items-center justify-center rounded-8')}>
          <Ln w='w-24' tone='faint' />
        </span>
      </span>
      <span className={cn(ICON_BTN, 'absolute right-8 bottom-8')}>
        <Play size='xs' />
      </span>
    </span>
  ),
  '/components/spoiler': (
    <span className='flex w-[176px] flex-col gap-8'>
      <span className={cn('flex flex-col gap-8 rounded-8 p-12', INK)}>
        <Ln w='w-full' />
        <Ln w='w-full' />
        <Ln w='w-full' tone='faint' />
        <Ln w='w-64' tone='faint' />
      </span>
      <span className={cn(BTN_PRIMARY, 'gap-8 self-start')}>
        <Ln w='w-40' tone='primary' />
        <ChevronDown size='xs' className='text-text-secondary' />
      </span>
    </span>
  ),
  '/components/accordion': (
    <span className={cn('flex w-[176px] flex-col rounded-8', INK)}>
      <span className='flex flex-col gap-8 border-b border-border-primary p-8 text-text-secondary'>
        <span className='flex items-center justify-between'>
          <Ln w='w-64' tone='primary' />
          <ChevronDown size='xs' />
        </span>
        <Ln w='w-full' tone='faint' />
        <Ln w='w-[96px]' tone='faint' />
      </span>
      {['w-48', 'w-[72px]'].map(line => (
        <span
          key={line}
          className='flex items-center justify-between border-b border-border-primary p-8 text-text-secondary last:border-b-0'
        >
          <Ln w={line} />
          <ChevronRight size='xs' />
        </span>
      ))}
    </span>
  ),
  '/components/attribute': (
    <span className='grid grid-cols-[auto_auto] items-center gap-x-24 gap-y-12'>
      <Ln w='w-32' tone='faint' />
      <Ln w='w-64' />
      <Ln w='w-40' tone='faint' />
      <Ln w='w-40' />
      <Ln w='w-24' tone='faint' />
      <Ln w='w-[88px]' />
    </span>
  ),
  '/components/avatar': (
    <span className='flex items-center'>
      {['a', 'b', 'c'].map(person => (
        <span
          key={person}
          className={cn(
            '-ml-8 flex size-36 items-center justify-center rounded-full text-text-secondary first:ml-0',
            INK,
          )}
        >
          <User size='sm' />
        </span>
      ))}
      <span className={cn('-ml-8 flex size-36 items-center justify-center rounded-full', PRIMARY)}>
        <Ln w='w-12' tone='primary' />
      </span>
    </span>
  ),
  '/components/card': (
    <span className={cn('flex w-[160px] flex-col gap-8 rounded-8 p-12', INK)}>
      <Ln w='w-64' tone='primary' />
      <Ln w='w-full' tone='faint' />
      <Ln w='w-[96px]' tone='faint' />
      <span className='mt-8 flex gap-8'>
        <span className={BTN_PRIMARY}>
          <Ln w='w-24' tone='primary' />
        </span>
        <span className={BTN}>
          <Ln w='w-16' />
        </span>
      </span>
    </span>
  ),
  '/components/code-editor': (
    <span className={cn('flex h-[96px] w-[192px] overflow-hidden rounded-8', INK)}>
      <span className={cn('flex w-24 flex-col items-center gap-8 py-12', TINT)}>
        {['a', 'b', 'c', 'd'].map(line => (
          <span key={line} className='h-2 w-8 rounded-full bg-border-strong-primary' />
        ))}
      </span>
      <span className='flex flex-col gap-8 p-12'>
        <Ln w='w-64' tone='primary' />
        <span className='flex items-center gap-4 pl-12'>
          <Ln w='w-40' />
          <span className='h-12 w-1 bg-text-secondary' />
        </span>
        <span className='pl-12'>
          <Ln w='w-[88px]' />
        </span>
        <Ln w='w-16' tone='primary' />
      </span>
    </span>
  ),
  '/components/code-snippet': (
    <span className={cn('flex w-[192px] flex-col rounded-8', INK)}>
      <span className='flex h-28 items-center justify-between border-b border-border-primary px-12 text-text-secondary'>
        <Ln w='w-40' tone='primary' />
        <Copy size='xs' />
      </span>
      <span className='flex flex-col gap-8 p-12'>
        <Ln w='w-[104px]' />
        <span className='pl-12'>
          <Ln w='w-64' />
        </span>
        <Ln w='w-24' />
      </span>
    </span>
  ),
  '/components/copyable': (
    <span className={ROW}>
      <span className='flex h-20 items-center border-b border-dashed border-text-secondary'>
        <Ln w='w-[96px]' />
      </span>
      <span className={ICON_BTN}>
        <Copy size='xs' />
      </span>
    </span>
  ),
  '/components/country': (
    <span className={COL}>
      {['w-64', 'w-40'].map(line => (
        <span key={line} className={ROW}>
          <span className={cn('flex h-16 w-24 flex-col overflow-hidden rounded-2', INK)}>
            <span className={cn('flex-1', TINT)} />
            <span className='flex-1' />
            <span className={cn('flex-1', TINT)} />
          </span>
          <Ln w={line} />
        </span>
      ))}
    </span>
  ),
  '/components/format-date-time': (
    <span className={COL}>
      <span className='flex items-center gap-4'>
        <Ln w='w-24' />
        <Ln w='w-12' />
        <span className={MARK}>,</span>
        <Ln w='w-32' />
        <span className={MARK}>·</span>
        <Ln w='w-12' />
        <span className={MARK}>:</span>
        <Ln w='w-12' />
      </span>
      <span className='flex items-center gap-4'>
        <Ln w='w-12' tone='faint' />
        <Ln w='w-48' tone='faint' />
      </span>
    </span>
  ),
  // A duration: amounts with their units, the largest unit emphasized ("2h 15m 40s").
  '/components/format-duration': (
    <span className='flex items-center gap-8'>
      <span className={cn('flex h-24 items-center gap-4 rounded-4 px-6', PRIMARY)}>
        <Ln w='w-12' tone='primary' />
        <span className={MARK}>h</span>
      </span>
      <span className='flex items-center gap-4'>
        <Ln w='w-12' />
        <span className={MARK}>m</span>
      </span>
      <span className='flex items-center gap-4'>
        <Ln w='w-12' tone='faint' />
        <span className={MARK}>s</span>
      </span>
    </span>
  ),
  // The outline of a page: a rail with nested entries, the current one marked on the rail.
  '/components/table-of-contents': (
    <span className='relative flex flex-col gap-12 pl-16'>
      <span className='absolute top-0 bottom-0 left-0 w-1 bg-border-strong-primary' />
      <span className='absolute top-[20px] left-0 h-12 w-2 rounded-full bg-text-primary' />
      <Ln w='w-48' />
      <Ln w='w-64' tone='primary' />
      <span className='pl-12'>
        <Ln w='w-48' tone='faint' />
      </span>
      <span className='pl-12'>
        <Ln w='w-32' tone='faint' />
      </span>
      <Ln w='w-[56px]' />
    </span>
  ),
  '/components/format-number': (
    <span className={COL}>
      <span className='flex items-center gap-4'>
        <Ln w='w-12' />
        <span className={MARK}>,</span>
        <Ln w='w-24' />
        <span className={MARK}>.</span>
        <Ln w='w-12' />
      </span>
      <span className='flex items-center gap-4'>
        <Ln w='w-12' />
        <span className={MARK}>.</span>
        <Ln w='w-8' />
        <span className={cn('flex h-16 items-center rounded-4 px-4', PRIMARY)}>
          <Ln w='w-8' tone='primary' />
        </span>
      </span>
    </span>
  ),
  '/components/http-method': (
    <span className={COL}>
      {[
        { method: 'w-16', path: 'w-64', box: PRIMARY },
        { method: 'w-24', path: 'w-48', box: INK },
        { method: 'w-32', path: 'w-[72px]', box: INK },
      ].map(row => (
        <span key={row.method} className={ROW}>
          <span className={cn('flex h-20 w-48 items-center justify-center rounded-4', row.box)}>
            <Ln w={row.method} tone='primary' />
          </span>
          <span className={MARK}>/</span>
          <Ln w={row.path} />
        </span>
      ))}
    </span>
  ),
  '/components/ip': (
    <span className={cn(ROW, 'text-text-secondary')}>
      <Globe size='sm' />
      <span className='flex items-center gap-4'>
        <Ln w='w-16' />
        <span className={MARK}>.</span>
        <Ln w='w-12' />
        <span className={MARK}>.</span>
        <Ln w='w-16' />
        <span className={MARK}>.</span>
        <Ln w='w-8' />
      </span>
    </span>
  ),
  '/components/list': (
    <span className='flex w-[160px] flex-col'>
      {['w-64', 'w-[88px]', 'w-48'].map(line => (
        <span
          key={line}
          className='flex items-center gap-8 border-b border-border-primary py-12 last:border-b-0'
        >
          <span className={DOT} />
          <Ln w={line} />
        </span>
      ))}
    </span>
  ),
  '/components/overflow-list': (
    <span className={ROW}>
      {['w-24', 'w-32', 'w-16'].map(line => (
        <span key={line} className={cn(BTN, 'rounded-full')}>
          <Ln w={line} />
        </span>
      ))}
      <span className={cn(BTN_PRIMARY, 'rounded-full')}>
        <Plus size='xs' className='text-text-secondary' />
        <Ln w='w-8' tone='primary' />
      </span>
    </span>
  ),
  '/components/parameter-path': (
    <span className={cn('flex items-center gap-4 text-text-secondary')}>
      <span className={BTN}>
        <Ln w='w-24' />
      </span>
      <ChevronRight size='xs' />
      <span className={BTN}>
        <Ln w='w-32' />
      </span>
      <ChevronRight size='xs' />
      <span className={BTN_PRIMARY}>
        <Ln w='w-24' tone='primary' />
      </span>
    </span>
  ),
  '/components/password-complexity': (
    <span className={COL}>
      <span className='flex gap-4'>
        {['a', 'b', 'c'].map(step => (
          <span key={step} className='h-4 w-36 rounded-full bg-text-secondary' />
        ))}
        <span className='h-4 w-36 rounded-full bg-border-primary' />
      </span>
      {['w-[88px]', 'w-64'].map(line => (
        <span key={line} className={cn(ROW, 'text-text-secondary')}>
          <Check size='xs' />
          <Ln w={line} />
        </span>
      ))}
      <span className={ROW}>
        <span className='size-12' />
        <Ln w='w-[72px]' tone='faint' />
      </span>
    </span>
  ),
  '/components/response-code': (
    <span className={ROW}>
      {[
        { box: INK, tone: undefined },
        { box: PRIMARY, tone: 'primary' as const },
        { box: INK, tone: undefined },
      ].map((code, index) => (
        <span key={index} className={cn(BTN, 'gap-4', code.box)}>
          <span className={DOT} />
          <Ln w='w-16' tone={code.tone} />
        </span>
      ))}
    </span>
  ),
  '/components/toolbar': (
    <span className='relative pt-32'>
      <span className={cn(INK, 'absolute top-0 left-32 flex h-20 items-center rounded-4 px-8')}>
        <Ln w='w-24' />
      </span>
      <span className={cn(INK, 'flex items-center gap-4 rounded-8 p-4')}>
        <span className={ICON_BTN}>
          <Pencil size='sm' />
        </span>
        <span className={cn(ICON_BTN, PRIMARY)}>
          <Copy size='sm' />
        </span>
        <span className='h-20 w-1 bg-border-primary' />
        <span className={ICON_BTN}>
          <Plus size='sm' />
        </span>
        <span className={ICON_BTN}>
          <Trash2 size='sm' />
        </span>
        <span className={ICON_BTN}>
          <ChevronDown size='sm' />
        </span>
      </span>
    </span>
  ),
  '/components/action-bar': (
    <span className={cn(FRAME, 'flex flex-col gap-12 p-12')}>
      <span className={ROW}>
        <span className={cn(INK, 'flex size-12 items-center justify-center')}>
          <Check size='xs' />
        </span>
        <Ln w='w-80' />
      </span>
      <span className={ROW}>
        <span className={cn(INK, 'flex size-12 items-center justify-center')}>
          <Check size='xs' />
        </span>
        <Ln w='w-64' />
      </span>
      <span
        className={cn(
          INK,
          'absolute right-8 bottom-8 left-8 flex items-center gap-8 rounded-8 p-8',
        )}
      >
        <Ln w='w-24' />
        <Ln w='w-16' tone='faint' />
        <span className={BTN_PRIMARY}>
          <Ln w='w-24' />
        </span>
        <span className={BTN}>
          <Ln w='w-16' />
        </span>
      </span>
    </span>
  ),
  '/components/selection': (
    <span className={cn('flex h-36 items-center gap-12 rounded-8 px-12', INK)}>
      <span
        className={cn(
          'flex size-16 items-center justify-center rounded-4 text-text-secondary',
          PRIMARY,
        )}
      >
        <Minus size='xs' />
      </span>
      <Ln w='w-48' />
      <span className='h-16 w-1 bg-border-primary' />
      <span className={BTN}>
        <Ln w='w-24' />
      </span>
      <span className={BTN}>
        <Ln w='w-16' />
      </span>
    </span>
  ),
  '/components/table': (
    <span className={cn('flex w-[208px] flex-col overflow-hidden rounded-8', INK)}>
      {[
        ['w-32', 'w-24', 'w-16'],
        ['w-48', 'w-32', 'w-24'],
        ['w-40', 'w-16', 'w-32'],
        ['w-64', 'w-24', 'w-16'],
      ].map((row, index) => (
        <span
          key={row.join()}
          className={cn(
            'grid h-24 grid-cols-[1.4fr_1fr_1fr] items-center gap-8 border-b border-border-primary px-12 last:border-b-0',
            index === 0 && TINT,
          )}
        >
          {row.map((cell, column) => (
            <Ln key={column} w={cell} tone={index === 0 ? 'primary' : undefined} />
          ))}
        </span>
      ))}
    </span>
  ),
  '/components/timeline': (
    <span className='relative flex flex-col gap-16'>
      <span className='absolute top-4 bottom-4 left-[5px] w-1 bg-border-strong-primary' />
      {[
        { line: 'w-64', dot: PRIMARY },
        { line: 'w-[88px]', dot: INK },
        { line: 'w-48', dot: INK },
      ].map(event => (
        <span key={event.line} className='relative flex items-center gap-12'>
          <span className={cn('size-12 rounded-full', event.dot)} />
          <Ln w={event.line} />
        </span>
      ))}
    </span>
  ),
};

/*
 * The Charts family. A plot is drawn with outlines and tinted shapes like everything else; a
 * curve is a clipped strip, so the drawings stay token-colored and free of inline SVG.
 */
const PLOT = 'relative h-[72px] w-[176px] border-b border-l border-border-strong-primary';
const CURVE = 'absolute inset-0 bg-border-strong-primary';
const CURVE_PRIMARY = 'absolute inset-0 bg-text-secondary';
/** A legend entry: a dot and its label. */
function Key({ w, primary }: { w: string; primary?: boolean }) {
  return (
    <span className='flex items-center gap-4'>
      <span
        className={cn(
          'size-6 shrink-0 rounded-full',
          primary ? PRIMARY : 'border border-border-strong-primary',
        )}
      />
      <Ln w={w} tone={primary ? 'primary' : undefined} />
    </span>
  );
}

const CHARTS: Record<string, ReactNode> = {
  '/components/area-chart': (
    <span className={PLOT}>
      <span
        className={cn(
          'absolute inset-0 [clip-path:polygon(0px_44px,36px_30px,70px_36px,106px_14px,140px_22px,176px_8px,176px_72px,0px_72px)]',
          TINT,
        )}
      />
      <span
        className={cn(
          'absolute inset-0 [clip-path:polygon(0px_60px,36px_52px,70px_56px,106px_40px,140px_46px,176px_34px,176px_72px,0px_72px)]',
          TINT,
        )}
      />
      <span
        className={cn(
          CURVE_PRIMARY,
          '[clip-path:polygon(0px_44px,36px_30px,70px_36px,106px_14px,140px_22px,176px_8px,176px_9.5px,140px_23.5px,106px_15.5px,70px_37.5px,36px_31.5px,0px_45.5px)]',
        )}
      />
      <span
        className={cn(
          CURVE,
          '[clip-path:polygon(0px_60px,36px_52px,70px_56px,106px_40px,140px_46px,176px_34px,176px_35.5px,140px_47.5px,106px_41.5px,70px_57.5px,36px_53.5px,0px_61.5px)]',
        )}
      />
    </span>
  ),
  '/components/bar-chart': (
    <span className='flex flex-col gap-8'>
      <span className='flex gap-12 pl-40'>
        <Key w='w-24' primary />
        <Key w='w-16' />
      </span>
      {[
        { label: 'w-24', first: 'w-[72px]', second: 'w-40' },
        { label: 'w-32', first: 'w-48', second: 'w-24' },
        { label: 'w-16', first: 'w-32', second: 'w-32' },
        { label: 'w-24', first: 'w-16', second: 'w-12' },
      ].map((row, index) => (
        <span key={index} className='flex items-center gap-8'>
          <span className='flex w-32 justify-end'>
            <Ln w={row.label} />
          </span>
          <span className='flex'>
            <span className={cn('h-12 rounded-l-2 border-r-0', PRIMARY, row.first)} />
            <span className={cn('h-12 rounded-r-2', INK, row.second)} />
          </span>
        </span>
      ))}
    </span>
  ),
  '/components/bar-list': (
    <span className='flex w-[184px] flex-col gap-6'>
      {[
        { bar: 'w-full', box: PRIMARY, tone: 'primary' as const },
        { bar: 'w-[72%]', box: INK },
        { bar: 'w-[48%]', box: INK },
        { bar: 'w-[24%]', box: INK },
      ].map(row => (
        <span key={row.bar} className='flex items-center gap-8'>
          <span className='relative flex h-20 min-w-0 flex-1 items-center'>
            <span className={cn('absolute inset-y-0 left-0 rounded-4', row.box, row.bar)} />
            <span className='relative pl-8'>
              <Ln w='w-32' tone={row.tone} />
            </span>
          </span>
          <Ln w='w-16' tone='faint' />
        </span>
      ))}
    </span>
  ),
  '/components/chart': (
    <span className={cn('flex h-[112px] w-[192px] flex-col rounded-8', INK)}>
      <span className='flex h-28 shrink-0 items-center justify-between px-12'>
        <Ln w='w-64' tone='primary' />
        <span className='flex gap-4'>
          <span className='size-12 rounded-4 border border-border-strong-primary' />
          <span className='size-12 rounded-4 border border-border-strong-primary' />
        </span>
      </span>
      <span className={cn('mx-12 mb-12 flex flex-1 items-center justify-center rounded-4', DASHED)}>
        <Ln w='w-40' tone='faint' />
      </span>
    </span>
  ),
  '/components/column-chart': (
    <span className='flex h-[88px] items-end gap-8 border-b border-border-strong-primary px-8'>
      {[
        { top: 'h-8', bottom: 'h-16' },
        { top: 'h-16', bottom: 'h-32' },
        { top: 'h-12', bottom: 'h-24' },
        { top: 'h-24', bottom: 'h-48' },
        { top: 'h-12', bottom: 'h-28' },
        { top: 'h-20', bottom: 'h-36' },
      ].map((column, index) => (
        <span key={index} className='flex w-16 flex-col'>
          <span className={cn('rounded-t-2 border-b-0', PRIMARY, column.top)} />
          <span className={cn('border-b-0', INK, column.bottom)} />
        </span>
      ))}
    </span>
  ),
  '/components/funnel': (
    <span className='flex w-[192px] flex-col gap-8'>
      <span className='flex'>
        {['w-32', 'w-24', 'w-16'].map(line => (
          <span key={line} className='flex flex-1 flex-col gap-4'>
            <Ln w='w-16' tone='faint' />
            <Ln w={line} tone='primary' />
          </span>
        ))}
      </span>
      <span className='flex h-[64px] items-center'>
        <span className={cn('h-full flex-1 rounded-l-4 border-r-0', PRIMARY)} />
        <span className={cn('h-40 flex-1 border-r-0', INK)} />
        <span className={cn('h-16 flex-1 rounded-r-4', INK)} />
      </span>
    </span>
  ),
  '/components/horizontal-bar-stack': (
    <span className='flex w-[184px] flex-col gap-12'>
      <Ln w='w-48' tone='primary' />
      <span className='flex h-12'>
        <span className={cn('w-[52%] rounded-l-4 border-r-0', PRIMARY)} />
        <span className={cn('w-[30%] border-r-0', INK)} />
        <span className={cn('flex-1 rounded-r-4', INK, TINT)} />
      </span>
      <span className='flex gap-12'>
        <Key w='w-32' primary />
        <Key w='w-24' />
        <Key w='w-16' />
      </span>
    </span>
  ),
  '/components/line-chart': (
    <span className={PLOT}>
      <span
        className={cn(
          CURVE,
          '[clip-path:polygon(0px_62px,30px_56px,58px_60px,88px_44px,118px_50px,146px_36px,176px_42px,176px_43.5px,146px_37.5px,118px_51.5px,88px_45.5px,58px_61.5px,30px_57.5px,0px_63.5px)]',
        )}
      />
      <span
        className={cn(
          CURVE_PRIMARY,
          '[clip-path:polygon(0px_52px,30px_40px,58px_46px,88px_22px,118px_30px,146px_10px,176px_16px,176px_17.5px,146px_11.5px,118px_31.5px,88px_23.5px,58px_47.5px,30px_41.5px,0px_53.5px)]',
        )}
      />
      <span className='absolute top-0 bottom-0 left-[88px] border-l border-dashed border-text-secondary' />
      <span className={cn('absolute top-[19px] left-[85px] size-8 rounded-full', PRIMARY)} />
    </span>
  ),
  '/components/metric': (
    <span className='flex w-[160px] flex-col gap-12'>
      <Ln w='w-48' tone='faint' />
      <span className='flex items-center gap-8'>
        <span className={cn('h-16 w-[72px] rounded-4', PRIMARY)} />
        <span className={cn('flex h-16 items-center gap-4 rounded-full px-6', PRIMARY)}>
          <ArrowUp size='xs' />
          <Ln w='w-12' tone='primary' />
        </span>
      </span>
      <Ln w='w-[88px]' />
    </span>
  ),
  '/components/pie-chart': (
    <span className='flex items-center gap-16'>
      <span className='relative flex size-[80px] shrink-0 items-center justify-center rounded-full border border-border-strong-primary bg-bg-surface-1'>
        <span className='absolute inset-0 rounded-full bg-[conic-gradient(var(--color-states-primary-pressed)_0_38%,transparent_0)]' />
        <span className='absolute top-0 left-1/2 h-1/2 border-l border-text-secondary' />
        <span className='absolute top-1/2 left-1/2 h-1/2 origin-top rotate-[-43deg] border-l border-text-secondary' />
        <span className={cn('relative size-40 rounded-full', INK)} />
      </span>
      <span className='flex flex-col gap-8'>
        <Key w='w-40' primary />
        <Key w='w-32' />
        <Key w='w-24' />
      </span>
    </span>
  ),
};

const STATUS_AND_MESSAGES: Record<string, ReactNode> = {
  '/components/badge': (
    <span className={ROW}>
      <span className={cn(BTN, 'rounded-full')}>
        <Ln w='w-24' />
      </span>
      <span className={cn(BTN_PRIMARY, 'gap-4 rounded-full')}>
        <span className={DOT} />
        <Ln w='w-32' tone='primary' />
      </span>
      <span className={cn(BTN, 'rounded-full', DASHED)}>
        <Ln w='w-16' />
      </span>
    </span>
  ),
  '/components/indicator': (
    <span className={COL}>
      <span className={ROW}>
        <span className='flex size-16 items-center justify-center rounded-full border border-border-strong-primary'>
          <span className='size-8 rounded-full bg-text-secondary' />
        </span>
        <Ln w='w-48' />
      </span>
      <span className={ROW}>
        <span className='flex size-16 items-center justify-center'>
          <span className='size-8 rounded-full bg-border-strong-primary' />
        </span>
        <Ln w='w-64' />
      </span>
      <span className={ROW}>
        <span className='flex size-16 items-center justify-center'>
          <span className='size-8 rounded-full border border-text-secondary' />
        </span>
        <Ln w='w-40' />
      </span>
    </span>
  ),
  '/components/numeric-badge': (
    <span className={cn(ROW, 'gap-16')}>
      <span className='relative'>
        <span className={ICON_BTN}>
          <Bell size='sm' />
        </span>
        <span
          className={cn(
            'absolute -top-6 -right-8 flex h-16 min-w-16 items-center justify-center rounded-full px-4',
            PRIMARY,
          )}
        >
          <Ln w='w-6' tone='primary' />
        </span>
      </span>
      <span className={cn('flex h-20 items-center rounded-full px-6', PRIMARY)}>
        <Ln w='w-12' tone='primary' />
      </span>
      <span className={cn('flex h-20 items-center rounded-full px-6', INK)}>
        <Ln w='w-16' />
      </span>
    </span>
  ),
  '/components/tag': (
    <span className={ROW}>
      {['w-32', 'w-24'].map(line => (
        <span key={line} className={cn(BTN, 'h-24 gap-4 text-text-secondary')}>
          <Ln w={line} />
          <X size='xs' />
        </span>
      ))}
      <span className={cn(BTN, 'h-24 gap-4 text-text-secondary', DASHED)}>
        <Plus size='xs' />
        <Ln w='w-16' />
      </span>
    </span>
  ),
  '/components/alert': (
    <span
      className={cn('flex w-[192px] items-start gap-8 rounded-8 p-12 text-text-secondary', PRIMARY)}
    >
      <Info size='sm' />
      <span className='flex flex-1 flex-col gap-8 pt-4'>
        <Ln w='w-64' tone='primary' />
        <Ln w='w-full' />
        <Ln w='w-[72px]' />
      </span>
      <X size='xs' />
    </span>
  ),
  '/components/banner': (
    <span className={cn(FRAME, 'flex flex-col')}>
      <span
        className={cn(
          'flex h-24 shrink-0 items-center justify-center gap-8 border-b border-text-secondary px-8 text-text-secondary',
          TINT,
        )}
      >
        <Ln w='w-64' tone='primary' />
        <span className='border-b border-text-secondary pb-2'>
          <Ln w='w-24' tone='primary' />
        </span>
        <X size='xs' className='ml-auto' />
      </span>
      <span className='flex flex-col gap-8 p-12'>
        <Ln w='w-48' tone='faint' />
        <Ln w='w-full' tone='faint' />
        <Ln w='w-[120px]' tone='faint' />
      </span>
    </span>
  ),
  '/components/notification-center': (
    <span className='flex flex-col items-end gap-4'>
      <span className='relative'>
        <span className={ICON_BTN}>
          <Bell size='sm' />
        </span>
        <span className={cn('absolute -top-2 -right-2 size-8 rounded-full', PRIMARY)} />
      </span>
      <span className={cn('flex w-[176px] flex-col rounded-8', INK)}>
        {[
          { line: 'w-[88px]', unread: true },
          { line: 'w-64', unread: false },
        ].map(item => (
          <span
            key={item.line}
            className='flex items-start gap-8 border-b border-border-primary p-8 last:border-b-0'
          >
            <span className={cn('mt-2', item.unread ? DOT : 'size-6 shrink-0')} />
            <span className='flex flex-col gap-6'>
              <Ln w={item.line} />
              <Ln w='w-40' tone='faint' />
            </span>
          </span>
        ))}
      </span>
    </span>
  ),
  '/components/toast': (
    <span className='relative flex h-[64px] w-[192px] items-end justify-center'>
      <span className={cn('absolute top-0 h-36 w-[160px] rounded-8', INK)} />
      <span className={cn('absolute top-6 h-36 w-[176px] rounded-8', INK)} />
      <span
        className={cn(
          'relative flex h-40 w-full items-center gap-8 rounded-8 px-12 text-text-secondary',
          INK,
        )}
      >
        <CircleCheck size='sm' />
        <Ln w='w-[88px]' />
        <X size='xs' className='ml-auto' />
      </span>
    </span>
  ),
};

const OVERLAYS: Record<string, ReactNode> = {
  '/components/dialog': (
    <span className={cn(FRAME, 'flex items-center justify-center')}>
      <span className={cn('absolute inset-0', TINT)} />
      <span className={cn('relative flex w-[136px] flex-col gap-8 rounded-8 p-12', INK)}>
        <Ln w='w-64' tone='primary' />
        <Ln w='w-full' tone='faint' />
        <span className='mt-4 flex justify-end gap-4'>
          <span className={BTN}>
            <Ln w='w-16' />
          </span>
          <span className={BTN_PRIMARY}>
            <Ln w='w-16' tone='primary' />
          </span>
        </span>
      </span>
    </span>
  ),
  '/components/drawer': (
    <span className={cn(FRAME, 'flex')}>
      <span className={cn('flex flex-1 flex-col gap-8 p-12', TINT)}>
        <Ln w='w-40' tone='faint' />
        <Ln w='w-64' tone='faint' />
      </span>
      <span className='flex w-[104px] flex-col gap-8 border-l border-text-secondary bg-bg-surface-1 p-12 text-text-secondary'>
        <span className='flex items-center justify-between'>
          <Ln w='w-40' tone='primary' />
          <X size='xs' />
        </span>
        <Ln w='w-full' tone='faint' />
        <Ln w='w-48' tone='faint' />
        <span className={cn(BTN_PRIMARY, 'mt-auto self-end')}>
          <Ln w='w-16' tone='primary' />
        </span>
      </span>
    </span>
  ),
  '/components/feedback-pulse': (
    <span className={cn('flex w-[176px] flex-col gap-12 rounded-8 p-12', INK)}>
      <Ln w='w-[104px]' tone='primary' />
      <span className='flex justify-between'>
        {[1, 2, 3, 4, 5].map(score => (
          <span key={score} className={cn('size-20 rounded-full', score === 4 ? PRIMARY : INK)} />
        ))}
      </span>
      <span className='flex justify-between'>
        <Ln w='w-24' tone='faint' />
        <Ln w='w-24' tone='faint' />
      </span>
    </span>
  ),
  '/components/hover-card': (
    <span className='flex flex-col items-start gap-6'>
      <span className='ml-12 border-b border-dashed border-text-secondary pb-4'>
        <Ln w='w-48' tone='primary' />
      </span>
      <span className={cn('flex w-[168px] items-start gap-8 rounded-8 p-12', INK)}>
        <span className={cn('size-28 shrink-0 rounded-full', PRIMARY)} />
        <span className='flex flex-col gap-8 pt-2'>
          <Ln w='w-64' tone='primary' />
          <Ln w='w-[96px]' tone='faint' />
          <Ln w='w-48' tone='faint' />
        </span>
      </span>
    </span>
  ),
  '/components/overflow-tooltip': (
    <span className='flex flex-col items-center gap-6'>
      <span className={cn('flex h-24 items-center rounded-4 px-8', PRIMARY)}>
        <Ln w='w-[136px]' tone='primary' />
      </span>
      <span className={cn('flex h-28 w-[112px] items-center gap-4 rounded-8 px-12', INK)}>
        <Ln w='w-64' />
        <span className={MARK}>…</span>
      </span>
    </span>
  ),
  '/components/popover': (
    <span className='flex flex-col items-center gap-6'>
      <span className={cn(BTN_PRIMARY, 'h-28 rounded-8 px-12')}>
        <Ln w='w-32' tone='primary' />
      </span>
      <span className={cn('flex w-[152px] flex-col gap-8 rounded-8 p-12', INK)}>
        <Ln w='w-48' tone='primary' />
        <Ln w='w-full' tone='faint' />
        <span className={cn(BTN, 'self-start')}>
          <Ln w='w-24' />
        </span>
      </span>
    </span>
  ),
  '/components/tooltip': (
    <span className='flex flex-col items-center gap-6'>
      <span className={cn('flex h-24 items-center rounded-4 px-8', PRIMARY)}>
        <Ln w='w-48' tone='primary' />
      </span>
      <span className={ICON_BTN}>
        <Info size='sm' />
      </span>
    </span>
  ),
  '/components/tour': (
    <span className={cn(FRAME, 'p-12')}>
      <span className={cn('absolute inset-0', TINT)} />
      <span className={cn('relative block h-24 w-64 rounded-4 bg-bg-surface-1', DASHED)} />
      <span
        className={cn(
          'absolute right-12 bottom-12 flex w-[128px] flex-col gap-8 rounded-8 p-12',
          INK,
        )}
      >
        <Ln w='w-48' tone='primary' />
        <Ln w='w-full' tone='faint' />
        <span className='flex items-center justify-between'>
          <span className='flex gap-4'>
            <span className={DOT} />
            <span className='size-6 rounded-full bg-border-primary' />
            <span className='size-6 rounded-full bg-border-primary' />
          </span>
          <span className={BTN_PRIMARY}>
            <Ln w='w-16' tone='primary' />
          </span>
        </span>
      </span>
    </span>
  ),
};

const NAVIGATION: Record<string, ReactNode> = {
  '/components/app-shell': (
    <Shell>
      <Ln w='w-48' tone='primary' />
      <Ln w='w-full' tone='faint' />
      <Ln w='w-[96px]' tone='faint' />
      <span className={cn('flex-1 rounded-4', INK)} />
    </Shell>
  ),
  '/components/remote-shell': (
    <Shell>
      <span
        className={cn('flex flex-1 flex-col items-center justify-center gap-8 rounded-4', DASHED)}
      >
        <Ln w='w-48' tone='primary' />
        <Ln w='w-[72px]' tone='faint' />
      </span>
    </Shell>
  ),
  '/components/breadcrumbs': (
    <span className='flex items-center gap-8 text-text-secondary'>
      <Ln w='w-32' tone='faint' />
      <ChevronRight size='xs' />
      <Ln w='w-48' tone='faint' />
      <ChevronRight size='xs' />
      <Ln w='w-40' tone='primary' />
    </span>
  ),
  '/components/link': (
    <span className={COL}>
      <span className='flex items-center gap-4 text-text-secondary'>
        <Ln w='w-32' tone='faint' />
        <span className='flex h-12 items-center border-b border-text-secondary'>
          <Ln w='w-64' tone='primary' />
        </span>
        <Ln w='w-24' tone='faint' />
      </span>
      <span className='flex items-center gap-4 text-text-secondary'>
        <span className='flex h-12 items-center border-b border-text-secondary'>
          <Ln w='w-48' tone='primary' />
        </span>
        <ExternalLink size='xs' />
      </span>
    </span>
  ),
  '/components/pagination': (
    <span className='flex items-center gap-4'>
      <span className={cn(ICON_BTN, 'size-24 rounded-4')}>
        <ChevronLeft size='xs' />
      </span>
      <span className={cn('flex size-24 items-center justify-center rounded-4', INK)}>
        <Ln w='w-6' />
      </span>
      <span className={cn('flex size-24 items-center justify-center rounded-4', PRIMARY)}>
        <Ln w='w-6' tone='primary' />
      </span>
      <span className={cn('flex size-24 items-center justify-center rounded-4', INK)}>
        <Ln w='w-6' />
      </span>
      <span className={MARK}>…</span>
      <span className={cn('flex size-24 items-center justify-center rounded-4', INK)}>
        <Ln w='w-8' />
      </span>
      <span className={cn(ICON_BTN, 'size-24 rounded-4')}>
        <ChevronRight size='xs' />
      </span>
    </span>
  ),
  '/components/command': (
    <span className={cn('flex w-[192px] flex-col rounded-8', INK)}>
      <span className='flex h-28 items-center gap-8 border-b border-border-primary px-8 text-text-secondary'>
        <Search size='xs' />
        <Ln w='w-48' />
        <span className={cn('ml-auto flex h-16 items-center rounded-4 px-4', INK)}>
          <Ln w='w-12' tone='faint' />
        </span>
      </span>
      <span className='flex flex-col gap-2 p-4'>
        <span className={cn('flex h-20 items-center rounded-4 px-8', TINT)}>
          <Ln w='w-[88px]' tone='primary' />
        </span>
        <span className='flex h-20 items-center px-8'>
          <Ln w='w-64' />
        </span>
        <span className='flex h-20 items-center px-8'>
          <Ln w='w-[104px]' />
        </span>
      </span>
    </span>
  ),
  '/components/segmented-tabs': (
    <span className='flex w-[176px] flex-col gap-8'>
      <span className={cn('flex items-center gap-2 self-start rounded-full p-2', INK)}>
        <span className={cn('flex h-20 w-40 items-center justify-center rounded-full', PRIMARY)}>
          <Ln w='w-16' tone='primary' />
        </span>
        <span className='flex h-20 w-40 items-center justify-center'>
          <Ln w='w-16' />
        </span>
        <span className='flex h-20 w-40 items-center justify-center'>
          <Ln w='w-16' />
        </span>
      </span>
      <span className={cn('flex flex-col gap-8 rounded-8 p-12', INK)}>
        <Ln w='w-full' tone='faint' />
        <Ln w='w-[88px]' tone='faint' />
      </span>
    </span>
  ),
  '/components/stepper': (
    <span className='flex items-center gap-4'>
      <span className={cn('flex size-24 items-center justify-center rounded-full', PRIMARY)}>
        <Ln w='w-6' tone='primary' />
      </span>
      <Ln w='w-24' tone='primary' />
      <span className='h-1 w-24 bg-border-strong-primary' />
      <span className={cn('flex size-24 items-center justify-center rounded-full', INK)}>
        <Ln w='w-6' />
      </span>
      <Ln w='w-24' tone='faint' />
      <span className='h-1 w-24 bg-border-strong-primary' />
      <span className={cn('flex size-24 items-center justify-center rounded-full', INK)}>
        <Ln w='w-6' />
      </span>
    </span>
  ),
  '/components/tabs': (
    <span className='flex w-[176px] flex-col gap-12'>
      <span className='flex gap-16 border-b border-border-primary'>
        <span className='flex h-20 items-start border-b border-text-secondary'>
          <Ln w='w-32' tone='primary' />
        </span>
        <span className='flex h-20 items-start'>
          <Ln w='w-40' />
        </span>
        <span className='flex h-20 items-start'>
          <Ln w='w-24' />
        </span>
      </span>
      <Ln w='w-full' tone='faint' />
      <Ln w='w-[104px]' tone='faint' />
    </span>
  ),
  '/components/tree': (
    <span className='flex flex-col gap-12 text-text-secondary'>
      <span className='flex items-center gap-4'>
        <ChevronDown size='xs' />
        <Ln w='w-48' tone='primary' />
      </span>
      <span className='ml-6 flex flex-col gap-12 border-l border-border-strong-primary pl-12'>
        <Ln w='w-64' />
        <Ln w='w-40' />
      </span>
      <span className='flex items-center gap-4'>
        <ChevronRight size='xs' />
        <Ln w='w-[72px]' />
      </span>
    </span>
  ),
  '/components/tree-view': (
    <span className='flex w-[152px] flex-col gap-2 text-text-secondary'>
      <span className='flex h-20 items-center gap-6 px-4'>
        <ChevronDown size='xs' />
        <Folder size='xs' />
        <Ln w='w-40' />
      </span>
      <span className={cn('flex h-20 items-center gap-6 rounded-4 pr-4 pl-24', TINT)}>
        <File size='xs' />
        <Ln w='w-64' tone='primary' />
      </span>
      <span className='flex h-20 items-center gap-6 pr-4 pl-24'>
        <File size='xs' />
        <Ln w='w-48' />
      </span>
      <span className='flex h-20 items-center gap-6 px-4'>
        <ChevronRight size='xs' />
        <Folder size='xs' />
        <Ln w='w-32' />
      </span>
    </span>
  ),
};

const LAYOUT_AND_PAGES: Record<string, ReactNode> = {
  '/components/animated-background': (
    <span className={cn(FRAME, 'flex items-center justify-center')}>
      <span className={cn('absolute -top-24 -left-16 size-[112px] rounded-full', DASHED)} />
      <span className={cn('absolute -right-24 -bottom-36 size-[136px] rounded-full', DASHED)} />
      <span className={cn('absolute top-12 right-48 size-48 rounded-full', TINT)} />
      <span className='relative flex flex-col items-center gap-8'>
        <Ln w='w-64' tone='primary' />
        <Ln w='w-40' tone='faint' />
      </span>
    </span>
  ),
  '/components/flex': (
    <span className={cn('flex items-center gap-8 rounded-8 p-8', DASHED)}>
      <span className={cn('h-36 w-24 rounded-4', INK)} />
      <span className={cn('h-36 w-64 rounded-4', PRIMARY)} />
      <span className={cn('h-36 w-36 rounded-4', INK)} />
    </span>
  ),
  '/components/stack': (
    <span className={cn('flex flex-col gap-8 rounded-8 p-8', DASHED)}>
      <span className={cn('h-20 w-[120px] rounded-4', INK)} />
      <span className={cn('h-20 w-[120px] rounded-4', PRIMARY)} />
      <span className={cn('h-20 w-[120px] rounded-4', INK)} />
    </span>
  ),
  '/components/page': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-12')}>
      <span className='flex items-center justify-between'>
        <span className='h-4 w-64 rounded-full bg-text-secondary' />
        <span className={BTN_PRIMARY}>
          <Ln w='w-16' tone='primary' />
        </span>
      </span>
      <Ln w='w-[104px]' tone='faint' />
      <span className='mt-4 grid flex-1 grid-cols-2 gap-8'>
        <span className={cn('rounded-4', INK)} />
        <span className={cn('rounded-4', INK)} />
      </span>
    </span>
  ),
  '/components/resizable': (
    <span className={cn(FRAME, 'flex')}>
      <span className='flex w-[72px] flex-col gap-8 p-12'>
        <Ln w='w-40' />
        <Ln w='w-24' tone='faint' />
      </span>
      <span className='relative w-1 bg-text-secondary'>
        <span
          className={cn(
            'absolute top-1/2 left-1/2 flex h-24 w-12 -translate-1/2 items-center justify-center rounded-4 text-text-secondary',
            PRIMARY,
          )}
        >
          <GripVertical size='xs' />
        </span>
      </span>
      <span className='flex flex-1 flex-col gap-8 p-12 pl-16'>
        <Ln w='w-64' />
        <Ln w='w-full' tone='faint' />
        <Ln w='w-48' tone='faint' />
      </span>
    </span>
  ),
  '/components/scroller': (
    <span className={cn(FRAME, 'h-48 w-[176px]')}>
      <span className='flex w-max items-center gap-8 p-12'>
        <span className={BTN}>
          <Ln w='w-24' />
        </span>
        <span className={BTN}>
          <Ln w='w-24' />
        </span>
        <span className={BTN}>
          <Ln w='w-24' />
        </span>
        <span className={BTN}>
          <Ln w='w-24' tone='faint' />
        </span>
      </span>
      <span className={cn(ICON_BTN, PRIMARY, 'absolute inset-y-0 end-0 my-auto')}>
        <ChevronRight size='xs' />
      </span>
    </span>
  ),
  '/components/scroll-area': (
    <span className={cn(FRAME, 'h-[96px] w-[176px]')}>
      <span className='flex flex-col gap-12 p-12 pr-24'>
        <Ln w='w-full' />
        <Ln w='w-[96px]' />
        <Ln w='w-full' />
        <Ln w='w-64' />
        <Ln w='w-full' />
        <Ln w='w-[88px]' />
      </span>
      <span className='absolute top-4 right-4 bottom-4 w-4 rounded-full bg-border-primary'>
        <span className='block h-36 w-4 rounded-full bg-text-secondary' />
      </span>
    </span>
  ),
  '/components/empty-state': (
    <span className='flex flex-col items-center gap-8'>
      <span
        className={cn(
          'flex size-36 items-center justify-center rounded-full text-text-secondary',
          DASHED,
        )}
      >
        <Search size='sm' />
      </span>
      <Ln w='w-[88px]' tone='primary' />
      <Ln w='w-[136px]' tone='faint' />
      <span className={cn(BTN_PRIMARY, 'mt-4')}>
        <Ln w='w-32' tone='primary' />
      </span>
    </span>
  ),
  '/components/utility-page': (
    <span className={cn(FRAME, 'flex flex-col items-center justify-center gap-8')}>
      <span className='flex gap-4'>
        <span className='h-28 w-16 rounded-4 border border-text-secondary' />
        <span className='h-28 w-16 rounded-full border border-text-secondary' />
        <span className='h-28 w-16 rounded-4 border border-text-secondary' />
      </span>
      <Ln w='w-[88px]' tone='primary' />
      <Ln w='w-[120px]' tone='faint' />
      <span className={BTN}>
        <Ln w='w-32' />
      </span>
    </span>
  ),
};

const ASSISTANT: Record<string, ReactNode> = {
  '/components/approval-card': (
    <span className={cn('flex w-[176px] flex-col gap-8 rounded-8 p-12', INK)}>
      <span className={cn(ROW, 'text-text-secondary')}>
        <Lock size='xs' />
        <Ln w='w-64' tone='primary' />
      </span>
      <span className={cn('flex h-20 items-center rounded-4 px-8', TINT)}>
        <Ln w='w-[88px]' />
      </span>
      <span className='flex gap-4'>
        <span className={BTN_PRIMARY}>
          <Ln w='w-24' tone='primary' />
        </span>
        <span className={BTN}>
          <Ln w='w-16' />
        </span>
      </span>
    </span>
  ),
  '/components/assistant-message': (
    <span className='flex items-start gap-8'>
      <Face className='size-24 gap-4 rounded-full [&>span]:h-6 [&>span]:w-2' />
      <span className='flex flex-col gap-8 pt-8'>
        <Ln w='w-[136px]' />
        <Ln w='w-[104px]' />
        <Ln w='w-[120px]' />
        <span className='mt-4 flex gap-8 text-text-secondary'>
          <Copy size='xs' />
          <ThumbsUp size='xs' />
          <ThumbsDown size='xs' />
        </span>
      </span>
    </span>
  ),
  '/components/chain-of-thought': (
    <span className='flex flex-col gap-12 text-text-secondary'>
      <span className='flex items-center gap-4'>
        <ChevronDown size='xs' />
        <Ln w='w-64' tone='primary' />
      </span>
      <span className='relative ml-4 flex flex-col gap-12'>
        <span className='absolute top-4 bottom-4 left-[3px] w-1 bg-border-strong-primary' />
        {['w-[88px]', 'w-64', 'w-[104px]'].map(step => (
          <span key={step} className='relative flex items-center gap-8'>
            <span className={cn('size-8 rounded-full', INK)} />
            <Ln w={step} tone='faint' />
          </span>
        ))}
      </span>
    </span>
  ),
  '/components/chat': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <span className={cn('flex h-16 w-64 items-center self-end rounded-8 px-8', PRIMARY)}>
        <Ln w='w-40' tone='primary' />
      </span>
      <span className='flex flex-col gap-6 pl-4'>
        <Ln w='w-[120px]' />
        <Ln w='w-[88px]' />
      </span>
      <span className={cn('mt-auto flex h-24 items-center justify-between rounded-8 px-8', INK)}>
        <Ln w='w-48' tone='faint' />
        <span className={cn('size-12 rounded-full', PRIMARY)} />
      </span>
    </span>
  ),
  '/components/chat-input': (
    <span className={cn('flex h-[72px] w-[192px] flex-col justify-between rounded-12 p-12', INK)}>
      <Ln w='w-[88px]' tone='faint' />
      <span className='flex items-center justify-between text-text-secondary'>
        <span className={cn(ICON_BTN, 'size-24 rounded-full')}>
          <Plus size='xs' />
        </span>
        <span className={cn('flex size-24 items-center justify-center rounded-full', PRIMARY)}>
          <ArrowUp size='xs' />
        </span>
      </span>
    </span>
  ),
  '/components/chat-permissions': (
    <span className='flex flex-col items-start gap-4'>
      <span className={cn(BTN, 'h-24 gap-6 text-text-secondary')}>
        <Lock size='xs' />
        <Ln w='w-48' />
        <ChevronDown size='xs' />
      </span>
      <span className={cn('flex w-[160px] flex-col gap-4 rounded-8 p-4', INK)}>
        <span
          className={cn(
            'flex h-20 items-center justify-between rounded-4 px-8 text-text-secondary',
            TINT,
          )}
        >
          <Ln w='w-64' />
          <Check size='xs' />
        </span>
        <span className='flex h-20 items-center px-8'>
          <Ln w='w-[88px]' />
        </span>
      </span>
    </span>
  ),
  '/components/conversation': (
    <span className='relative flex w-[192px] flex-col gap-8'>
      <span className={cn('flex h-20 w-[88px] items-center self-end rounded-8 px-8', PRIMARY)}>
        <Ln w='w-64' tone='primary' />
      </span>
      <Ln w='w-[136px]' />
      <Ln w='w-[96px]' />
      <span className={cn('flex h-20 w-64 items-center self-end rounded-8 px-8', PRIMARY)}>
        <Ln w='w-40' tone='primary' />
      </span>
      <Ln w='w-[120px]' />
      <span
        className={cn(
          'absolute -bottom-8 left-1/2 flex size-20 -translate-x-1/2 items-center justify-center rounded-full text-text-secondary',
          INK,
        )}
      >
        <ChevronDown size='xs' />
      </span>
    </span>
  ),
  '/components/message-actions': (
    <span className='flex items-center gap-4'>
      <span className={ICON_BTN}>
        <Copy size='xs' />
      </span>
      <span className={cn(ICON_BTN, PRIMARY)}>
        <ThumbsUp size='xs' />
      </span>
      <span className={ICON_BTN}>
        <ThumbsDown size='xs' />
      </span>
      <span className={ICON_BTN}>
        <Pencil size='xs' />
      </span>
    </span>
  ),
  '/components/user-message': (
    <span className='flex w-[192px] justify-end'>
      <span className={cn('flex w-[136px] flex-col gap-8 rounded-12 rounded-br-4 p-12', PRIMARY)}>
        <Ln w='w-full' tone='primary' />
        <Ln w='w-64' tone='primary' />
      </span>
    </span>
  ),
  '/components/wally-assistant': (
    <span className={cn(FRAME, 'flex w-[152px] flex-col')}>
      <span className='flex h-28 shrink-0 items-center gap-8 border-b border-border-primary px-8 text-text-secondary'>
        <Face className='size-16 gap-2 rounded-full [&>span]:h-4 [&>span]:w-2' />
        <Ln w='w-40' tone='primary' />
        <X size='xs' className='ml-auto' />
      </span>
      <span className='flex flex-1 flex-col gap-8 p-8'>
        <Ln w='w-[96px]' />
        <Ln w='w-64' />
        <span className={cn('mt-auto flex h-20 items-center rounded-4 px-8', INK)}>
          <Ln w='w-40' tone='faint' />
        </span>
      </span>
    </span>
  ),
  '/components/wally-skeleton': (
    <span className='flex items-start gap-8'>
      <span className={cn('size-24 shrink-0 rounded-full', TINT)} />
      <span className='flex flex-col gap-8 pt-4'>
        <span className={cn('h-8 w-[136px] rounded-4', TINT)} />
        <span className={cn('h-8 w-[104px] rounded-4', TINT)} />
        <span className={cn('h-8 w-[120px] rounded-4', TINT)} />
        <span className={cn('h-8 w-48 rounded-4', TINT)} />
      </span>
    </span>
  ),
  '/components/agent-avatar': (
    <span className={cn(ROW, 'items-end gap-12')}>
      <Face className='size-24 gap-4 rounded-full [&>span]:h-6 [&>span]:w-2' />
      <Face className='size-36 rounded-full' />
      <Face className='size-[56px] gap-8 rounded-full [&>span]:h-12 [&>span]:w-6' />
    </span>
  ),
  '/components/agent-glyph': (
    <span className={cn(ROW, 'gap-12')}>
      <Face className='size-36 rounded-8' />
      <Face className={cn('size-36 rounded-8', PRIMARY)} />
      <Face className='size-36 rounded-8 border-dashed border-text-secondary' />
    </span>
  ),
  '/components/agent-look-builder': (
    <span className={cn(ROW, 'gap-16')}>
      <Face className='size-[64px] gap-8 rounded-[20px] [&>span]:h-12 [&>span]:w-6' />
      <span className={COL}>
        {['a', 'b', 'c'].map(option => (
          <span key={option} className='flex gap-4'>
            <span className={cn('size-16 rounded-full', option === 'a' ? PRIMARY : INK)} />
            <span className={cn('size-16 rounded-full', option === 'b' ? PRIMARY : INK)} />
            <span className={cn('size-16 rounded-full', option === 'c' ? PRIMARY : INK)} />
            <span className={cn('size-16 rounded-full', INK)} />
          </span>
        ))}
      </span>
    </span>
  ),
  '/components/meet-the-new-agents': (
    <span className={cn(ROW, 'gap-12')}>
      <Face className='size-48 rounded-full' />
      <Face className='size-48 rounded-12' />
      <Face className='size-48 rounded-t-full rounded-b-8' />
    </span>
  ),
  '/components/squish-the-agents': (
    <span className='relative flex h-[72px] w-[104px] items-end justify-center'>
      <span className={cn('absolute bottom-0 size-[72px] rounded-full', DASHED)} />
      <Face className='relative h-40 w-[104px] gap-16 rounded-full [&>span]:h-4 [&>span]:w-8' />
    </span>
  ),
};

const TYPE_LOADING_PRIMITIVES: Record<string, ReactNode> = {
  '/components/code': (
    <span className={ROW}>
      <Ln w='w-40' tone='faint' />
      <span className={cn('flex h-20 items-center rounded-4 px-6', PRIMARY)}>
        <Ln w='w-48' tone='primary' />
      </span>
      <Ln w='w-32' tone='faint' />
    </span>
  ),
  '/components/heading': (
    <span className='flex flex-col gap-12'>
      <span className='h-8 w-[144px] rounded-full bg-text-secondary' />
      <span className='h-6 w-[112px] rounded-full bg-text-secondary' />
      <span className='h-4 w-[88px] rounded-full bg-text-secondary' />
      <span className='h-2 w-64 rounded-full bg-text-secondary' />
    </span>
  ),
  '/components/prose': (
    <span className='flex w-[168px] flex-col gap-8'>
      <span className='h-6 w-[96px] rounded-full bg-text-secondary' />
      <Ln w='w-full' />
      <Ln w='w-[136px]' />
      <span className='flex flex-col gap-6 pl-8'>
        <span className={ROW}>
          <span className={DOT} />
          <Ln w='w-[104px]' />
        </span>
        <span className={ROW}>
          <span className={DOT} />
          <Ln w='w-[72px]' />
        </span>
      </span>
      <span className='border-l-2 border-text-secondary pl-8'>
        <Ln w='w-[112px]' tone='faint' />
      </span>
    </span>
  ),
  '/components/text': (
    <span className='flex w-[168px] flex-col gap-8'>
      <Ln w='w-full' />
      <Ln w='w-[152px]' />
      <Ln w='w-full' />
      <Ln w='w-[96px]' />
      <Ln w='w-[120px]' tone='faint' />
    </span>
  ),
  '/components/loader': (
    <span className={cn(ROW, 'gap-16')}>
      <span className='size-16 rounded-full border-2 border-border-primary border-t-text-secondary' />
      <span className='size-24 rounded-full border-2 border-border-primary border-t-text-secondary' />
      <span className='size-36 rounded-full border-2 border-border-primary border-t-text-secondary' />
    </span>
  ),
  '/components/progress': (
    <span className='flex w-[176px] flex-col gap-8'>
      <span className='flex justify-between'>
        <Ln w='w-48' />
        <Ln w='w-16' tone='faint' />
      </span>
      <span className='h-4 w-full rounded-full bg-border-primary'>
        <span className='block h-4 w-[112px] rounded-full bg-text-secondary' />
      </span>
    </span>
  ),
  '/components/skeleton': (
    <span className='flex items-center gap-12'>
      <span className={cn('size-36 shrink-0 rounded-full', TINT)} />
      <span className='flex flex-col gap-8'>
        <span className={cn('h-8 w-[120px] rounded-4', TINT)} />
        <span className={cn('h-8 w-[88px] rounded-4', TINT)} />
        <span className={cn('h-8 w-48 rounded-4', TINT)} />
      </span>
    </span>
  ),
  '/components/splash-screen': (
    <span className={cn(FRAME, 'flex flex-col items-center justify-center gap-12')}>
      <span className={cn('size-28 rounded-8', PRIMARY)} />
      <span className='h-2 w-64 rounded-full bg-border-primary'>
        <span className='block h-2 w-24 rounded-full bg-text-secondary' />
      </span>
    </span>
  ),
  '/components/kbd': (
    <span className='flex items-center gap-4'>
      {['⌘', '⇧', 'K'].map(key => (
        <span
          key={key}
          className={cn(
            'flex size-28 items-center justify-center rounded-6 border-b-2 font-mono text-xs text-text-secondary',
            INK,
          )}
        >
          {key}
        </span>
      ))}
    </span>
  ),
  '/components/logo': (
    <span className={cn('flex items-center gap-8 rounded-4 p-8', DASHED)}>
      <span className={cn('size-24 -skew-x-12 rounded-4', PRIMARY)} />
      <span className='h-6 w-64 rounded-full bg-text-secondary' />
    </span>
  ),
  '/components/overlay': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-12')}>
      <Ln w='w-64' />
      <Ln w='w-full' tone='faint' />
      <Ln w='w-[104px]' tone='faint' />
      <span className={cn('h-24 w-64 rounded-4', INK)} />
      <span className='absolute inset-0 bg-text-secondary opacity-30' />
    </span>
  ),
  '/components/separator': (
    <span className='flex w-[176px] flex-col gap-12'>
      <Ln w='w-[88px]' />
      <span className='h-1 w-full bg-text-secondary' />
      <span className='flex items-center gap-12'>
        <Ln w='w-40' />
        <span className='h-16 w-1 bg-text-secondary' />
        <Ln w='w-48' />
        <span className='h-16 w-1 bg-text-secondary' />
        <Ln w='w-24' />
      </span>
    </span>
  ),
  '/components/wally-icon': (
    <span className={cn(ROW, 'gap-12')}>
      <Face className='size-24 gap-4 rounded-8 [&>span]:h-6 [&>span]:w-2' />
      <Face className={cn('size-36 rounded-12', PRIMARY)} />
      <Face className='size-48 gap-8 rounded-[16px] [&>span]:h-12 [&>span]:w-4' />
    </span>
  ),
};

/** Every component schematic, keyed by the page's route. */
export const SCHEMATICS: Record<string, ReactNode> = {
  ...INPUTS,
  ...DATA_DISPLAY,
  ...CHARTS,
  ...STATUS_AND_MESSAGES,
  ...OVERLAYS,
  ...NAVIGATION,
  ...LAYOUT_AND_PAGES,
  ...ASSISTANT,
  ...TYPE_LOADING_PRIMITIVES,
};

/** A small panel inside a drawn screen: a tile, a card, a chart. */
const TILE = cn('rounded-4', INK);
/** The head of a drawn screen: its title and, on the right, its main action or a control. */
function ScreenHead({ action }: { action?: ReactNode }) {
  return (
    <span className='flex h-12 shrink-0 items-center justify-between'>
      <span className='h-4 w-48 rounded-full bg-text-secondary' />
      {action}
    </span>
  );
}
/** The main action of a drawn screen. */
const SCREEN_ACTION = (
  <span className={cn('flex h-12 items-center rounded-4 px-6', PRIMARY)}>
    <Ln w='w-12' tone='primary' />
  </span>
);
/** The rows of a drawn table; `picked` tints one of them. */
function Rows({ rows, picked }: { rows: string[][]; picked?: number }) {
  return (
    <span className={cn('flex min-h-0 flex-1 flex-col overflow-hidden', TILE)}>
      {rows.map((row, index) => (
        <span
          key={row.join()}
          className={cn(
            'flex h-16 shrink-0 items-center gap-8 border-b border-border-primary px-8 last:border-b-0',
            index === picked && TINT,
          )}
        >
          {row.map((cell, column) => (
            <Ln key={column} w={cell} tone={index === picked ? 'primary' : undefined} />
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * The schematics of the Templates overview, keyed by the template's route: each is the whole
 * screen in a frame, reduced to its layout. Drawn by the same rules as the component schematics.
 */
export const TEMPLATE_SCHEMATICS: Record<string, ReactNode> = {
  '/templates/security-dashboard': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead
        action={
          <span className={cn('flex h-12 items-center gap-4 rounded-4 px-4', INK)}>
            <span className={cn('h-6 w-12 rounded-2', PRIMARY)} />
            <Ln w='w-8' tone='faint' />
            <Ln w='w-8' tone='faint' />
          </span>
        }
      />
      <span className='grid shrink-0 grid-cols-3 gap-8'>
        {['w-16', 'w-24', 'w-12'].map((value, index) => (
          <span key={value} className={cn('flex h-28 flex-col justify-center gap-6 px-6', TILE)}>
            <Ln w='w-20' tone='faint' />
            <Ln w={value} tone={index === 1 ? 'primary' : undefined} />
          </span>
        ))}
      </span>
      <span className='grid min-h-0 flex-1 grid-cols-[1.6fr_1fr] gap-8'>
        <span className={cn('flex items-end gap-4 px-6 pt-6', TILE)}>
          {['h-8', 'h-16', 'h-12', 'h-24', 'h-16', 'h-20', 'h-12', 'h-28'].map((height, index) => (
            <span
              key={index}
              className={cn(
                'flex-1 rounded-t-2 border border-b-0',
                index === 3
                  ? 'border-text-secondary bg-states-primary-pressed'
                  : 'border-border-strong-primary',
                height,
              )}
            />
          ))}
        </span>
        <span className={cn('flex items-center justify-center', TILE)}>
          <span className='size-24 rounded-full border-4 border-border-strong-primary border-t-text-secondary' />
        </span>
      </span>
    </span>
  ),
  '/templates/attack-events': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead action={SCREEN_ACTION} />
      <span className={cn('flex h-16 shrink-0 items-center gap-4 px-6 text-text-secondary', TILE)}>
        <Search size='xs' />
        <span className={cn('h-8 w-24 rounded-2', PRIMARY)} />
        <span className='h-8 w-16 rounded-2 border border-border-strong-primary' />
      </span>
      <Rows
        picked={1}
        rows={[
          ['w-32', 'w-16', 'w-24', 'w-12'],
          ['w-40', 'w-24', 'w-16', 'w-12'],
          ['w-24', 'w-16', 'w-32', 'w-12'],
          ['w-36', 'w-24', 'w-16', 'w-12'],
        ]}
      />
    </span>
  ),
  '/templates/api-inventory': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead />
      <span className='flex min-h-0 flex-1 gap-8'>
        <span className={cn('flex w-[60px] shrink-0 flex-col gap-8 p-6 text-text-secondary', TILE)}>
          <Ln w='w-32' />
          <span className={cn('-mx-2 flex h-10 items-center rounded-2 px-2', TINT)}>
            <Ln w='w-24' tone='primary' />
          </span>
          <span className='flex flex-col gap-8 pl-6'>
            <Ln w='w-24' tone='faint' />
            <Ln w='w-16' tone='faint' />
          </span>
          <Ln w='w-28' />
        </span>
        <Rows
          rows={[
            ['w-12', 'w-40', 'w-16'],
            ['w-12', 'w-32', 'w-24'],
            ['w-12', 'w-48', 'w-12'],
            ['w-12', 'w-36', 'w-16'],
            ['w-12', 'w-24', 'w-24'],
          ]}
        />
      </span>
    </span>
  ),
  '/templates/incident-detail': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead
        action={
          <span className={cn('flex h-12 items-center gap-4 rounded-full px-6', PRIMARY)}>
            <span className='size-4 rounded-full bg-text-secondary' />
            <Ln w='w-12' tone='primary' />
          </span>
        }
      />
      <span className='flex min-h-0 flex-1 gap-8'>
        <span className='flex min-w-0 flex-1 flex-col gap-8'>
          <span className={cn('flex flex-col gap-6 p-6', TILE)}>
            <Ln w='w-full' tone='faint' />
            <Ln w='w-48' tone='faint' />
          </span>
          <span className={cn('relative flex flex-1 flex-col justify-center gap-8 p-6', TILE)}>
            {['w-48', 'w-32', 'w-40'].map((line, index) => (
              <span key={line} className='flex items-center gap-6'>
                <span
                  className={cn(
                    'size-6 shrink-0 rounded-full border',
                    index === 0
                      ? 'border-text-secondary bg-text-secondary'
                      : 'border-border-strong-primary',
                  )}
                />
                <Ln w={line} tone={index === 0 ? undefined : 'faint'} />
              </span>
            ))}
          </span>
        </span>
        <span className={cn('flex w-[64px] shrink-0 flex-col gap-8 p-6', TILE)}>
          {['w-24', 'w-32', 'w-16', 'w-28'].map(value => (
            <span key={value} className='flex flex-col gap-4'>
              <Ln w='w-16' tone='faint' />
              <Ln w={value} />
            </span>
          ))}
        </span>
      </span>
    </span>
  ),
  '/templates/rule-editor': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead />
      <span className='grid shrink-0 grid-cols-2 gap-8'>
        {['w-24', 'w-32'].map(value => (
          <span key={value} className='flex flex-col gap-4'>
            <Ln w='w-16' tone='faint' />
            <span className={cn('flex h-14 items-center px-6', TILE)}>
              <Ln w={value} />
            </span>
          </span>
        ))}
      </span>
      <span className={cn('flex min-h-0 flex-1 flex-col justify-center gap-6 px-6', TILE)}>
        <span className='flex gap-4'>
          <Ln w='w-12' tone='primary' />
          <Ln w='w-40' />
        </span>
        <span className='flex gap-4 pl-8'>
          <Ln w='w-16' tone='primary' />
          <Ln w='w-24' />
        </span>
        <span className='flex gap-4 pl-8'>
          <Ln w='w-12' tone='primary' />
          <Ln w='w-32' tone='faint' />
        </span>
      </span>
      <span className='flex shrink-0 justify-end gap-4'>
        <span className={cn('flex h-12 items-center rounded-4 px-6', INK)}>
          <Ln w='w-12' />
        </span>
        {SCREEN_ACTION}
      </span>
    </span>
  ),
  '/templates/ai-assistant': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <span className={cn('flex h-16 w-[88px] shrink-0 items-center self-end rounded-8 px-8', INK)}>
        <Ln w='w-full' />
      </span>
      <span className='flex min-h-0 flex-1 items-start gap-6'>
        <Face className='size-16 gap-2 rounded-4 [&>span]:h-4 [&>span]:w-2' />
        <span className='flex flex-1 flex-col gap-6 pt-2'>
          <Ln w='w-full' tone='faint' />
          <Ln w='w-[120px]' tone='faint' />
          <span className={cn('mt-2 flex h-16 w-[96px] items-center gap-4 px-6', TILE)}>
            <span className='size-6 rounded-2 border border-border-strong-primary' />
            <Ln w='w-40' />
          </span>
        </span>
      </span>
      <span
        className={cn('flex h-20 shrink-0 items-center justify-between rounded-8 pr-4 pl-8', INK)}
      >
        <Ln w='w-48' tone='faint' />
        <span
          className={cn(
            'flex size-12 items-center justify-center rounded-4 text-text-secondary',
            PRIMARY,
          )}
        >
          <ArrowUp size='xs' className='size-8' />
        </span>
      </span>
    </span>
  ),
  '/templates/integrations-settings': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead />
      <span className='grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-8'>
        {['w-24', 'w-16', 'w-20', 'w-16', 'w-24', 'w-12'].map((name, index) => (
          <span
            key={index}
            className={cn(
              'flex flex-col justify-between p-6',
              index === 1 ? cn('rounded-4', PRIMARY) : TILE,
            )}
          >
            <span className='flex items-center justify-between'>
              <span className='size-10 rounded-2 border border-border-strong-primary' />
              {index === 1 && <span className='size-4 rounded-full bg-text-secondary' />}
            </span>
            <Ln w={name} tone={index === 1 ? 'primary' : undefined} />
          </span>
        ))}
      </span>
    </span>
  ),
  '/templates/page-states': (
    <span className='grid h-[120px] w-[208px] grid-cols-2 grid-rows-2 gap-8'>
      <span className={cn('flex flex-col justify-center gap-6 rounded-8 px-8', INK)}>
        <Ln w='w-40' />
        <Ln w='w-full' tone='faint' />
        <Ln w='w-48' tone='faint' />
      </span>
      <span className={cn('flex flex-col justify-center gap-6 rounded-8 px-8', INK)}>
        <span className={cn('h-6 w-40 rounded-2', TINT)} />
        <span className={cn('h-6 w-full rounded-2', TINT)} />
        <span className={cn('h-6 w-48 rounded-2', TINT)} />
      </span>
      <span className={cn('flex flex-col items-center justify-center gap-6 rounded-8', PRIMARY)}>
        <span className={cn('size-16 rounded-full', DASHED)} />
        <Ln w='w-32' tone='primary' />
      </span>
      <span
        className={cn(
          'flex flex-col items-center justify-center gap-6 rounded-8 text-text-secondary',
          INK,
        )}
      >
        <Info size='sm' />
        <Ln w='w-40' tone='faint' />
      </span>
    </span>
  ),
};

/**
 * The schematics of the Patterns overview, keyed by the pattern's route. A pattern is several
 * components working together, so its drawing shows the situation, not one component: what the
 * reader is doing and the part that answers it.
 */
export const PATTERN_SCHEMATICS: Record<string, ReactNode> = {
  // Unlike Dialog: the action that asked the question (a row about to be deleted) is in the picture.
  '/patterns/confirmation-dialogs': (
    <span className={cn(FRAME, 'flex flex-col items-center gap-8 p-8')}>
      <span className={cn('absolute inset-0', TINT)} />
      <span
        className={cn(
          'relative flex h-16 w-full shrink-0 items-center gap-8 rounded-4 px-6 text-text-secondary',
          DASHED,
        )}
      >
        <Ln w='w-32' />
        <Ln w='w-48' tone='faint' />
        <Trash2 size='xs' className='ml-auto' />
      </span>
      <span className={cn('relative flex w-[136px] flex-col gap-8 rounded-8 p-12', INK)}>
        <Ln w='w-64' tone='primary' />
        <Ln w='w-full' tone='faint' />
        <span className='mt-4 flex justify-end gap-4'>
          <span className={BTN}>
            <Ln w='w-16' />
          </span>
          <span className={BTN_PRIMARY}>
            <Ln w='w-16' tone='primary' />
          </span>
        </span>
      </span>
    </span>
  ),
  // Unlike FilterDropdown and FilterInput: the whole bar (search, an applied filter, one to add)
  // over the list it narrows.
  '/patterns/filtering': (
    <span className={cn(COL, 'w-[212px]')}>
      <span className={ROW}>
        <span
          className={cn(
            'flex h-24 w-[72px] shrink-0 items-center gap-4 rounded-8 px-6 text-text-secondary',
            INK,
          )}
        >
          <Search size='xs' />
          <Ln w='w-32' tone='faint' />
        </span>
        <span className={cn('flex h-24 shrink-0 items-center gap-6 rounded-8 px-8', INK)}>
          <Ln w='w-24' />
          <span className={cn('flex h-14 items-center rounded-4 px-4', PRIMARY)}>
            <Ln w='w-16' tone='primary' />
          </span>
        </span>
        <span
          className={cn(
            'flex h-24 min-w-0 flex-1 items-center gap-4 rounded-8 bg-bg-surface-1 px-6 text-text-secondary',
            DASHED,
          )}
        >
          <Plus size='xs' />
          <Ln w='w-16' />
        </span>
      </span>
      <span className='flex h-[50px] flex-col'>
        <Rows
          rows={[
            ['w-32', 'w-16', 'w-24', 'w-12'],
            ['w-40', 'w-24', 'w-16', 'w-12'],
            ['w-24', 'w-16', 'w-32', 'w-12'],
          ]}
        />
      </span>
    </span>
  ),
  // Unlike AppShell and RemoteShell: the product's own navigation and the slot where Page goes.
  '/patterns/app-layout': (
    <Shell>
      <span className='flex min-h-0 flex-1 gap-8'>
        <span className='flex w-40 shrink-0 flex-col gap-8'>
          <Ln w='w-32' />
          <span className={cn('-mx-4 flex h-10 items-center rounded-2 px-4', TINT)}>
            <Ln w='w-24' />
          </span>
          <Ln w='w-28' tone='faint' />
          <Ln w='w-20' tone='faint' />
        </span>
        <span className={cn('flex min-w-0 flex-1 flex-col gap-6 rounded-4 p-6', DASHED)}>
          <span className='flex items-center gap-4 text-text-secondary'>
            <Ln w='w-12' tone='faint' />
            <ChevronRight size='xs' className='size-8' />
            <Ln w='w-20' tone='primary' />
          </span>
          <Ln w='w-full' tone='faint' />
          <span className={cn('flex-1', TILE)} />
        </span>
      </span>
    </Shell>
  ),
  // Unlike the Attack events template: status tabs over the table, and the create action.
  '/patterns/resource-list-page': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead action={SCREEN_ACTION} />
      <span className='flex shrink-0 gap-12 border-b border-border-primary'>
        {['w-20', 'w-16', 'w-24'].map((tab, index) => (
          <span
            key={tab}
            className={cn(
              'flex h-8 items-start',
              index === 0 && '-mb-1 border-b border-text-secondary',
            )}
          >
            <Ln w={tab} tone={index === 0 ? 'primary' : 'faint'} />
          </span>
        ))}
      </span>
      <Rows
        rows={[
          ['w-32', 'w-16', 'w-24'],
          ['w-40', 'w-24', 'w-16'],
          ['w-24', 'w-16', 'w-32'],
          ['w-36', 'w-24', 'w-16'],
        ]}
      />
    </span>
  ),
  // Unlike Table: rows with a status badge, one of them selected, and the bulk bar it brings up.
  '/patterns/entity-table': (
    <span className={cn(COL, 'w-[208px] items-center')}>
      <span className={cn('flex w-full flex-col overflow-hidden rounded-8', INK)}>
        {[
          { name: 'w-40', badge: 'w-24' },
          { name: 'w-32', badge: 'w-16' },
          { name: 'w-48', badge: 'w-24' },
          { name: 'w-36', badge: 'w-20' },
        ].map((row, index) => (
          <span
            key={row.name}
            className={cn(
              'flex h-20 items-center gap-8 border-b border-border-primary px-8 last:border-b-0',
              index === 1 && TINT,
            )}
          >
            <span className={cn('size-8 shrink-0 rounded-2', index === 1 ? PRIMARY : INK)} />
            <Ln w={row.name} tone={index === 1 ? 'primary' : undefined} />
            <span
              className={cn(
                'ml-auto h-8 shrink-0 rounded-full border border-border-strong-primary',
                row.badge,
              )}
            />
            <Ln w='w-16' tone='faint' />
          </span>
        ))}
      </span>
      <span className={cn('flex h-20 w-[136px] items-center gap-6 rounded-8 px-8', INK)}>
        <Ln w='w-32' />
        <span className='ml-auto h-10 w-20 rounded-2 border border-border-strong-primary' />
        <span className='h-10 w-20 rounded-2 border border-border-strong-primary' />
      </span>
    </span>
  ),
  // Unlike Toast: the page the action happened on, and the one toast that reports it.
  '/patterns/feedback-toasts': (
    <span className={cn(FRAME, 'flex flex-col gap-8 p-8')}>
      <ScreenHead />
      <span className='flex h-[34px] shrink-0 flex-col'>
        <Rows
          rows={[
            ['w-32', 'w-16', 'w-24'],
            ['w-40', 'w-24', 'w-16'],
          ]}
        />
      </span>
      <span
        className={cn(
          'absolute bottom-8 left-1/2 flex h-24 w-[128px] -translate-x-1/2 items-center gap-6 rounded-8 px-8 text-text-secondary',
          PRIMARY,
        )}
      >
        <CircleCheck size='xs' />
        <Ln w='w-48' tone='primary' />
        <X size='xs' className='ml-auto' />
      </span>
    </span>
  ),
  // Unlike Drawer: the row that was clicked, and its attributes as key and value.
  '/patterns/detail-drawer': (
    <span className={cn(FRAME, 'flex')}>
      <span className='flex min-w-0 flex-1 flex-col gap-4 p-8'>
        {['w-40', 'w-56', 'w-32', 'w-48', 'w-40'].map((row, index) => (
          <span
            key={index}
            className={cn('flex h-16 shrink-0 items-center rounded-2 px-4', index === 1 && PRIMARY)}
          >
            <Ln w={row} tone={index === 1 ? 'primary' : 'faint'} />
          </span>
        ))}
      </span>
      <span className='flex w-[100px] shrink-0 flex-col gap-8 border-l border-border-primary bg-bg-surface-1 p-8 text-text-secondary'>
        <span className='flex items-center justify-between'>
          <Ln w='w-40' />
          <X size='xs' className='size-8' />
        </span>
        {['w-24', 'w-32', 'w-16'].map(value => (
          <span key={value} className='flex items-center justify-between'>
            <Ln w='w-20' tone='faint' />
            <Ln w={value} />
          </span>
        ))}
        <span className={cn('flex flex-1 flex-col justify-center gap-6 px-6', TILE)}>
          <Ln w='w-full' tone='faint' />
          <Ln w='w-40' tone='faint' />
        </span>
      </span>
    </span>
  ),
  // Unlike Detail drawer: wide, with tabs, a list beside its detail and a chart.
  '/patterns/complex-drawer': (
    <span className={cn(FRAME, 'flex')}>
      <span className={cn('w-32 shrink-0', TINT)} />
      <span className='flex min-w-0 flex-1 flex-col gap-6 border-l border-border-primary bg-bg-surface-1 p-8'>
        <span className='flex shrink-0 items-center justify-between'>
          <span className='h-4 w-56 rounded-full bg-text-secondary' />
          <span className='h-8 w-24 rounded-full border border-border-strong-primary' />
        </span>
        <span className='flex shrink-0 gap-12 border-b border-border-primary'>
          {['w-20', 'w-24', 'w-16'].map((tab, index) => (
            <span
              key={tab}
              className={cn(
                'flex h-8 items-start',
                index === 0 && '-mb-1 border-b border-text-secondary',
              )}
            >
              <Ln w={tab} tone={index === 0 ? 'primary' : 'faint'} />
            </span>
          ))}
        </span>
        <span className='grid min-h-0 flex-1 grid-cols-[1fr_1.4fr] gap-6'>
          <span className={cn('flex flex-col justify-center gap-4 p-4', TILE)}>
            {['w-32', 'w-40', 'w-24'].map((item, index) => (
              <span
                key={item}
                className={cn('flex h-12 items-center rounded-2 px-4', index === 0 && PRIMARY)}
              >
                <Ln w={item} tone={index === 0 ? 'primary' : 'faint'} />
              </span>
            ))}
          </span>
          <span className={cn('flex items-end gap-4 px-6 pt-6', TILE)}>
            {['h-12', 'h-24', 'h-16', 'h-32', 'h-20', 'h-28'].map((height, index) => (
              <span
                key={index}
                className={cn(
                  'flex-1 rounded-t-2 border border-b-0 border-border-strong-primary',
                  height,
                )}
              />
            ))}
          </span>
        </span>
      </span>
    </span>
  ),
  // Unlike Field and Drawer: a form in steps down a drawer, ending in the one save action.
  '/patterns/create-edit-forms': (
    <span className={cn(FRAME, 'flex')}>
      <span className={cn('flex w-[64px] shrink-0 flex-col gap-8 p-8', TINT)}>
        <Ln w='w-32' tone='faint' />
        <Ln w='w-40' tone='faint' />
      </span>
      <span className='flex min-w-0 flex-1 flex-col gap-6 border-l border-border-primary bg-bg-surface-1 p-8'>
        <span className='h-4 w-48 shrink-0 rounded-full bg-text-secondary' />
        <span className='relative flex flex-col gap-6'>
          <span className='absolute top-4 bottom-8 left-[2px] w-1 bg-border-strong-primary' />
          {['w-24', 'w-32'].map(label => (
            <span key={label} className='relative flex flex-col gap-4'>
              <span className='flex items-center gap-6'>
                <span className='size-6 shrink-0 rounded-full border border-text-secondary bg-bg-surface-1' />
                <Ln w={label} />
              </span>
              <span className={cn('ml-12 flex h-14 items-center px-6', TILE)}>
                <Ln w='w-40' tone='faint' />
              </span>
            </span>
          ))}
        </span>
        <span className='mt-auto flex shrink-0 justify-end gap-4'>
          <span className={cn('flex h-12 items-center rounded-4 px-6', INK)}>
            <Ln w='w-12' />
          </span>
          {SCREEN_ACTION}
        </span>
      </span>
    </span>
  ),
  // No save button anywhere: each row holds one setting and its own control.
  '/patterns/settings-page': (
    <span className={cn(FRAME, 'flex flex-col gap-4 p-8')}>
      <ScreenHead />
      <span className='flex min-h-0 flex-1 flex-col'>
        {[
          { label: 'w-40', hint: 'w-[72px]', control: 'on' },
          { label: 'w-32', hint: 'w-56', control: 'field' },
          { label: 'w-48', hint: 'w-64', control: 'off' },
        ].map(row => (
          <span
            key={row.label}
            className='flex flex-1 items-center justify-between border-b border-border-primary last:border-b-0'
          >
            <span className='flex flex-col gap-4'>
              <Ln w={row.label} />
              <Ln w={row.hint} tone='faint' />
            </span>
            {row.control === 'field' ? (
              <span className={cn('flex h-12 w-40 items-center px-4', TILE)}>
                <Ln w='w-16' />
              </span>
            ) : (
              <span
                className={cn(
                  'flex h-12 w-20 items-center rounded-full px-2',
                  row.control === 'on' ? cn('justify-end', PRIMARY) : INK,
                )}
              >
                <span
                  className={cn(
                    'size-6 rounded-full',
                    row.control === 'on'
                      ? 'bg-text-secondary'
                      : 'border border-border-strong-primary',
                  )}
                />
              </span>
            )}
          </span>
        ))}
      </span>
    </span>
  ),
  // Unlike EmptyState: where it sits, inside the table that has nothing to show.
  '/patterns/empty-states': (
    <span className={cn('flex w-[200px] flex-col overflow-hidden rounded-8', INK)}>
      <span
        className={cn(
          'flex h-20 shrink-0 items-center gap-12 border-b border-border-primary px-8',
          TINT,
        )}
      >
        <Ln w='w-32' />
        <Ln w='w-24' />
        <Ln w='w-16' />
      </span>
      <span className='flex h-[92px] flex-col items-center justify-center gap-6 text-text-secondary'>
        <span className={cn('flex size-24 items-center justify-center rounded-full', DASHED)}>
          <Search size='xs' />
        </span>
        <Ln w='w-48' />
        <Ln w='w-[88px]' tone='faint' />
        <span className={cn('flex h-12 items-center rounded-4 px-6', PRIMARY)}>
          <Ln w='w-20' tone='primary' />
        </span>
      </span>
    </span>
  ),
  // Unlike Entity table: one column kind picked out down the rows, the same look in each.
  '/patterns/attribute-display': (
    <span className={cn('flex w-[208px] flex-col overflow-hidden rounded-8', INK)}>
      {['w-40', 'w-32', 'w-48', 'w-36'].map(name => (
        <span
          key={name}
          className='flex h-24 items-center gap-8 border-b border-border-primary px-8 last:border-b-0'
        >
          <Ln w={name} />
          <span
            className={cn(
              'ml-auto flex h-12 w-40 shrink-0 items-center gap-4 rounded-4 px-4',
              PRIMARY,
            )}
          >
            <span className='size-4 shrink-0 rounded-2 border border-border-strong-primary' />
            <Ln w='w-20' tone='primary' />
          </span>
          <span className='h-12 w-24 shrink-0 rounded-4 border border-border-strong-primary' />
          <Ln w='w-12' tone='faint' />
        </span>
      ))}
    </span>
  ),
  // Unlike Attribute display: the same value leaves the table, in labeled rows and on a card.
  '/patterns/attributes-outside-tables': (
    <span className='flex w-[208px] items-start gap-12'>
      <span className='flex flex-1 flex-col gap-10 pt-4'>
        <span className='flex items-center gap-8'>
          <Ln w='w-24' tone='faint' />
          <span className='w-40'>
            <span
              className={cn('flex h-12 w-40 shrink-0 items-center gap-4 rounded-4 px-4', PRIMARY)}
            >
              <span className='size-4 shrink-0 rounded-2 border border-border-strong-primary' />
              <Ln w='w-20' tone='primary' />
            </span>
          </span>
        </span>
        {['w-36', 'w-28', 'w-40'].map(value => (
          <span key={value} className='flex items-center gap-8'>
            <Ln w='w-24' tone='faint' />
            <Ln w={value} />
          </span>
        ))}
      </span>
      <span className={cn('flex w-[92px] flex-col gap-8 rounded-8 p-8', INK)}>
        <span className='flex items-center justify-between gap-4'>
          <Ln w='w-24' tone='primary' />
        </span>
        <span className={cn('flex h-12 w-40 shrink-0 items-center gap-4 rounded-4 px-4', PRIMARY)}>
          <span className='size-4 shrink-0 rounded-2 border border-border-strong-primary' />
          <Ln w='w-20' tone='primary' />
        </span>
        <span className='flex flex-col gap-4'>
          <Ln w='w-16' tone='faint' />
          <Ln w='w-32' />
        </span>
      </span>
    </span>
  ),
  // One centered card on a background that moves: the rings stand for it.
  '/patterns/auth-page': (
    <span className={cn(FRAME, 'flex items-center justify-center')}>
      <span className={cn('absolute -top-40 -left-40 size-[120px] rounded-full', DASHED)} />
      <span className={cn('absolute -right-24 -bottom-48 size-[112px] rounded-full', DASHED)} />
      <span className={cn('relative flex w-[96px] flex-col gap-6 rounded-8 p-8', INK)}>
        <span className='size-10 self-center rounded-2 border border-text-secondary' />
        <span className='self-center'>
          <Ln w='w-40' />
        </span>
        <span className={cn('flex h-12 items-center px-4', TILE)}>
          <Ln w='w-24' tone='faint' />
        </span>
        <span className={cn('flex h-12 items-center px-4', TILE)}>
          <Ln w='w-16' tone='faint' />
        </span>
        <span className={cn('flex h-12 items-center justify-center rounded-4', PRIMARY)}>
          <Ln w='w-16' tone='primary' />
        </span>
      </span>
    </span>
  ),
};

/**
 * The schematics of the Brand group, keyed by the page's route. Brand is about looks, so the pull
 * to paint is strongest here: the drawings stay outlines all the same. Color keeps one small dot
 * of the orange because the orange is its subject; type keeps its glyphs.
 */
export const BRAND_SCHEMATICS: Record<string, ReactNode> = {
  // About the brand: the whole kit at a glance, mark, color, type, voice.
  '/brand': (
    <span className='grid grid-cols-2 gap-8'>
      <span className={cn('flex h-40 w-[72px] items-center justify-center gap-6', TILE)}>
        <span className={cn('size-12 rounded-2', PRIMARY)} />
        <span className='h-4 w-24 rounded-full bg-text-secondary' />
      </span>
      <span className={cn('flex h-40 w-[72px] items-center justify-center gap-6', TILE)}>
        <span className='flex size-16 items-center justify-center rounded-full border border-border-strong-primary'>
          <span className='size-6 rounded-full bg-[var(--color-w-orange-600)]' />
        </span>
        <span className='size-16 rounded-full border border-border-strong-primary' />
      </span>
      <span
        className={cn(
          'flex h-40 w-[72px] items-center justify-center font-sans-display text-[18px] font-medium text-text-secondary',
          TILE,
        )}
      >
        Ag
      </span>
      <span className={cn('flex h-40 w-[72px] flex-col justify-center gap-6 px-12', TILE)}>
        <Ln w='w-40' />
        <Ln w='w-24' tone='faint' />
      </span>
    </span>
  ),
  // Four principles, one idea above them.
  '/brand/principles': (
    <span className='flex flex-col items-center gap-12'>
      <span className={cn('flex h-24 items-center rounded-full px-12', PRIMARY)}>
        <Ln w='w-48' tone='primary' />
      </span>
      <span className='grid grid-cols-2 gap-8'>
        {['w-40', 'w-32', 'w-48', 'w-36'].map(line => (
          <span key={line} className={cn('flex h-24 w-[88px] items-center gap-6 px-8', TILE)}>
            <span className='size-6 shrink-0 rounded-full border border-text-secondary' />
            <Ln w={line} />
          </span>
        ))}
      </span>
    </span>
  ),
  // The mark and the wordmark inside their clear space.
  '/brand/logo': (
    <span className={cn('flex items-center justify-center rounded-8 p-20', DASHED)}>
      <span className={cn('flex items-center gap-8 rounded-4 px-12 py-8', INK)}>
        <span className={cn('h-16 w-20 -skew-x-12 rounded-2', PRIMARY)} />
        <span className='h-6 w-56 rounded-full bg-text-secondary' />
      </span>
    </span>
  ),
  // One orange among ink and paper: the only color on the sheet, and a small one.
  '/brand/color': (
    <span className='flex items-center gap-12'>
      <span className={cn('flex size-48 items-center justify-center rounded-full', INK)}>
        <span className='size-12 rounded-full bg-[var(--color-w-orange-600)]' />
      </span>
      <span className={cn('flex size-36 items-center justify-center rounded-full', INK)}>
        <span className='size-8 rounded-full bg-text-primary' />
      </span>
      <span className={cn('size-36 rounded-full', INK)} />
      <span className={cn('size-24 rounded-full', DASHED)} />
    </span>
  ),
  // Unlike the Foundations card (the scale): one size, two faces of the family, sans and mono.
  '/brand/typography': (
    <Glyphs
      width={196}
      samples={[
        { x: 0, size: 76, face: 'font-sans-display font-medium', text: 'Aa' },
        { x: 108, size: 76, face: 'font-mono', text: 'Aa' },
      ]}
    />
  ),
  // The devices beside logo, color and type: the dot grid, a character, an icon.
  '/brand/graphic-elements': (
    <span className={ROW}>
      <span className={cn('grid size-48 grid-cols-4 place-items-center rounded-8 p-8', INK)}>
        {Array.from({ length: 16 }, (_, dot) => (
          <span key={dot} className='size-2 rounded-full bg-text-secondary' />
        ))}
      </span>
      <Face className={cn('size-48 gap-8 rounded-[16px] [&>span]:h-12 [&>span]:w-4', PRIMARY)} />
      <span
        className={cn(
          'flex size-48 items-center justify-center rounded-8 text-text-secondary',
          INK,
        )}
      >
        <Globe size='sm' />
      </span>
    </span>
  ),
  // One thing moving along a track: it starts fast and settles, so the traces crowd at the end.
  '/brand/motion': (
    <span className='relative flex h-36 w-[184px] items-center'>
      <span className='absolute inset-x-0 top-1/2 border-t border-dashed border-border-strong-primary' />
      {['left-0', 'left-[72px]', 'left-[116px]', 'left-[140px]'].map(position => (
        <span
          key={position}
          className={cn('absolute size-24 rounded-full bg-bg-surface-1', DASHED, position)}
        />
      ))}
      <span className='absolute right-0 size-24 rounded-full bg-bg-surface-1'>
        <span className={cn('block size-full rounded-full', PRIMARY)} />
      </span>
    </span>
  ),
  // What is said, and under it the dial the tone moves along.
  '/brand/voice-and-tone': (
    <span className='flex w-[160px] flex-col gap-12'>
      <span className={cn('flex flex-col gap-6 rounded-8 rounded-bl-2 p-12', INK)}>
        <Ln w='w-full' />
        <Ln w='w-64' tone='faint' />
      </span>
      <span className='relative flex h-12 items-center justify-between px-2'>
        <span className='absolute inset-x-0 top-1/2 border-t border-border-strong-primary' />
        <span className='relative size-6 rounded-full border border-border-strong-primary bg-bg-surface-1' />
        <span className='relative size-12 rounded-full bg-bg-surface-1'>
          <span className={cn('block size-full rounded-full', PRIMARY)} />
        </span>
        <span className='relative size-6 rounded-full border border-border-strong-primary bg-bg-surface-1' />
      </span>
    </span>
  ),
  // A paragraph with one phrase marked: the mechanics of a sentence.
  '/brand/writing-style': (
    <span className='flex w-[168px] flex-col gap-10'>
      <span className='h-4 w-[72px] rounded-full bg-text-secondary' />
      <Ln w='w-full' tone='faint' />
      <span className='flex items-center gap-6'>
        <Ln w='w-32' tone='faint' />
        <span className={cn('flex h-12 items-center rounded-2 px-4', PRIMARY)}>
          <Ln w='w-40' tone='primary' />
        </span>
        <Ln w='w-48' tone='faint' />
      </span>
      <Ln w='w-[120px]' tone='faint' />
    </span>
  ),
  // A glossary: a term and what it means, row after row.
  '/brand/naming': (
    <span className={cn('flex w-[184px] flex-col overflow-hidden rounded-8', INK)}>
      {[
        { term: 'w-32', meaning: 'w-[88px]' },
        { term: 'w-24', meaning: 'w-64' },
        { term: 'w-40', meaning: 'w-[72px]' },
      ].map((row, index) => (
        <span
          key={row.term}
          className='flex h-24 items-center gap-12 border-b border-border-primary px-12 last:border-b-0'
        >
          <span className='flex w-48 shrink-0'>
            {index === 0 ? (
              <span className={cn('flex h-12 items-center rounded-2 px-4', PRIMARY)}>
                <Ln w={row.term} tone='primary' />
              </span>
            ) : (
              <Ln w={row.term} />
            )}
          </span>
          <Ln w={row.meaning} tone='faint' />
        </span>
      ))}
    </span>
  ),
  // The brand as a page an agent reads.
  '/brand/for-agents': (
    <span className={cn(ROW, 'gap-12 text-text-secondary')}>
      <span className={cn('flex h-[64px] w-48 flex-col gap-6 rounded-4 p-8', INK)}>
        <span className={MARK}>#</span>
        <Ln w='w-full' tone='faint' />
        <Ln w='w-24' tone='faint' />
      </span>
      <ChevronRight size='xs' />
      <Face className={cn('size-48 gap-8 rounded-[16px] [&>span]:h-12 [&>span]:w-4', PRIMARY)} />
    </span>
  ),
};

/**
 * The one picture of the Docs tab. Its pages are instructions with nothing of their own to show,
 * so every card wears the same mark on a low panel: a document in the style of the landing's
 * door marks, a dashed outline with a light fill. It is drawn here as one contour, because a
 * library icon is an outlined shape and dashes on both of its edges turn to noise.
 */
export const DOC_MARK: ReactNode = (
  <svg
    width={50}
    height={62}
    viewBox='0 0 50 62'
    fill='none'
    className='text-text-secondary [stroke-linecap:round] [stroke-linejoin:round]'
  >
    <path
      d='M7 1h23l15 15v39a6 6 0 0 1-6 6H7a6 6 0 0 1-6-6V7a6 6 0 0 1 6-6Z'
      className='[fill:var(--color-states-primary-pressed)] [stroke:currentColor] [stroke-dasharray:4_3]'
    />
    <path d='M30 1v9a6 6 0 0 0 6 6h9' className='[stroke:currentColor] [stroke-dasharray:4_3]' />
    <path d='M11 29h20M11 39h28M11 49h16' className='[stroke:var(--color-border-strong-primary)]' />
  </svg>
);

/** The sections of the Docs tab. */
export const DOC_ROUTE = /^\/(get-started|guides|ai)\//;
