// The DS SplashScreen has no unit test; this suite pins the DS oracle on the lab twin: the same
// markup and look at boot, the same phases for a visibility flip, the bar's DS ARIA (now from the
// behaviors `progress` primitive), prop forwarding and export parity.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import * as DsIndex from '../../../components/SplashScreen';
import * as DsStories from '../../../components/SplashScreen/SplashScreen.stories';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { SplashScreen, type SplashScreenProps } from './index';
import * as LabStories from './SplashScreen.stories';

const RANGE_WIDTH =
  'w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]';

afterEach(() => {
  rs.useRealTimers();
});

describe('SplashScreen on the lab Progress', () => {
  it('shows an indeterminate bar named "loading..." as in DS', () => {
    render(<SplashScreen data-testid='splash' />);
    const bar = screen.getByRole('progressbar', { name: 'loading...' });
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(bar).not.toHaveAttribute('aria-valuetext');
    expect(bar).toHaveAttribute('data-state', 'indeterminate');
  });

  it('forwards props to the root', () => {
    render(<SplashScreen data-testid='splash' data-analytics-id='boot' id='boot' />);
    const root = screen.getByTestId('splash');
    expect(root).toHaveAttribute('data-slot', 'splash-screen');
    expect(root).toHaveAttribute('data-analytics-id', 'boot');
    expect(root).toHaveAttribute('id', 'boot');
  });

  it('runs the DS phases for a visibility flip', async () => {
    const phases = async (Component: typeof SplashScreen | typeof DsIndex.SplashScreen) => {
      const seen: string[] = [];
      const record = (phase: string) => seen.push(phase);
      const { rerender, unmount } = render(
        <Component visible onPhaseChange={record} data-testid='s' />,
      );
      await act(async () => undefined);
      rerender(<Component visible={false} onPhaseChange={record} data-testid='s' />);
      await act(async () => undefined);
      const root = screen.queryByTestId('s');
      if (root) {
        for (const el of [root, ...root.querySelectorAll('*')]) fireEvent.transitionEnd(el);
      }
      await act(async () => undefined);
      unmount();
      return seen;
    };
    const lab = await phases(SplashScreen);
    expect(lab).toContain('exited');
    expect(lab).toEqual(await phases(DsIndex.SplashScreen));
  });
});

describe('look parity with components/SplashScreen', () => {
  it('at boot', async () => {
    expect(
      await lookParity(<SplashScreen />, <DsIndex.SplashScreen />, {
        labOnlyClasses: { 'progress-range': RANGE_WIDTH },
      }),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('has a lab story for every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('keeps the DS props', () => {
    const pins: [Equals<SplashScreenProps, DsIndex.SplashScreenProps>] = [true];
    expect(pins.every(Boolean)).toBe(true);
  });
});
