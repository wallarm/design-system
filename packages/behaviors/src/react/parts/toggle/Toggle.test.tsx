// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The `toggle` cases of packages/core/test/toggle.test.ts and the toggle half of
// packages/react/test/toggle-ssr.test.tsx, on React parts; the tooltip composition, the icon and
// the rest are ours.
import type { SubmitEvent } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import { createAgent } from '../../../agent';
import { offPage } from '../../../agent/registry';
import { createToggleController, toggle } from '../../../primitives/toggle/togglePrimitive';
import { Portal } from '../../Portal';
import * as Tooltip from '../tooltip/Tooltip';
import { Icon, Root, useToggleState } from './Toggle';

const button = () => screen.getByRole('button');

describe('Toggle primitive (UI SDK toggle.test.ts)', () => {
  it('a press flips it and reports the reason', async () => {
    const onPressedChange = rs.fn();
    render(<Root onPressedChange={onPressedChange}>Bold</Root>);
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    expect(button()).toHaveAttribute('type', 'button');
    await userEvent.click(button());
    expect(onPressedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'press', event: expect.any(MouseEvent) }),
    );
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    expect(button()).toHaveAttribute('data-pressed', '');
  });

  it('a canceled change keeps it as it was', () => {
    const controller = createToggleController();
    render(
      <Root controller={controller} onPressedChange={(_, details) => details.cancel()}>
        Bold
      </Root>,
    );
    let changed: boolean | undefined;
    act(() => {
      changed = controller.toggle();
    });
    expect(changed).toBe(false);
    expect(controller.isPressed()).toBe(false);
    expect(button()).toHaveAttribute('aria-pressed', 'false');
  });

  it('a mixed toggle says so, and a press asks for pressed', async () => {
    const onPressedChange = rs.fn();
    const { rerender } = render(
      <Root pressed='mixed' onPressedChange={onPressedChange}>
        Bold
      </Root>,
    );
    expect(button()).toHaveAttribute('aria-pressed', 'mixed');
    expect(button()).toHaveAttribute('data-mixed', '');
    expect(button()).not.toHaveAttribute('data-pressed');
    await userEvent.click(button());
    expect(onPressedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'press' }),
    );
    rerender(
      <Root pressed onPressedChange={onPressedChange}>
        Bold
      </Root>,
    );
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    expect(button()).not.toHaveAttribute('data-mixed');
  });

  it('an uncontrolled mixed toggle becomes pressed on a press', () => {
    const controller = createToggleController();
    render(
      <Root controller={controller} defaultPressed='mixed'>
        Bold
      </Root>,
    );
    expect(controller.isPressed()).toBe(false);
    act(() => {
      controller.toggle({ reason: 'press' });
    });
    expect(controller.isPressed()).toBe(true);
    expect(button()).toHaveAttribute('aria-pressed', 'true');
  });

  it('a disabled toggle ignores presses', () => {
    const controller = createToggleController();
    render(
      <Root controller={controller} disabled>
        Bold
      </Root>,
    );
    expect(controller.toggle()).toBe(false);
    expect(button()).toBeDisabled();
  });

  it('server rendering: a native button that never submits, with aria-pressed', () => {
    const html = renderToString(<Root defaultPressed>Bold</Root>);
    expect(typeof window === 'undefined' || html.length > 0).toBe(true);
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).toMatch(/aria-pressed="true"/);
    expect(html).not.toMatch(/data-state/);
  });
});

describe('Toggle primitive (ours)', () => {
  afterEach(() => offPage.clear());

  it('Enter and Space toggle it; it never submits a form', async () => {
    const onSubmit = rs.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Root>Wrap</Root>
      </form>,
    );
    act(() => button().focus());
    await userEvent.keyboard('{Enter}');
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('controlled: stays as the owner says, and hears each press', async () => {
    const onPressedChange = rs.fn();
    const { rerender } = render(
      <Root pressed={false} onPressedChange={onPressedChange}>
        Wrap
      </Root>,
    );
    await userEvent.click(button());
    expect(onPressedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    rerender(
      <Root pressed onPressedChange={onPressedChange}>
        Wrap
      </Root>,
    );
    expect(button()).toHaveAttribute('aria-pressed', 'true');
  });

  it('focusableWhenDisabled: stays focusable with aria-disabled, and a click does nothing', async () => {
    const onPressedChange = rs.fn();
    render(
      <Root disabled focusableWhenDisabled onPressedChange={onPressedChange}>
        Wrap
      </Root>,
    );
    expect(button()).not.toBeDisabled();
    expect(button()).toHaveAttribute('aria-disabled', 'true');
    expect(button()).toHaveAttribute('data-disabled', '');
    await userEvent.tab();
    expect(button()).toHaveFocus();
    await userEvent.click(button());
    await userEvent.keyboard('{Enter}');
    expect(onPressedChange).not.toHaveBeenCalled();
    expect(button()).toHaveAttribute('aria-pressed', 'false');
  });

  it('a disabled fieldset disables it, for presses and its data-disabled', () => {
    const controller = createToggleController();
    render(
      <fieldset disabled>
        <Root controller={controller}>Wrap</Root>
      </fieldset>,
    );
    expect(controller.setPressed(true)).toBe(false);
    expect(button()).toHaveAttribute('data-disabled', '');
  });

  it('the controller sets it with reason imperative and moves focus to it', () => {
    const controller = createToggleController();
    const onPressedChange = rs.fn();
    render(
      <Root controller={controller} onPressedChange={onPressedChange}>
        Wrap
      </Root>,
    );
    act(() => {
      controller.setPressed(true);
    });
    expect(onPressedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    act(() => controller.focus());
    expect(button()).toHaveFocus();
  });

  it('an agent presses it by its name, and its own callback can cancel', async () => {
    const heard: boolean[] = [];
    render(
      <>
        <Root
          aria-label='Wrap'
          onPressedChange={pressed => {
            heard.push(pressed);
          }}
        >
          W
        </Root>
        <Root aria-label='Pin' onPressedChange={(_, details) => details.cancel()}>
          P
        </Root>
      </>,
    );
    const agent = createAgent();
    let ok: boolean | undefined;
    await act(async () => {
      ok = (await agent.act({ steps: [{ ref: 'Wrap', action: 'setPressed', args: [true] }] })).ok;
    });
    expect(ok).toBe(true);
    expect(heard).toEqual([true]);
    expect(screen.getByRole('button', { name: 'Wrap' })).toHaveAttribute('aria-pressed', 'true');
    await act(async () => {
      ok = (await agent.act({ steps: [{ ref: 'Pin', action: 'setPressed', args: [true] }] })).ok;
    });
    expect(ok).toBe(false);
  });

  it('asChild renders the consumer element with toggle semantics; type stays on buttons only', async () => {
    render(
      <Root asChild aria-label='Star'>
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- named by the Root's aria-label, which asChild merges onto the span */}
        <span role='button' tabIndex={0} data-testid='star' />
      </Root>,
    );
    const star = screen.getByTestId('star');
    expect(star).toHaveAttribute('aria-pressed', 'false');
    expect(star).not.toHaveAttribute('type');
    act(() => star.focus());
    await userEvent.keyboard('{Enter}');
    expect(star).toHaveAttribute('aria-pressed', 'true');
  });

  it('useToggleState reads the pressed state of the nearest Root', async () => {
    function Label() {
      return <>{useToggleState(state => (state.pressed ? 'On' : 'Off'))}</>;
    }
    render(
      <Root>
        <Label />
      </Root>,
    );
    expect(button()).toHaveTextContent('Off');
    await userEvent.click(button());
    expect(button()).toHaveTextContent('On');
  });

  it('keeps options off the DOM; consumer data-* and handlers land on the button', async () => {
    const onClick = rs.fn();
    render(
      <Root focusableWhenDisabled defaultPressed data-analytics-id='WRAP' onClick={onClick}>
        Wrap
      </Root>,
    );
    expect(button()).not.toHaveAttribute('focusablewhendisabled');
    expect(button()).not.toHaveAttribute('defaultpressed');
    expect(button()).toHaveAttribute('data-analytics-id', 'WRAP');
    await userEvent.click(button());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button()).toHaveAttribute('aria-pressed', 'false');
  });

  it('the state lists pressed and disabled', () => {
    expect(toggle.config.state({ defaultPressed: true, disabled: true })).toMatchObject({
      pressed: true,
      disabled: true,
    });
  });
});

describe('ToggleIcon (item icon)', () => {
  it('is hidden from screen readers, mirrors on demand, and marks its toggle', async () => {
    render(
      <Root aria-label='Next'>
        <Icon mirror data-testid='icon'>
          →
        </Icon>
      </Root>,
    );
    const icon = screen.getByTestId('icon');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveAttribute('data-mirror', '');
    await act(async () => {
      // The icon finds its item a microtask after it binds.
    });
    expect(button()).toHaveAttribute('data-has-icon', '');
    expect(screen.getByRole('button', { name: 'Next' })).toBe(button());
  });
});

// The DS's use: an icon-only ToggleButton under `TooltipTrigger asChild` (CodeSnippetWrapButton).
describe('Toggle under a tooltip trigger (asChild)', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  const Wrap = (props: { onClick?: () => void; disabled?: boolean; onOpen?: () => void }) => (
    <Tooltip.Root onOpenChange={props.onOpen}>
      <Tooltip.Trigger asChild>
        <Root
          aria-label='Toggle line wrapping'
          disabled={props.disabled}
          focusableWhenDisabled
          onClick={props.onClick}
        >
          <Icon>↩</Icon>
        </Root>
      </Tooltip.Trigger>
      <Portal>
        <Tooltip.Positioner>
          <Tooltip.Content>Wrap lines</Tooltip.Content>
        </Tooltip.Positioner>
      </Portal>
    </Tooltip.Root>
  );

  it('keeps aria-pressed, gets aria-describedby, and runs both handlers', () => {
    const onClick = rs.fn();
    render(<Wrap onClick={onClick} />);
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => button().focus());
    const tip = screen.getByRole('tooltip');
    expect(button()).toHaveAttribute('aria-describedby', tip.id);
    expect(button()).toHaveAttribute('data-state', 'open');
    expect(button()).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button()).toHaveAttribute('aria-pressed', 'true');
    expect(button()).toHaveAttribute('data-pressed', '');
  });

  it('disabled with focusableWhenDisabled still shows its tooltip on focus', () => {
    render(<Wrap disabled />);
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => button().focus());
    expect(button()).toHaveFocus();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Wrap lines');
    fireEvent.click(button());
    expect(button()).toHaveAttribute('aria-pressed', 'false');
  });
});
