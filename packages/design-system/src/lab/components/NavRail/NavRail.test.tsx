// The lab NavRail's own cases: look parity with components/NavRail, and the keyboard the DS
// `useArrowNav` and `useShortcut` give, which no DS test pins (written from their code: wrap,
// seed on aria-current, the last arrowed item keeps the stop, ArrowRight into the panel, Enter,
// key sequences).

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { NavRail as DsNavRail, NavRailItem as DsNavRailItem } from '../../../components/NavRail';
import { Activity } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import { NavRail, NavRailItem } from './index';

afterEach(() => {
  rs.useRealTimers();
});

function Rail({ onNavigate = () => undefined }: { onNavigate?: (name: string) => void }) {
  const go = (name: string) => (event: { preventDefault(): void }) => {
    event.preventDefault();
    onNavigate(name);
  };
  return (
    <>
      <NavRail data-testid='rail'>
        <NavRailItem href='#a' icon={Activity} label='Alpha' onClick={go('alpha')} />
        <NavRailItem href='#b' icon={Activity} label='Beta' active onClick={go('beta')} />
        <NavRailItem
          href='#c'
          icon={Activity}
          label='Gamma'
          shortcut={['g', 'c']}
          onClick={go('gamma')}
        />
      </NavRail>
      <nav data-slot='nav-panel'>
        <a href='#p' tabIndex={0} data-slot='nav-panel-item'>
          Panel item
        </a>
      </nav>
    </>
  );
}
const item = (name: string) => screen.getByRole('link', { name });

describe('NavRail keyboard (the DS useArrowNav)', () => {
  it('is one tab stop, on the active item', async () => {
    render(<Rail />);
    expect([item('Alpha'), item('Beta'), item('Gamma')].map(el => el.tabIndex)).toEqual([
      -1, 0, -1,
    ]);
    await userEvent.tab();
    expect(item('Beta')).toHaveFocus();
  });

  it('Up and Down wrap, Home and End jump, and the last arrowed item keeps the stop', async () => {
    render(<Rail />);
    item('Beta').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(item('Gamma')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(item('Alpha')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(item('Gamma')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(item('Alpha')).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(item('Gamma')).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    expect(item('Gamma')).toHaveFocus();
  });

  it('ArrowRight moves into the panel', async () => {
    render(<Rail />);
    item('Beta').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Panel item' })).toHaveFocus();
  });

  it('Enter clicks the item once', async () => {
    const onNavigate = rs.fn();
    render(<Rail onNavigate={onNavigate} />);
    item('Alpha').focus();
    await userEvent.keyboard('{Enter}');
    expect(onNavigate.mock.calls).toEqual([['alpha']]);
  });

  it('a shortcut sequence clicks its item; a text field keeps its letters', () => {
    rs.useFakeTimers();
    const onNavigate = rs.fn();
    render(
      <>
        <Rail onNavigate={onNavigate} />
        <input aria-label='Search' />
      </>,
    );
    const press = (target: Element, key: string) =>
      act(() => {
        target.dispatchEvent(
          new KeyboardEvent('keydown', { key, code: `Key${key.toUpperCase()}`, bubbles: true }),
        );
      });
    press(document.body, 'g');
    press(document.body, 'c');
    expect(onNavigate.mock.calls).toEqual([['gamma']]);
    press(document.body, 'g');
    rs.advanceTimersByTime(1001);
    press(document.body, 'c');
    const search = screen.getByRole('textbox', { name: 'Search' });
    press(search, 'g');
    press(search, 'c');
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });
});

describe('look parity with components/NavRail', () => {
  for (const mode of ['expanded', 'collapsed', 'compact'] as const) {
    it(mode, async () => {
      expect(
        await lookParity(
          <NavRail mode={mode}>
            <NavRailItem href='#a' icon={Activity} label='Alpha' active />
            <NavRailItem href='#b' icon={Activity} label='User' avatar />
          </NavRail>,
          <DsNavRail mode={mode}>
            <DsNavRailItem href='#a' icon={Activity} label='Alpha' active />
            <DsNavRailItem href='#b' icon={Activity} label='User' avatar />
          </DsNavRail>,
        ),
      ).toBe('');
    });
  }
});
