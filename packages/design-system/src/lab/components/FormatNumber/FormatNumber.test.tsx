// The lab FormatNumber against DS FormatNumber: every components/FormatNumber/FormatNumber.test.tsx
// case (the tooltip asserted by hovering it, not by Ark's `data-part='trigger'`), the DOM against
// the DS for every value family, the public API and lookParity against the DS stories. The DS
// FormatNumber.e2e.ts has only screenshot tests: lookParity stands in for them.
import type { ReactElement } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import {
  FormatNumber as DsFormatNumber,
  type FormatNumberProps as DsFormatNumberProps,
} from '../../../components/FormatNumber';
import * as DsStories from '../../../components/FormatNumber/FormatNumber.stories';
import { defined } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabStories from './FormatNumber.stories';
import * as LabIndex from './index';
import { FormatNumber, type FormatNumberProps } from './index';

const mouse = { pointerType: 'mouse' };

// Replaces DS `toHaveAttribute('data-part', 'trigger')` (Ark markup): hover and read the tooltip.
const tooltipOn = (el: HTMLElement): HTMLElement | null => {
  fireEvent.pointerMove(el, mouse);
  act(() => rs.advanceTimersByTime(400));
  return screen.queryByRole('tooltip');
};

describe('DS FormatNumber.test.tsx cases', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  describe('FormatNumber compact notation', () => {
    it('renders a tooltip trigger for abbreviated values', () => {
      render(<FormatNumber value={12_042} data-testid='num' />);
      const tooltip = tooltipOn(screen.getByTestId('num'));
      expect(tooltip).toHaveTextContent('12,042');
      expect(screen.getByTestId('num')).toHaveAttribute('aria-describedby', tooltip?.id);
    });

    it('renders no tooltip for small values', () => {
      render(<FormatNumber value={42} data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toBe(null);
    });
  });

  describe('FormatNumber standard notation', () => {
    it('renders no tooltip for standard notation', () => {
      render(<FormatNumber value={12_042} notation='standard' data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toBe(null);
    });

    it('displays the full formatted number', () => {
      render(<FormatNumber value={12_042} notation='standard' data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('12,042');
    });
  });

  describe('FormatNumber null/undefined', () => {
    it('renders em dash for null', () => {
      render(<FormatNumber value={null} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('—');
    });

    it('renders em dash for undefined', () => {
      render(<FormatNumber value={undefined} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('—');
    });

    it('wraps null in a tooltip', () => {
      render(<FormatNumber value={null} data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toHaveTextContent('No data');
    });
  });

  describe('FormatNumber special values', () => {
    it('renders em dash for NaN', () => {
      render(<FormatNumber value={Number.NaN} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('—');
    });

    it('renders em dash for Infinity', () => {
      render(<FormatNumber value={Number.POSITIVE_INFINITY} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('—');
    });

    it('renders no tooltip for NaN', () => {
      render(<FormatNumber value={Number.NaN} data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toBe(null);
    });
  });

  describe('FormatNumber aria-label', () => {
    it('sets aria-label with full value for abbreviated decimal', () => {
      render(<FormatNumber value={12_042} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveAttribute('aria-label', '12,042');
    });

    it('sets aria-label with unit for abbreviated decimal', () => {
      render(<FormatNumber value={12_042} unit='requests' data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveAttribute(
        'aria-label',
        expect.stringContaining('requests'),
      );
    });

    it('sets aria-label for abbreviated bytes', () => {
      render(<FormatNumber value={12_700_000} type='byte' data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveAttribute('aria-label', '12,700,000 bytes');
    });
  });

  describe('FormatNumber data-slot', () => {
    it('has data-slot="format-number"', () => {
      render(<FormatNumber value={42} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveAttribute('data-slot', 'format-number');
    });
  });

  describe('FormatNumber percent', () => {
    it('displays percentage value', () => {
      render(<FormatNumber value={50} type='percent' data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('50%');
    });

    it('renders no tooltip for percent', () => {
      render(<FormatNumber value={50} type='percent' data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toBe(null);
    });
  });

  describe('FormatNumber byte', () => {
    it('renders tooltip for abbreviated byte values', () => {
      render(<FormatNumber value={12_700_000} type='byte' data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toHaveTextContent('12,700,000 bytes');
    });

    it('renders no tooltip for small byte values', () => {
      render(<FormatNumber value={512} type='byte' data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toBe(null);
    });

    it('renders full bytes string in standard notation', () => {
      render(<FormatNumber value={12_700_000} type='byte' notation='standard' data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('12,700,000 bytes');
    });
  });

  describe('FormatNumber tooltip={false}', () => {
    it('renders no tooltip for abbreviated decimal values', () => {
      render(<FormatNumber value={12_042} tooltip={false} data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toBe(null);
    });

    it('still displays abbreviated text', () => {
      render(<FormatNumber value={12_042} tooltip={false} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('12k');
    });

    it('preserves aria-label for accessibility', () => {
      render(<FormatNumber value={12_042} tooltip={false} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveAttribute('aria-label', '12,042');
    });

    it('renders no tooltip for abbreviated byte values', () => {
      render(<FormatNumber value={12_700_000} type='byte' tooltip={false} data-testid='num' />);
      expect(tooltipOn(screen.getByTestId('num'))).toBe(null);
    });

    it('displays abbreviated byte text without tooltip', () => {
      render(<FormatNumber value={12_700_000} type='byte' tooltip={false} data-testid='num' />);
      expect(screen.getByTestId('num')).toHaveTextContent('12.7 MB');
    });
  });

  describe('FormatNumber typography', () => {
    it('renders no <p> and no text-sm with typography="inherit"', () => {
      render(<FormatNumber value={1200} typography='inherit' data-testid='n' />);
      const root = screen.getByTestId('n');
      expect(root.querySelector('p')).toBeNull();
      expect(root.querySelector('.text-sm')).toBeNull();
      expect(root).toHaveTextContent('1.2k');
      expect(root).toHaveAttribute('aria-label', '1,200');
    });

    it('keeps the dash secondary colour with typography="inherit"', () => {
      render(<FormatNumber value={null} typography='inherit' data-testid='n' />);
      expect(screen.getByTestId('n').querySelector('p')).toBeNull();
      expect(screen.getByTestId('n').querySelector('.text-text-secondary')).not.toBeNull();
    });

    it('renders no empty class attribute for the non-secondary inherit span', () => {
      render(<FormatNumber value={1200} typography='inherit' data-testid='n' />);
      expect(screen.getByTestId('n').querySelector('span')).not.toHaveAttribute('class');
    });

    it('keeps the default output unchanged', () => {
      render(<FormatNumber value={1200} data-testid='n' />);
      expect(screen.getByTestId('n').querySelector('p.text-sm')).not.toBeNull();
    });
  });
});

describe('DOM equal to DS', () => {
  const cases: [string, FormatNumberProps][] = [
    ['small', { value: 42 }],
    ['compact', { value: 12_042 }],
    ['compact with unit', { value: 12_042, unit: 'requests' }],
    ['compact no tooltip', { value: 12_042, unit: 'requests', tooltip: false }],
    ['standard with unit', { value: 12_042, unit: 'requests', notation: 'standard' }],
    ['negative', { value: -59_614_283 }],
    ['null', { value: null }],
    ['NaN', { value: Number.NaN }],
    ['percent', { value: 0.02, type: 'percent', decimals: 1 }],
    ['byte small', { value: 512, type: 'byte' }],
    ['byte compact', { value: 12_700_000, type: 'byte' }],
    ['byte no tooltip', { value: 12_700_000, type: 'byte', tooltip: false }],
    ['byte standard', { value: 12_700_000, type: 'byte', notation: 'standard' }],
    ['inherit', { value: 1200, typography: 'inherit' }],
    ['inherit null', { value: null, typography: 'inherit' }],
  ];
  // Tag, attributes, classes and text; Ark ids, data-part / data-scope / data-ownedby are Zag markup.
  const shape = (el: Element): string =>
    `<${el.tagName.toLowerCase()} ${[...el.attributes]
      .filter(
        a =>
          !['id', 'data-part', 'data-scope', 'data-state', 'data-ownedby', 'dir'].includes(a.name),
      )
      .map(a => `${a.name}="${a.value}"`)
      .sort()
      .join(' ')}>${[...el.childNodes]
      .map(node => (node instanceof Element ? shape(node) : node.textContent))
      .join('')}</${el.tagName.toLowerCase()}>`;
  it.each(cases)('%s', (_name, props) => {
    const { container, unmount } = render(<FormatNumber data-testid='num' {...props} />);
    const lab = shape(defined(container.firstElementChild));
    unmount();
    const ds = render(<DsFormatNumber data-testid='num' {...props} />);
    expect(lab).toBe(shape(defined(ds.container.firstElementChild)));
  });

  it('ref and data-analytics-id land on the root span, also under the tooltip', () => {
    for (const value of [42, 12_042, null]) {
      let node: HTMLSpanElement | null = null;
      const setNode = (el: HTMLSpanElement | null) => {
        node = el;
      };
      const { unmount } = render(
        <FormatNumber value={value} ref={setNode} data-testid='num' data-analytics-id='NUM' />,
      );
      expect(node).toBe(screen.getByTestId('num'));
      expect(screen.getByTestId('num')).toHaveAttribute('data-analytics-id', 'NUM');
      unmount();
    }
  });
});

// The lab half of each lab story against the DS story; the DS half is hidden before reading.
describe('Look parity (lookParity against the DS stories)', () => {
  const hideDsHalf = async () => {
    document.querySelector('[data-testid="ds"]')?.setAttribute('hidden', '');
  };
  const names = Object.keys(DsStories).filter(key => key !== 'default');
  it.each(names)('%s', async name => {
    const LabStory = storyComponent(LabStories, name);
    const DsStory = storyComponent(DsStories, name);
    const lab: ReactElement = <LabStory />;
    const ds: ReactElement = <DsStory />;
    expect(await lookParity(lab, ds, { prepare: hideDsHalf })).toBe('');
  });
});

describe('Public API (0 prop change)', () => {
  it('has a lab story for every DS story', () => {
    expect(
      Object.keys(LabStories)
        .filter(key => key !== 'default')
        .sort(),
    ).toEqual(
      Object.keys(DsStories)
        .filter(key => key !== 'default')
        .sort(),
    );
  });

  it('exports exactly these value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(['FormatNumber']);
  });

  it('props equal DS (type-level)', () => {
    const pins: [Equals<FormatNumberProps, DsFormatNumberProps>] = [true];
    expect(pins).toEqual([true]);
  });
});
