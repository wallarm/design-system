import { createRef } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsStories from '../../../components/OverflowTooltip/OverflowTooltip.stories';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { OverflowTooltip, OverflowTooltipContent, OverflowTooltipTrigger } from './index';
import * as LabStories from './OverflowTooltip.stories';

const mouse = { pointerType: 'mouse' };
const wait = (ms: number) => act(() => rs.advanceTimersByTime(ms));

// jsdom lays nothing out: give an element the box and content sizes a browser would measure.
const size = (el: HTMLElement, content: number, box: number) => {
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: content });
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: box });
};

const Truncated = ({ force }: { force?: boolean }) => (
  <OverflowTooltip forceTooltip={force}>
    <OverflowTooltipTrigger>
      <span data-testid='name' className='truncate'>
        a-very-long-file-name.wasm
      </span>
    </OverflowTooltipTrigger>
    <OverflowTooltipContent>a-very-long-file-name.wasm</OverflowTooltipContent>
  </OverflowTooltip>
);

describe('OverflowTooltip', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('OverflowTooltip opens only when its trigger overflows', () => {
    const { unmount } = render(<Truncated />);
    const name = screen.getByTestId('name');
    size(name, 100, 100);
    fireEvent.pointerMove(name, mouse);
    wait(400);
    expect(screen.queryByRole('tooltip')).toBe(null);
    unmount();

    render(<Truncated />);
    const cut = screen.getByTestId('name');
    size(cut, 240, 100);
    // The first hover counts: the DS misses it (U7).
    fireEvent.pointerMove(cut, mouse);
    wait(400);
    expect(screen.getByRole('tooltip')).toHaveTextContent('a-very-long-file-name.wasm');
    expect(cut).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id);
  });

  it('finds a truncated element inside the trigger', () => {
    render(
      <OverflowTooltip>
        <OverflowTooltipTrigger>
          <div data-testid='card'>
            <p data-testid='line' className='truncate'>
              Long
            </p>
          </div>
        </OverflowTooltipTrigger>
        <OverflowTooltipContent>Long</OverflowTooltipContent>
      </OverflowTooltip>,
    );
    size(screen.getByTestId('line'), 240, 100);
    fireEvent.pointerMove(screen.getByTestId('card'), mouse);
    wait(400);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Long');
  });

  it('forceTooltip opens it without overflow', () => {
    render(<Truncated force />);
    fireEvent.pointerMove(screen.getByTestId('name'), mouse);
    wait(400);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('forwards the trigger ref and keeps the child ref', () => {
    const ref = createRef<HTMLElement>();
    const own = createRef<HTMLSpanElement>();
    render(
      <OverflowTooltip>
        <OverflowTooltipTrigger ref={ref}>
          <span ref={own} data-testid='name' />
        </OverflowTooltipTrigger>
        <OverflowTooltipContent>x</OverflowTooltipContent>
      </OverflowTooltip>,
    );
    expect(ref.current).toBe(screen.getByTestId('name'));
    expect(own.current).toBe(screen.getByTestId('name'));
  });

  it('caps the content width (maxWidth, default 400)', () => {
    render(<Truncated force />);
    fireEvent.pointerMove(screen.getByTestId('name'), mouse);
    wait(400);
    expect(screen.getByRole('tooltip')).toHaveStyle({ maxWidth: '400px' });
  });
});

describe('Look parity with components/OverflowTooltip', () => {
  it('ForceTooltip: open, it looks the same', async () => {
    const Ds = storyComponent(DsStories, 'ForceTooltip');
    const prepare = async () => {
      await userEvent.hover(screen.getByText('Short text'));
      await screen.findByText(/^This tooltip is forced/);
    };
    // The trigger is the story's own element.
    const opts = { prepare, ignoreSlots: ['tooltip-trigger'] };
    expect(await lookParity(labStory(LabStories.ForceTooltip), <Ds />, opts)).toBe('');
  });
});
