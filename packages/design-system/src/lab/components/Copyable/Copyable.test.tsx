import type { FC } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setAnnouncer } from '@wallarm-org/behaviors';
import * as DsStories from '../../../components/Copyable/stories/ClickToCopy.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './Copyable.stories';
import { Copyable, CopyableIcon, CopyableLabel } from './index';

const writeText = rs.fn((_text: string) => Promise.resolve());
const said: string[] = [];

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  setAnnouncer(text => said.push(text));
});
afterEach(() => {
  writeText.mockClear();
  said.length = 0;
  setAnnouncer(undefined);
});

describe('Copyable (DS parity)', () => {
  it('copies a string text', async () => {
    const onCopied = rs.fn();
    render(
      <Copyable text='static value' onCopied={onCopied}>
        <button type='button' data-testid='copy-trigger'>
          Copy
        </button>
      </Copyable>,
    );
    await userEvent.click(screen.getByTestId('copy-trigger'));
    expect(writeText).toHaveBeenCalledWith('static value');
    expect(onCopied).toHaveBeenCalledTimes(1);
  });

  it('calls a function text lazily at click time and copies its result', async () => {
    let current = 'initial';
    const getText = rs.fn(() => current);
    render(
      <Copyable text={getText}>
        <button type='button' data-testid='copy-trigger'>
          Copy
        </button>
      </Copyable>,
    );
    expect(getText).not.toHaveBeenCalled();
    current = 'updated at click';
    await userEvent.click(screen.getByTestId('copy-trigger'));
    expect(getText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith('updated at click');
  });

  it('swaps the icon and label, and resets after resetDelay', async () => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    render(
      <Copyable text='x' resetDelay={1000}>
        <button type='button' data-testid='copy-trigger'>
          <CopyableIcon data-testid='icon' />
          <CopyableLabel idle='Copy code' />
        </button>
      </Copyable>,
    );
    const hidden = () =>
      screen.getByTestId('copy-trigger').querySelector('span[aria-hidden="true"]');
    expect(hidden()).toHaveTextContent('Copied');
    fireEvent.click(screen.getByTestId('copy-trigger'));
    expect(hidden()).toHaveTextContent('Copy code');
    // No tooltip says it, so a screen reader hears it once the clipboard took it.
    await act(async () => undefined);
    expect(said).toEqual(['Copied']);
    act(() => rs.advanceTimersByTime(1000));
    expect(hidden()).toHaveTextContent('Copied');
    rs.useRealTimers();
  });

  it('with a tooltip: "Copied" stays open after the click, and the tooltip is the only feedback', async () => {
    render(
      <Copyable text='x' tooltip>
        <button type='button' data-testid='copy-trigger'>
          Copy
        </button>
      </Copyable>,
    );
    fireEvent.click(screen.getByTestId('copy-trigger'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Copied');
    expect(said).toEqual([]);
  });

  it('keeps the consumer data-analytics-id on the child', async () => {
    render(
      <Copyable text='x' tooltip>
        <button type='button' data-testid='copy-trigger' data-analytics-id='COPY_TOKEN'>
          Copy
        </button>
      </Copyable>,
    );
    expect(screen.getByTestId('copy-trigger')).toHaveAttribute('data-analytics-id', 'COPY_TOKEN');
  });
});

describe('Look parity with components/Copyable', () => {
  it.each(['IconButton', 'LabelledButton'] as const)('%s looks the same', async name => {
    const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
    expect(
      await lookParity(labStory(LabStories[name]), <Ds />, { ignoreSlots: ['tooltip-trigger'] }),
    ).toBe('');
  });
});
