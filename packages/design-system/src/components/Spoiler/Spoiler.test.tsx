import { createRef } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { TestIdProvider } from '../../utils/testId';
import { Spoiler, SpoilerContent, SpoilerTrigger } from './index';

let height = 300;
let resize = () => {};
const disconnect = rs.fn();
beforeEach(() => {
  height = 300;
  rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height);
  rs.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      unobserve() {}
      disconnect = disconnect;
    },
  );
});
afterEach(() => {
  cleanup();
  rs.restoreAllMocks();
  rs.unstubAllGlobals();
  rs.clearAllMocks();
});

describe('Spoiler', () => {
  it('hides the trigger when content fits and reacts to resize', () => {
    render(
      <Spoiler data-testid='s'>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    expect(screen.getByTestId('s')).toHaveAttribute('data-overflowing');
    height = 120;
    act(() => resize());
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByTestId('s')).not.toHaveAttribute('data-overflowing');
  });
  it('remeasures maxHeight and preserves style', () => {
    const { rerender } = render(
      <Spoiler maxHeight={120} style={{ opacity: 0.5 }} data-testid='s'>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    expect(screen.getByTestId('s').style.getPropertyValue('--spoiler-max-height')).toBe('120px');
    expect(screen.getByTestId('s').style.opacity).toBe('0.5');
    rerender(
      <Spoiler maxHeight={400} data-testid='s'>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('toggles by keyboard with visible accessible labels and matching controls', async () => {
    const user = userEvent.setup();
    render(
      <Spoiler data-testid='s'>
        <SpoilerContent id='custom-panel'>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    const button = screen.getByRole('button', { name: 'Show more' });
    expect(button).toHaveAttribute('aria-controls', 'custom-panel');
    button.focus();
    await user.keyboard('{Enter}');
    expect(button).toHaveAccessibleName('Show less');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(button).toHaveAccessibleName('Show more');
    expect(screen.getByText('Show less')).toHaveAttribute('aria-hidden', 'true');
  });
  it('updates aria-controls when an explicit panel id is removed', () => {
    const { rerender } = render(
      <Spoiler data-testid='s'>
        <SpoilerContent id='first'>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    rerender(
      <Spoiler data-testid='s'>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    expect(screen.getByTestId('s--content').id).not.toBe('first');
    expect(screen.getByTestId('s--trigger')).toHaveAttribute(
      'aria-controls',
      screen.getByTestId('s--content').id,
    );
  });
  it('supports defaultOpen, disabled trigger and fade false', () => {
    render(
      <Spoiler defaultOpen fade={false} data-testid='s'>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger disabled />
      </Spoiler>,
    );
    fireEvent.click(screen.getByTestId('s--trigger'));
    expect(screen.getByTestId('s')).toHaveAttribute('data-state', 'open');
    expect(screen.getByTestId('s--content')).not.toHaveAttribute('data-fade');
  });
  it('requests controlled state without changing it', () => {
    const change = rs.fn();
    render(
      <Spoiler open={false} onOpenChange={change} data-testid='s'>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    fireEvent.click(screen.getByTestId('s--trigger'));
    expect(change).toHaveBeenCalledWith(true);
    expect(screen.getByTestId('s')).toHaveAttribute('data-state', 'closed');
  });
  it('lets preventDefault cancel a toggle', () => {
    render(
      <Spoiler data-testid='s'>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger onClick={event => event.preventDefault()} />
      </Spoiler>,
    );
    fireEvent.click(screen.getByTestId('s--trigger'));
    expect(screen.getByTestId('s')).toHaveAttribute('data-state', 'closed');
  });
  it('reveals focus below the edge but leaves visible targets collapsed', () => {
    const onFocus = rs.fn();
    render(
      <Spoiler data-testid='s'>
        <SpoilerContent onFocus={onFocus}>
          <a href='#top' data-testid='top'>
            Top
          </a>
          <a href='#bottom' data-testid='bottom'>
            Bottom
          </a>
        </SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    rs.spyOn(screen.getByTestId('s--content'), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 200, 120),
    );
    rs.spyOn(screen.getByTestId('top'), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 20, 20),
    );
    rs.spyOn(screen.getByTestId('bottom'), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 250, 20, 20),
    );
    fireEvent.focus(screen.getByTestId('top'));
    expect(screen.getByTestId('s')).toHaveAttribute('data-state', 'closed');
    fireEvent.focus(screen.getByTestId('bottom'));
    expect(screen.getByTestId('s')).toHaveAttribute('data-state', 'open');
    expect(onFocus).toHaveBeenCalledTimes(2);
  });
  it('forwards refs and cascades ids including outer providers and overrides', () => {
    const root = createRef<HTMLDivElement>();
    const panel = createRef<HTMLDivElement>();
    const trigger = createRef<HTMLButtonElement>();
    render(
      <TestIdProvider value='outer'>
        <Spoiler ref={root}>
          <SpoilerContent ref={panel}>Text</SpoilerContent>
          <SpoilerTrigger ref={trigger} data-testid='custom' />
        </Spoiler>
      </TestIdProvider>,
    );
    expect(root.current).toBe(screen.getByTestId('outer--spoiler'));
    expect(panel.current).toBe(screen.getByTestId('outer--spoiler--content'));
    expect(trigger.current).toBe(screen.getByTestId('custom'));
    expect(panel.current).toHaveClass('motion-reduce:transition-none');
  });
  it('emits no test ids without a provider and renders an orphan trigger as nothing', () => {
    const { container, unmount } = render(
      <Spoiler>
        <SpoilerContent>Text</SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
    unmount();
    expect(render(<SpoilerTrigger />).container).toBeEmptyDOMElement();
    expect(disconnect).toHaveBeenCalled();
  });
  it('preserves opaque analytics on real targets through both states', () => {
    const capture = captureAnalyticsClicks();
    const click = rs.fn();
    const payload = '{ "source": "details" }';
    render(
      <Spoiler data-testid='s' data-analytics-id='root'>
        <SpoilerContent data-analytics-id='content'>Text</SpoilerContent>
        <SpoilerTrigger data-analytics-id='toggle' data-analytics-props={payload} onClick={click} />
      </Spoiler>,
    );
    const button = screen.getByRole('button');
    fireEvent.click(button);
    fireEvent.click(button);
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('data-analytics-props', payload);
    expect(capture).toHaveBeenCalledWith('toggle');
    expect(click).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('s')).toHaveAttribute('data-analytics-id', 'root');
    expect(screen.getByTestId('s--content')).toHaveAttribute('data-analytics-id', 'content');
  });
});
