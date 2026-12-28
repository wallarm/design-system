// The DS Progress has no unit, a11y or e2e test, so this suite pins the recon §2 value table (Zag
// semantics, R123) on the lab twin, plus type and export parity and look parity with the DS. The
// twin is built on the behaviors `progress` primitive, which clamps: the out-of-range rows (OB-3,
// OB-4, OB-7) read the nearest bound now, recorded in API.md and MIGRATION.md.
import { type CSSProperties, createRef, type MouseEventHandler, type Ref } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';

import * as DsIndex from '../../../components/Progress';
import * as DsStories from '../../../components/Progress/Progress.stories';
import { ofType } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Assignable, Equals, HasKey } from '../../testing/typeEquals';
import type { ProgressColor, ProgressProps, ProgressSize } from './index';
import * as LabIndex from './index';
import { Progress } from './index';
import * as LabStories from './Progress.stories';

const RANGE_WIDTH =
  'w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]';

const parts = () => {
  const root = screen.getByTestId('p');
  // The parts carry no test id (the DS Progress sets none): reach them by role and position.
  const track = within(root).getByRole('progressbar');
  const range = ofType(track.firstElementChild, HTMLElement, 'the range');
  const label = track.nextElementSibling;
  if (label) expect(label.getAttribute('data-slot')).toBe('progress-value');
  return { root, track, range, label };
};

interface Row {
  name: string;
  // `value` is required in the type; the 'no value' row checks the runtime midpoint (OB-5).
  props: Omit<ProgressProps, 'value'> & { value?: number | null };
  state: 'loading' | 'complete' | 'indeterminate';
  dataValue: string | null;
  valueNow: string | null;
  min: string;
  max: string;
  text: string;
  width: string;
}

// A row's props as an untyped caller passes them: the 'no value' row has no `value` at all.
const untyped = ({ value, ...rest }: Row['props']): ProgressProps => {
  const props: ProgressProps = { ...rest, value: value ?? null };
  if (value === undefined) Reflect.deleteProperty(props, 'value');
  return props;
};

// Recon §2 "Edge cases": the Ark/DS result per input.
const ROWS: Row[] = [
  {
    name: 'no value → midValue 50%',
    props: {},
    state: 'loading',
    dataValue: '50',
    valueNow: '50',
    min: '0',
    max: '100',
    text: '50%',
    width: '50%',
  },
  {
    name: '0',
    props: { value: 0 },
    state: 'loading',
    dataValue: '0',
    valueNow: '0',
    min: '0',
    max: '100',
    text: '0%',
    width: '0%',
  },
  {
    name: '100 → complete',
    props: { value: 100 },
    state: 'complete',
    dataValue: '100',
    valueNow: '100',
    min: '0',
    max: '100',
    text: '100%',
    width: '100%',
  },
  {
    name: '99.995 → loading, rounds to 100%',
    props: { value: 99.995 },
    state: 'loading',
    dataValue: '99.995',
    valueNow: '99.995',
    min: '0',
    max: '100',
    text: '100%',
    width: '99.995%',
  },
  {
    name: '30 in [20, 40]',
    props: { value: 30, min: 20, max: 40 },
    state: 'loading',
    dataValue: '30',
    valueNow: '30',
    min: '20',
    max: '40',
    text: '50%',
    width: '50%',
  },
  {
    name: 'min == max → complete, 100% (OB-3 fixed)',
    props: { value: 20, min: 20, max: 20 },
    state: 'complete',
    dataValue: '20',
    valueNow: '20',
    min: '20',
    max: '20',
    text: '100%',
    width: '100%',
  },
  {
    name: '150 → clamped to 100, complete, no throw (OB-1 not copied, OB-4 fixed)',
    props: { value: 150 },
    state: 'complete',
    dataValue: '150',
    valueNow: '100',
    min: '0',
    max: '100',
    text: '100%',
    width: '100%',
  },
  {
    name: '-5 → clamped to 0, no throw (OB-1 not copied, OB-4 fixed)',
    props: { value: -5 },
    state: 'loading',
    dataValue: '-5',
    valueNow: '0',
    min: '0',
    max: '100',
    text: '0%',
    width: '0%',
  },
  {
    name: 'NaN → 0, no data-value (OB-7 fixed)',
    props: { value: Number.NaN },
    state: 'loading',
    dataValue: null,
    valueNow: '0',
    min: '0',
    max: '100',
    text: '0%',
    width: '0%',
  },
];

describe('value model (recon §2, R123)', () => {
  afterEach(() => {
    rs.restoreAllMocks();
  });

  for (const row of ROWS) {
    it(row.name, () => {
      const error = rs.spyOn(console, 'error');
      expect(() =>
        render(<Progress {...untyped(row.props)} showValue data-testid='p' />),
      ).not.toThrow();
      const { root, track, range, label } = parts();
      for (const el of [root, track, range]) {
        expect(el.getAttribute('data-state')).toBe(row.state);
        expect(el.getAttribute('data-orientation')).toBe('horizontal');
      }
      expect(root.getAttribute('data-value')).toBe(row.dataValue);
      expect(track.getAttribute('role')).toBe('progressbar');
      expect(track.getAttribute('aria-label')).toBe(row.text);
      expect(track.getAttribute('aria-valuemin')).toBe(row.min);
      expect(track.getAttribute('aria-valuemax')).toBe(row.max);
      expect(track.getAttribute('aria-valuenow')).toBe(row.valueNow);
      expect(track.hasAttribute('aria-valuetext')).toBe(false);
      expect(label?.textContent).toBe(row.text);
      expect(range.style.width).toBe(row.width);
      expect(track.style.getPropertyValue('--progress-value')).toBe(row.width);
      // No React "Received NaN for …" warning.
      expect(error).not.toHaveBeenCalled();
    });
  }

  it('updates the width with the value', () => {
    const { rerender } = render(<Progress value={70} data-testid='p' />);
    expect(parts().range.style.width).toBe('70%');
    rerender(<Progress value={10} data-testid='p' />);
    expect(parts().range.style.width).toBe('10%');
    rerender(<Progress value={null} data-testid='p' />);
    expect(parts().range.style.width).toBe('');
    expect(parts().track.style.getPropertyValue('--progress-value')).toBe('');
    rerender(<Progress value={40} data-testid='p' />);
    expect(parts().range.style.width).toBe('40%');
  });
});

describe('indeterminate', () => {
  it('drops the value, names the bar "loading..." and keeps an empty label', () => {
    render(<Progress value={null} showValue data-testid='p' />);
    const { root, track, range, label } = parts();
    for (const el of [root, track, range]) {
      expect(el.getAttribute('data-state')).toBe('indeterminate');
    }
    expect(root.hasAttribute('data-value')).toBe(false);
    expect(track.getAttribute('aria-label')).toBe('loading...');
    expect(track.hasAttribute('aria-valuenow')).toBe(false);
    expect(track.getAttribute('aria-valuemin')).toBe('0');
    expect(track.getAttribute('aria-valuemax')).toBe('100');
    expect(range.style.width).toBe('');
    expect(label?.textContent).toBe('');
    expect(label?.getAttribute('aria-live')).toBe('polite');
    expect(screen.getByRole('progressbar', { name: 'loading...' })).toBe(track);
  });

  it('draws the sweep from lab classes on the range', () => {
    render(<Progress value={null} data-testid='p' />);
    for (const token of RANGE_WIDTH.split(' ')) expect(parts().range).toHaveClass(token);
  });
});

describe('DOM', () => {
  it('puts the label next to the track, outside the progressbar', () => {
    render(<Progress value={70} showValue data-testid='p' />);
    const { root, track, label } = parts();
    expect(label?.parentElement).toBe(root);
    expect(track.contains(label)).toBe(false);
    expect(label?.tagName).toBe('SPAN');
    expect(screen.getByRole('progressbar', { name: '70%' })).toBe(track);
  });

  it('renders no label without showValue', () => {
    render(<Progress value={70} data-testid='p' />);
    expect(parts().label).toBeNull();
  });

  it('puts className, data-testid and ref on the root only', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Progress value={70} showValue className='flex-1' data-testid='p' ref={ref} />);
    const { root, track, range, label } = parts();
    expect(ref.current).toBe(root);
    expect(root.getAttribute('data-slot')).toBe('progress');
    expect(root).toHaveClass('flex', 'items-center', 'gap-8', 'min-w-118', 'w-full', 'flex-1');
    for (const el of [track, range, label]) expect(el?.hasAttribute('data-testid')).toBe(false);
  });

  it('forwards the rest props to the progressbar', () => {
    const onClick = rs.fn();
    render(
      <Progress
        value={70}
        data-testid='p'
        id='upload'
        title='Upload'
        data-analytics-id='upload-progress'
        aria-describedby='hint'
        onClick={onClick}
        className='flex-1'
        style={{ marginTop: 4 }}
      />,
    );
    const { root, track } = parts();
    expect(track.id).toBe('upload');
    expect(track.title).toBe('Upload');
    expect(track.getAttribute('data-analytics-id')).toBe('upload-progress');
    expect(track.getAttribute('aria-describedby')).toBe('hint');
    for (const name of ['id', 'title', 'data-analytics-id', 'aria-describedby']) {
      expect(root.hasAttribute(name)).toBe(false);
    }
    expect(root).toHaveClass('flex-1');
    expect(root.style.marginTop).toBe('4px');
    expect(track.style.marginTop).toBe('');
    track.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps role and aria-value* on the track even when passed at runtime', () => {
    // An untyped caller: the props' type has no role or aria-valuenow.
    const forced: ProgressProps = { value: 70 };
    Reflect.set(forced, 'role', 'img');
    Reflect.set(forced, 'aria-valuenow', 1);
    render(<Progress {...forced} data-testid='p' />);
    const { track } = parts();
    expect(track.getAttribute('role')).toBe('progressbar');
    expect(track.getAttribute('aria-valuenow')).toBe('70');
  });
});

describe('accessible name and valuetext', () => {
  it('no name: the value text names it, no aria-valuetext', () => {
    render(<Progress value={70} data-testid='p' />);
    const { track } = parts();
    expect(track.getAttribute('aria-label')).toBe('70%');
    expect(track.hasAttribute('aria-valuetext')).toBe(false);
  });

  it('aria-label: the author label, the value text as aria-valuetext', () => {
    render(<Progress value={70} aria-label='Upload' data-testid='p' />);
    const { track } = parts();
    expect(track.getAttribute('aria-label')).toBe('Upload');
    expect(track.getAttribute('aria-valuetext')).toBe('70%');
    expect(screen.getByRole('progressbar', { name: 'Upload' })).toBe(track);
  });

  it('aria-labelledby: no aria-label, the value text as aria-valuetext', () => {
    render(
      <>
        <span id='disk'>Data disk</span>
        <Progress value={70} aria-labelledby='disk' data-testid='p' />
      </>,
    );
    const { track } = parts();
    expect(track.hasAttribute('aria-label')).toBe(false);
    expect(track.getAttribute('aria-labelledby')).toBe('disk');
    expect(track.getAttribute('aria-valuetext')).toBe('70%');
    expect(screen.getByRole('progressbar', { name: 'Data disk' })).toBe(track);
  });

  it('indeterminate and named: no aria-valuetext', () => {
    render(<Progress value={null} aria-label='Upload' data-testid='p' />);
    const { track } = parts();
    expect(track.getAttribute('aria-label')).toBe('Upload');
    expect(track.hasAttribute('aria-valuetext')).toBe(false);
  });

  it('the author aria-valuetext wins', () => {
    render(
      <Progress
        value={3}
        max={10}
        aria-label='Upload'
        aria-valuetext='3 of 10 files'
        data-testid='p'
      />,
    );
    expect(parts().track.getAttribute('aria-valuetext')).toBe('3 of 10 files');
  });

  it('adds no Zag markup', () => {
    render(<Progress value={70} showValue data-testid='p' />);
    const { root } = parts();
    for (const el of [root, ...root.querySelectorAll('*')]) {
      for (const name of ['id', 'dir', 'data-scope', 'data-part', 'data-max']) {
        expect(el.hasAttribute(name)).toBe(false);
      }
    }
  });
});

describe('look parity with components/Progress', () => {
  const opts = {
    labOnlyClasses: { 'progress-range': RANGE_WIDTH },
    aliases: { 'progress-label': 'progress-value' },
  };

  for (const size of ['xs', 'sm', 'md', 'lg'] as const) {
    it(`size ${size}`, async () => {
      expect(
        await lookParity(
          <Progress value={40} size={size} showValue />,
          <DsIndex.Progress value={40} size={size} showLabel />,
          opts,
        ),
      ).toBe('');
    });
  }

  for (const color of ['brand', 'red', 'stone'] as const) {
    it(`color ${color}`, async () => {
      expect(
        await lookParity(
          <Progress value={100} color={color} className='flex-1' />,
          <DsIndex.Progress value={100} color={color} className='flex-1' />,
          opts,
        ),
      ).toBe('');
    });
  }

  it('indeterminate', async () => {
    expect(
      await lookParity(
        <Progress value={null} showValue />,
        <DsIndex.Progress value={null} showLabel />,
        opts,
      ),
    ).toBe('');
  });
});

describe('Public API (spec §3.4, R140)', () => {
  it('has a lab story for every DS story, plus Values and Named', () => {
    const { Values, Named, ...stories } = LabStories;
    expect(Values).toBeDefined();
    expect(Named).toBeDefined();
    expect(Object.keys(stories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS value names minus ProgressColorEnum', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(
      Object.keys(DsIndex)
        .filter(name => name !== 'ProgressColorEnum')
        .sort(),
    );
  });

  it('renames showLabel, requires value and omits the fixed progressbar attributes', () => {
    type DsProps = DsIndex.ProgressProps;
    type Added = Exclude<keyof ProgressProps, keyof DsProps>;
    type Sample = 'id' | 'title' | 'style' | 'aria-label' | 'onClick';
    type Unchanged = 'min' | 'max' | 'size' | 'color' | 'className' | 'ref' | 'data-testid';
    type Pins = [
      Equals<ProgressProps['showValue'], boolean | undefined>,
      Equals<ProgressProps['value'], number | null>,
      Equals<
        Extract<
          keyof ProgressProps,
          'role' | 'aria-valuenow' | 'aria-valuemin' | 'aria-valuemax' | 'showLabel' | 'children'
        >,
        never
      >,
      Equals<Pick<ProgressProps, Unchanged>, Pick<DsProps, Unchanged>>,
      Equals<ProgressColor, DsIndex.ProgressColor>,
      Equals<ProgressSize, 'xs' | 'sm' | 'md' | 'lg'>,
      // The added div props, a representative set (R120): new keys, each with the div type.
      Equals<Extract<Added, Sample>, Sample>,
      Equals<ProgressProps['id'], string | undefined>,
      Equals<ProgressProps['title'], string | undefined>,
      Equals<ProgressProps['style'], CSSProperties | undefined>,
      Equals<ProgressProps['aria-label'], string | undefined>,
      Equals<ProgressProps['onClick'], MouseEventHandler<HTMLDivElement> | undefined>,
      Equals<ProgressProps['ref'], Ref<HTMLDivElement> | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
    // showLabel is now showValue
    const renamed: HasKey<ProgressProps, 'showLabel'> = false;
    // value is required
    const missing: Assignable<Record<never, never>, ProgressProps> = false;
    expect([renamed, missing]).toEqual([false, false]);
  });
});
