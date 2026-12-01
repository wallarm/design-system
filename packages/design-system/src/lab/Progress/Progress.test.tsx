// The DS Progress has no unit, a11y or e2e test, so this suite pins the recon §2 value table (Zag
// semantics, R123) on the lab twin, plus type and export parity and look parity with the DS.
import {
  type AriaRole,
  type CSSProperties,
  createRef,
  type MouseEventHandler,
  type Ref,
} from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';
import * as DsIndex from '../../components/Progress';
import * as DsStories from '../../components/Progress/Progress.stories';
import { lookParity } from '../testing/lookParity';
import type { Equals } from '../testing/typeEquals';
import type { ProgressColor, ProgressProps } from './index';
import * as LabIndex from './index';
import { Progress } from './index';
import * as LabStories from './Progress.stories';

const RANGE_WIDTH =
  'w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]';

const parts = () => {
  const root = screen.getByTestId('p');
  // The parts carry no test id (the DS Progress sets none): reach them by role and position.
  const track = within(root).getByRole('progressbar');
  const range = track.firstElementChild as HTMLElement;
  const label = track.nextElementSibling;
  return { root, track, range, label };
};

interface Row {
  name: string;
  props: ProgressProps;
  state: 'loading' | 'complete' | 'indeterminate';
  dataValue: string | null;
  valueNow: string | null;
  min: string;
  max: string;
  text: string;
  width: string;
}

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
    name: 'min == max → complete, NaN%',
    props: { value: 20, min: 20, max: 20 },
    state: 'complete',
    dataValue: '20',
    valueNow: '20',
    min: '20',
    max: '20',
    text: 'NaN%',
    width: 'NaN%',
  },
  {
    name: '150 → loading, unclamped, no throw (OB-1 not copied)',
    props: { value: 150 },
    state: 'loading',
    dataValue: '150',
    valueNow: '150',
    min: '0',
    max: '100',
    text: '150%',
    width: '150%',
  },
  {
    name: '-5 → unclamped, no throw (OB-1 not copied)',
    props: { value: -5 },
    state: 'loading',
    dataValue: '-5',
    valueNow: '-5',
    min: '0',
    max: '100',
    text: '-5%',
    width: '-5%',
  },
  {
    name: 'NaN → loading at -1%, no data-value (OB-7 not copied)',
    props: { value: Number.NaN },
    state: 'loading',
    dataValue: null,
    valueNow: 'NaN',
    min: '0',
    max: '100',
    text: '-1%',
    width: '-1%',
  },
];

describe('value model (recon §2, R123)', () => {
  afterEach(() => {
    rs.restoreAllMocks();
  });

  for (const row of ROWS) {
    it(row.name, () => {
      const error = rs.spyOn(console, 'error');
      expect(() => render(<Progress {...row.props} showLabel data-testid='p' />)).not.toThrow();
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
      expect(range.style.getPropertyValue('--progress-value')).toBe(row.width);
      // No React "Received NaN for …" warning.
      expect(error).not.toHaveBeenCalled();
    });
  }

  it('updates --progress-value with the value', () => {
    const { rerender } = render(<Progress value={70} data-testid='p' />);
    expect(parts().range.style.getPropertyValue('--progress-value')).toBe('70%');
    rerender(<Progress value={10} data-testid='p' />);
    expect(parts().range.style.getPropertyValue('--progress-value')).toBe('10%');
    rerender(<Progress value={null} data-testid='p' />);
    expect(parts().range.style.getPropertyValue('--progress-value')).toBe('');
    rerender(<Progress value={40} data-testid='p' />);
    expect(parts().range.style.getPropertyValue('--progress-value')).toBe('40%');
  });
});

describe('indeterminate', () => {
  it('drops the value, names the bar "loading..." and keeps an empty label', () => {
    render(<Progress value={null} showLabel data-testid='p' />);
    const { root, track, range, label } = parts();
    for (const el of [root, track, range])
      expect(el.getAttribute('data-state')).toBe('indeterminate');
    expect(root.hasAttribute('data-value')).toBe(false);
    expect(track.getAttribute('aria-label')).toBe('loading...');
    expect(track.hasAttribute('aria-valuenow')).toBe(false);
    expect(track.getAttribute('aria-valuemin')).toBe('0');
    expect(track.getAttribute('aria-valuemax')).toBe('100');
    expect(range.style.getPropertyValue('--progress-value')).toBe('');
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
    render(<Progress value={70} showLabel data-testid='p' />);
    const { root, track, label } = parts();
    expect(label?.parentElement).toBe(root);
    expect(track.contains(label)).toBe(false);
    expect(label?.tagName).toBe('SPAN');
    expect(screen.getByRole('progressbar', { name: '70%' })).toBe(track);
  });

  it('renders no label without showLabel', () => {
    render(<Progress value={70} data-testid='p' />);
    expect(parts().label).toBeNull();
  });

  it('puts className, data-testid and ref on the root only', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Progress value={70} showLabel className='flex-1' data-testid='p' ref={ref} />);
    const { root, track, range, label } = parts();
    expect(ref.current).toBe(root);
    expect(root.getAttribute('data-slot')).toBe('progress');
    expect(root).toHaveClass('flex', 'items-center', 'gap-8', 'min-w-118', 'w-full', 'flex-1');
    for (const el of [track, range, label]) expect(el?.hasAttribute('data-testid')).toBe(false);
  });

  it('forwards the rest props to the root (new, R120)', () => {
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
      />,
    );
    const { root } = parts();
    expect(root.id).toBe('upload');
    expect(root.title).toBe('Upload');
    expect(root.getAttribute('data-analytics-id')).toBe('upload-progress');
    expect(root.getAttribute('aria-describedby')).toBe('hint');
    root.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('adds no Zag markup', () => {
    render(<Progress value={70} showLabel data-testid='p' />);
    const { root } = parts();
    for (const el of [root, ...root.querySelectorAll('*')])
      for (const name of ['id', 'dir', 'data-scope', 'data-part', 'data-max'])
        expect(el.hasAttribute(name)).toBe(false);
  });
});

describe('look parity with components/Progress', () => {
  const opts = { labOnlyClasses: { 'progress-range': RANGE_WIDTH } };

  for (const size of ['xs', 'sm', 'md', 'lg'] as const)
    it(`size ${size}`, async () => {
      expect(
        await lookParity(
          <Progress value={40} size={size} showLabel />,
          <DsIndex.Progress value={40} size={size} showLabel />,
          opts,
        ),
      ).toBe('');
    });

  for (const color of ['brand', 'red', 'stone'] as const)
    it(`color ${color}`, async () => {
      expect(
        await lookParity(
          <Progress value={100} color={color} className='flex-1' />,
          <DsIndex.Progress value={100} color={color} className='flex-1' />,
          opts,
        ),
      ).toBe('');
    });

  it('indeterminate', async () => {
    expect(
      await lookParity(
        <Progress value={null} showLabel />,
        <DsIndex.Progress value={null} showLabel />,
        opts,
      ),
    ).toBe('');
  });
});

describe('Public API parity with components/Progress', () => {
  it('has a lab story for every DS story, plus the probe-only Values', () => {
    const { Values, ...stories } = LabStories;
    expect(Values).toBeDefined();
    expect(Object.keys(stories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('keeps the DS props and adds the div props', () => {
    type DsProps = DsIndex.ProgressProps;
    type Added = Exclude<keyof ProgressProps, keyof DsProps>;
    type Sample = 'id' | 'title' | 'role' | 'style' | 'aria-label' | 'onClick';
    type Pins = [
      Equals<Pick<ProgressProps, keyof DsProps>, DsProps>,
      Equals<ProgressColor, DsIndex.ProgressColor>,
      // The added div props, a representative set (R120): new keys, each with the div type.
      Equals<Extract<Added, Sample>, Sample>,
      Equals<ProgressProps['id'], string | undefined>,
      Equals<ProgressProps['title'], string | undefined>,
      Equals<ProgressProps['role'], AriaRole | undefined>,
      Equals<ProgressProps['style'], CSSProperties | undefined>,
      Equals<ProgressProps['aria-label'], string | undefined>,
      Equals<ProgressProps['onClick'], MouseEventHandler<HTMLDivElement> | undefined>,
      Equals<ProgressProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<'children' extends keyof ProgressProps ? true : false, false>,
    ];
    const pins: Pins = [true, true, true, true, true, true, true, true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);
    // The DS props fit the lab props as they are.
    const ds: DsProps = { value: null, size: 'lg', color: 'red', showLabel: true };
    const lab: ProgressProps = ds;
    expect(lab.size).toBe('lg');
  });
});
