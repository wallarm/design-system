// The lab FilterInput date menu: DS __tests__/dateValueMenuUtils.test.ts against the lab utils.ts,
// recon consumers.md §1.6 items 1–7 as jsdom rows, the FilterInput.test.tsx:300-317 focus analogue,
// useDateRange, and the public surface (DS index.ts value names).
import { createRef } from 'react';

import { afterAll, beforeAll, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import * as DsIndex from '../../../../../components/FilterInput/FilterInputMenu/FilterInputDateValueMenu';
import { TestIdProvider } from '../../../../../utils/testId';
import { ofType } from '../../../../testing/dom';
import { useDateRange } from './hooks';
import * as LabIndex from './index';
import { FilterInputDateValueMenu, type FilterInputDateValueMenuProps } from './index';
import { tryParseDateValue } from './utils';

describe('tryParseDateValue (DS dateValueMenuUtils.test.ts)', () => {
  it('returns undefined for undefined, an empty string and a short (preset-like) string', () => {
    expect(tryParseDateValue(undefined)).toBeUndefined();
    expect(tryParseDateValue('')).toBeUndefined();
    expect(tryParseDateValue('7d')).toBeUndefined();
  });

  it('keeps an ISO date (the round trip of DS dateValueToIso)', () => {
    expect(tryParseDateValue('2026-03-15')).toBe('2026-03-15');
    expect(tryParseDateValue('2026-01-03')).toBe('2026-01-03');
  });

  it('parses a locale date string', () => {
    expect(tryParseDateValue('Mar 15, 2026')).toBe('2026-03-15');
  });

  it('returns undefined for an invalid date', () => {
    expect(tryParseDateValue('not a date at all')).toBeUndefined();
  });

  describe('under TZ=America/New_York (recon consumers.md §1.2, V8)', () => {
    let zone: string | undefined;
    beforeAll(() => {
      zone = process.env.TZ;
      process.env.TZ = 'America/New_York';
    });
    afterAll(() => {
      process.env.TZ = zone;
    });

    it('an impossible ISO day rolls over through the native fallback, as DS', () => {
      expect(tryParseDateValue('2026-02-30')).toBe('2026-03-01');
      expect(tryParseDateValue('2026-13-01')).toBeUndefined();
      expect(tryParseDateValue('Mar 6, 2026')).toBe('2026-03-06');
    });
  });
});

describe('useDateRange (DS hooks.ts)', () => {
  it('stores the first value and returns the pair on the second; reset starts over', () => {
    const { result } = renderHook(() => useDateRange());
    expect(result.current.currentIndex).toBe(0);
    let pair: [string, string] | null = null;
    act(() => {
      pair = result.current.selectValue('2026-03-01');
    });
    expect(pair).toBe(null);
    expect(result.current.fromValue).toBe('2026-03-01');
    expect(result.current.currentIndex).toBe(1);
    act(() => {
      pair = result.current.selectValue('2026-03-05');
    });
    expect(pair).toEqual(['2026-03-01', '2026-03-05']);
    expect(result.current.fromValue).toBe(null);
    act(() => {
      result.current.selectValue('2026-04-01');
      result.current.reset();
    });
    expect(result.current.currentIndex).toBe(0);
  });

  it('two selections in one tick complete the pair (the ref, not the stale state)', () => {
    const { result } = renderHook(() => useDateRange());
    let pair: [string, string] | null = null;
    act(() => {
      result.current.selectValue('2026-03-01');
      pair = result.current.selectValue('2026-03-02');
    });
    expect(pair).toEqual(['2026-03-01', '2026-03-02']);
  });
});

const Menu = (props: Partial<FilterInputDateValueMenuProps>) => (
  <TestIdProvider value='m'>
    <FilterInputDateValueMenu open onSelect={rs.fn()} {...props} />
  </TestIdProvider>
);

const day = (date: string) => {
  const found = screen.getAllByTestId('m--day').find(el => el.getAttribute('data-value') === date);
  if (!found) throw new Error(`no day trigger for ${date}`);
  return found;
};
const grids = () => screen.getAllByTestId('m--grid').map(grid => grid.getAttribute('aria-label'));
const stop = () =>
  screen.getAllByTestId('m--day').find(el => el.getAttribute('tabindex') === '0')?.dataset.value;
const selected = () =>
  screen
    .getAllByTestId('m--day')
    .filter(el => el.hasAttribute('data-selected'))
    .map(el => el.dataset.value);
const apply = () => screen.getByTestId('m--apply');
const frame = () =>
  act(() => new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve))));
const user = () => userEvent.setup();

describe('The menu (recon consumers.md §1.6)', () => {
  beforeAll(() => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date('2026-07-08T12:00:00'));
  });
  afterAll(() => {
    rs.useRealTimers();
  });

  it('1. the grid and the presets render inline in the content, marked data-filter-input-menu', () => {
    render(<Menu />);
    const content = screen.getByTestId('m--content');
    expect(content).toHaveAttribute('data-filter-input-menu', 'true');
    expect(content).toHaveClass('w-fit');
    expect(content).toContainElement(screen.getByTestId('m--grid'));
    expect(content).toContainElement(screen.getByTestId('m--presets'));
    expect(screen.getAllByTestId('m--preset-item').map(el => el.textContent?.trim())).toEqual(
      expect.arrayContaining([expect.stringContaining('Yesterday')]),
    );
    expect(grids()).toEqual(['July 2026']);
  });

  it('1. range shows two months', () => {
    render(<Menu range />);
    expect(grids()).toEqual(['July 2026', 'August 2026']);
  });

  it('2. single: Apply is disabled until a date is picked, then emits YYYY-MM-DD', async () => {
    const onSelect = rs.fn();
    render(<Menu onSelect={onSelect} />);
    expect(apply()).toBeDisabled();
    await user().click(day('2026-07-15'));
    expect(apply()).toBeEnabled();
    expect(onSelect).not.toHaveBeenCalled();
    await user().click(apply());
    expect(onSelect).toHaveBeenCalledWith('2026-07-15');
  });

  it('2. range: Apply waits for both ends, then emits from and to', async () => {
    const onRangeSelect = rs.fn();
    render(<Menu range onRangeSelect={onRangeSelect} />);
    await user().click(day('2026-07-10'));
    expect(apply()).toBeDisabled();
    await user().click(day('2026-08-03'));
    expect(apply()).toBeEnabled();
    await user().click(apply());
    expect(onRangeSelect).toHaveBeenCalledWith('2026-07-10', '2026-08-03');
  });

  it('3. an existing chip opens on its month, selected, and Prev / Next move the view (OB-F1 fix)', async () => {
    render(<Menu initialValue='2026-03-15' />);
    expect(grids()).toEqual(['March 2026']);
    expect(selected()).toEqual(['2026-03-15']);
    await user().click(screen.getByTestId('m--next'));
    expect(grids()).toEqual(['April 2026']);
    await user().click(screen.getByTestId('m--previous'));
    await user().click(screen.getByTestId('m--previous'));
    expect(grids()).toEqual(['February 2026']);
  });

  it('3. arrow keys move the tab stop from the chip date (DS froze it at the focused value)', async () => {
    render(<Menu initialValue='2026-03-15' />);
    day('2026-03-15').focus();
    await user().keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    expect(stop()).toBe('2026-03-24');
  });

  it('3. a range chip opens on its start with both ends selected', () => {
    render(<Menu range initialRangeValue={['2026-03-10', '2026-03-20']} />);
    expect(grids()).toEqual(['March 2026', 'April 2026']);
    expect(selected()).toEqual(['2026-03-10', '2026-03-20']);
  });

  it('4. typed text moves the view to its month and keeps the pending value', async () => {
    const { rerender } = render(<Menu />);
    await user().click(day('2026-07-15'));
    rerender(<Menu filterText='Mar 6, 2026' />);
    expect(grids()).toEqual(['March 2026']);
    expect(stop()).toBe('2026-03-01');
    rerender(<Menu filterText='2026-04-30' />);
    expect(grids()).toEqual(['April 2026']);
    rerender(<Menu filterText='Mar 6' />);
    expect(grids()).toEqual(['July 2026']);
    expect(apply()).toBeEnabled();
  });

  it('5. Y with focus on a day picks yesterday; Y typed in an input outside does nothing', async () => {
    const onSelect = rs.fn();
    render(
      <>
        <input data-testid='filter' />
        <Menu onSelect={onSelect} />
      </>,
    );
    await user().type(screen.getByTestId('filter'), 'Y');
    expect(apply()).toBeDisabled();
    day('2026-07-08').focus();
    await user().keyboard('y');
    expect(selected()).toEqual(['2026-07-07']);
    await user().click(apply());
    expect(onSelect).toHaveBeenCalledWith('2026-07-07');
  });

  it('6. Escape calls onEscape only (the menu does not close itself)', async () => {
    const onEscape = rs.fn();
    const onOpenChange = rs.fn();
    render(<Menu onEscape={onEscape} onOpenChange={onOpenChange} />);
    day('2026-07-08').focus();
    await user().keyboard('{Escape}');
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('m--content')).toBeInTheDocument();
  });

  it('6. Escape without onEscape asks to close: onOpenChange(false), once', async () => {
    const onOpenChange = rs.fn();
    render(<Menu onOpenChange={onOpenChange} />);
    day('2026-07-08').focus();
    await user().keyboard('{Escape}');
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  it('6. Escape with focus outside the content closes through the menu: onOpenChange(false), no onEscape', async () => {
    const onEscape = rs.fn();
    const onOpenChange = rs.fn();
    render(
      <>
        <input data-testid='filter' />
        <Menu onEscape={onEscape} onOpenChange={onOpenChange} />
      </>,
    );
    await frame();
    screen.getByTestId('filter').focus();
    // Moving focus out is its own `focus-out` request (one frame later); count only Escape's.
    await frame();
    onOpenChange.mockClear();
    await user().keyboard('{Escape}');
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(onEscape).not.toHaveBeenCalled();
  });

  it('6. Reset clears the pending value', async () => {
    render(<Menu initialValue='2026-03-15' />);
    expect(apply()).toBeEnabled();
    await user().click(screen.getByTestId('m--reset'));
    expect(selected()).toEqual([]);
    expect(apply()).toBeDisabled();
  });

  it('6. a grid end picked before its start sorts the ends (Zag / Ark, as the DS uncontrolled menu)', async () => {
    const onRangeSelect = rs.fn();
    render(<Menu range onRangeSelect={onRangeSelect} />);
    await user().click(day('2026-07-20'));
    await user().click(day('2026-07-10'));
    expect(selected()).toEqual(['2026-07-10', '2026-07-20']);
    await user().click(apply());
    expect(onRangeSelect).toHaveBeenCalledWith('2026-07-10', '2026-07-20');
  });

  it('7. a click on the calendar arrows or Apply keeps focus in the menu', async () => {
    const onSelect = rs.fn();
    render(<Menu onSelect={onSelect} />);
    await frame();
    const content = screen.getByTestId('m--content');
    await user().click(screen.getByTestId('m--next'));
    await frame();
    expect(content).toContainElement(
      ofType(document.activeElement, HTMLElement, 'the focused element'),
    );
    await user().click(day('2026-08-04'));
    await user().click(apply());
    await frame();
    expect(onSelect).toHaveBeenCalledWith('2026-08-04');
    expect(content).toContainElement(
      ofType(document.activeElement, HTMLElement, 'the focused element'),
    );
  });

  it('a dismiss from another FilterInput menu is a hand-off (vetoed); a plain outside press closes', async () => {
    const onOpenChange = rs.fn();
    render(
      <>
        <div data-filter-input-menu='true' data-testid='other-menu'>
          <button type='button'>other</button>
        </div>
        <button type='button' data-testid='outside'>
          outside
        </button>
        <Menu onOpenChange={onOpenChange} />
      </>,
    );
    await frame();
    fireEvent.pointerDown(screen.getByText('other'));
    fireEvent.pointerUp(screen.getByText('other'));
    fireEvent.click(screen.getByText('other'));
    await frame();
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByTestId('outside'));
    fireEvent.pointerUp(screen.getByTestId('outside'));
    fireEvent.click(screen.getByTestId('outside'));
    await frame();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('menuRef and className land on the content', () => {
    const menuRef = createRef<HTMLDivElement>();
    render(<Menu menuRef={menuRef} className='extra' />);
    expect(menuRef.current).toBe(screen.getByTestId('m--content'));
    expect(screen.getByTestId('m--content')).toHaveClass('extra');
  });
});

describe('Public surface (DS FilterInputDateValueMenu/index.ts)', () => {
  it('exports the DS value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });
});
