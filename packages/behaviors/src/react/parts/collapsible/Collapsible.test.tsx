// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/collapsible.test.ts on React parts (and on the instance where a case reads
// the api's internals) and packages/react/test/collapsible-ssr.test.tsx; the checkPattern, the
// consumer-preventDefault cancel, the panel's presence and the agent cases are ours.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import {
  collapsible,
  createCollapsibleController,
} from '../../../primitives/collapsible/collapsiblePrimitive';
import { checkPattern } from '../../../testing';
import { Panel, Root, Trigger, useCollapsibleState } from './Collapsible';

const trigger = () => screen.getByRole('button', { name: 'Details' });
const panel = () => document.querySelector<HTMLElement>('[data-testid="panel"]');

afterEach(() => {
  rs.useRealTimers();
});

describe('collapsible (UI SDK collapsible.test.ts)', () => {
  it('renders closed by default, with the panel out of the page', () => {
    render(
      <Root ids={{ trigger: () => 'x-trigger' }}>
        <Trigger>Details</Trigger>
        <Panel data-testid='panel'>Panel</Panel>
      </Root>,
    );
    expect(trigger()).toHaveAttribute('id', 'x-trigger');
    expect(trigger()).toHaveAttribute('type', 'button');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveAttribute('data-closed', '');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(panel()).toBeNull();
  });

  it('open renders the panel and the open attributes', () => {
    render(
      <Root defaultOpen data-testid='root'>
        <Trigger>Details</Trigger>
        <Panel data-testid='panel'>Panel</Panel>
      </Root>,
    );
    expect(panel()).not.toHaveAttribute('hidden');
    expect(panel()).toHaveAttribute('data-open', '');
    expect(trigger()).toHaveAttribute('aria-controls', panel()?.id);
    expect(screen.getByTestId('root')).toHaveAttribute('data-open', '');
  });

  it('a kept or findable panel stays in the page, hidden', () => {
    render(
      <Root>
        <Trigger>Details</Trigger>
        <Panel data-testid='panel' keepMounted>
          Kept
        </Panel>
        <Panel data-testid='found' hiddenUntilFound>
          Found
        </Panel>
      </Root>,
    );
    expect(panel()).toHaveAttribute('hidden', '');
    expect(screen.getByTestId('found')).toHaveAttribute('hidden', 'until-found');
    expect(trigger()).toHaveAttribute('aria-controls');
  });

  it('toggling calls back with the reason, and can be canceled', async () => {
    const onOpenChange = rs.fn();
    const { unmount } = render(
      <Root onOpenChange={onOpenChange}>
        <Trigger>Details</Trigger>
        <Panel data-testid='panel'>Panel</Panel>
      </Root>,
    );
    await userEvent.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press', event: expect.any(MouseEvent) }),
    );
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(panel()).toHaveTextContent('Panel');
    unmount();
    const controller = createCollapsibleController();
    render(
      <Root controller={controller} onOpenChange={(_open, details) => details.cancel()}>
        <Trigger>Details</Trigger>
      </Root>,
    );
    let changed: boolean | undefined;
    act(() => {
      changed = controller.open();
    });
    expect(changed).toBe(false);
    expect(controller.isOpen()).toBe(false);
  });

  it('a controlled collapsible waits for its new value', () => {
    const onOpenChange = rs.fn();
    const instance = collapsible.create({ open: false, onOpenChange }, 'x');
    instance.api.open();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(instance.api.isOpen()).toBe(false);
    instance.setOptions({ open: true, onOpenChange });
    expect(instance.api.isOpen()).toBe(true);
  });

  it('disabled marks every part and keeps the trigger focusable', async () => {
    const onOpenChange = rs.fn();
    render(
      <Root disabled data-testid='root' onOpenChange={onOpenChange}>
        <Trigger>Details</Trigger>
      </Root>,
    );
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    expect(trigger()).toHaveAttribute('data-disabled', '');
    expect(trigger()).not.toBeDisabled();
    expect(screen.getByTestId('root')).toHaveAttribute('data-disabled', '');
    await userEvent.click(trigger());
    expect(trigger()).toHaveFocus();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('a controller drives it from anywhere', () => {
    const controller = createCollapsibleController();
    render(
      <Root controller={controller}>
        <Trigger>Details</Trigger>
        <Panel data-testid='panel'>Panel</Panel>
      </Root>,
    );
    act(() => {
      controller.open();
    });
    expect(controller.isOpen()).toBe(true);
    expect(panel()).not.toBeNull();
    act(() => {
      controller.setOpen(false);
    });
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    act(() => controller.focus());
    expect(trigger()).toHaveFocus();
  });

  it('only the opening find in page caused shows at once', () => {
    const onOpenChange = rs.fn();
    const instance = collapsible.create({ open: false, onOpenChange }, 'x');
    instance.api.open({ reason: 'find-in-page' });
    instance.setOptions({ open: true, onOpenChange });
    expect(instance.api.internal.opening()).toBe('instant');
    instance.api.internal.settled(true);
    instance.setOptions({ open: false, onOpenChange });
    instance.api.internal.settled(false);
    // A parent's own toggle, not a press or find in page.
    instance.setOptions({ open: true, onOpenChange });
    expect(instance.api.internal.opening()).toBe('animate');
  });

  it("a canceled find in page doesn't stop the next opening from animating", () => {
    const onOpenChange = (_open: boolean, details: { reason: string; cancel: () => void }) => {
      if (details.reason === 'find-in-page') details.cancel();
    };
    const instance = collapsible.create({ open: false, onOpenChange }, 'x');
    expect(instance.api.open({ reason: 'find-in-page' })).toBe(false);
    instance.setOptions({ open: true, onOpenChange });
    expect(instance.api.internal.opening()).toBe('animate');
  });

  it("a find in page a controlled parent ignores doesn't make its own opening later show at once", () => {
    rs.useFakeTimers();
    const onOpenChange = rs.fn();
    const instance = collapsible.create({ open: false, onOpenChange }, 'x');
    instance.api.open({ reason: 'find-in-page' });
    expect(onOpenChange).toHaveBeenCalled();
    rs.advanceTimersByTime(500);
    instance.setOptions({ open: true, onOpenChange });
    expect(instance.api.internal.opening()).toBe('animate');
  });

  it('nothing calls back on mount', () => {
    const onOpenChange = rs.fn();
    const onOpenChangeComplete = rs.fn();
    render(
      <Root defaultOpen onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete}>
        <Trigger>Details</Trigger>
        <Panel>Panel</Panel>
      </Root>,
    );
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onOpenChangeComplete).not.toHaveBeenCalled();
  });
});

describe('server rendering a collapsible (UI SDK collapsible-ssr.test.tsx)', () => {
  it('renders an open panel with its content', () => {
    const html = renderToString(
      <Root defaultOpen>
        <Trigger>Details</Trigger>
        <Panel>Panel</Panel>
      </Root>,
    );
    expect(html).toMatch(/aria-expanded="true"[^>]*data-open=""[^>]*>Details/);
    expect(html).toContain('Panel');
    expect(html).not.toMatch(/<div[^>]*hidden[^>]*>Panel/);
  });

  it('leaves a closed panel out, or renders it hidden when kept', () => {
    const closed = renderToString(
      <Root>
        <Trigger>Details</Trigger>
        <Panel>Panel</Panel>
      </Root>,
    );
    expect(closed).not.toContain('Panel');
    const kept = renderToString(
      <Root>
        <Trigger>Details</Trigger>
        <Panel keepMounted>Panel</Panel>
      </Root>,
    );
    expect(kept).toMatch(/<div[^>]*hidden=""[^>]*>Panel/);
  });

  it('renders a findable panel hidden, since React has no hidden until found on the server', () => {
    const html = renderToString(
      <Root>
        <Trigger>Details</Trigger>
        <Panel hiddenUntilFound>Panel</Panel>
      </Root>,
    );
    expect(html).toMatch(/<div[^>]*hidden=""[^>]*>Panel/);
  });
});

describe('collapsible (ours)', () => {
  it('passes checkPattern disclosure', async () => {
    render(
      <Root data-testid='root'>
        <Trigger>Details</Trigger>
        <Panel>Panel</Panel>
      </Root>,
    );
    await checkPattern(screen.getByTestId('root'), 'disclosure', { act });
  });

  it("a consumer onClick that calls preventDefault cancels the toggle (DS ChainOfThought's)", async () => {
    const onOpenChange = rs.fn();
    render(
      <Root onOpenChange={onOpenChange}>
        <Trigger onClick={event => event.preventDefault()}>Details</Trigger>
      </Root>,
    );
    await userEvent.click(trigger());
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('a kept panel closes to hidden and reports completion; focus inside goes to the trigger', async () => {
    const onOpenChangeComplete = rs.fn();
    render(
      <Root defaultOpen onOpenChangeComplete={onOpenChangeComplete}>
        <Trigger>Details</Trigger>
        <Panel data-testid='panel' keepMounted>
          <button type='button'>Inside</button>
        </Panel>
      </Root>,
    );
    act(() => screen.getByRole('button', { name: 'Inside' }).focus());
    act(() => {
      fireEvent.click(trigger());
    });
    expect(panel()).toHaveAttribute('hidden', '');
    expect(panel()).toHaveAttribute('data-closed', '');
    expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
    expect(trigger()).toHaveFocus();
  });

  it('a find in page match opens a findable panel with reason find-in-page', () => {
    const onOpenChange = rs.fn();
    render(
      <Root onOpenChange={onOpenChange}>
        <Trigger>Details</Trigger>
        <Panel data-testid='panel' hiddenUntilFound>
          Panel
        </Panel>
      </Root>,
    );
    act(() => {
      panel()?.dispatchEvent(new Event('beforematch'));
    });
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'find-in-page' }),
    );
    expect(panel()).not.toHaveAttribute('hidden');
  });

  it('a disabled fieldset disables the trigger', async () => {
    const onOpenChange = rs.fn();
    render(
      <fieldset disabled>
        <Root onOpenChange={onOpenChange}>
          <Trigger>Details</Trigger>
        </Root>
      </fieldset>,
    );
    expect(trigger()).toHaveAttribute('data-disabled', '');
    fireEvent.click(trigger());
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('useCollapsibleState reads the open state', async () => {
    function Chevron() {
      return <span data-testid='chevron'>{useCollapsibleState(state => String(state.open))}</span>;
    }
    render(
      <Root>
        <Trigger>Details</Trigger>
        <Chevron />
      </Root>,
    );
    expect(screen.getByTestId('chevron')).toHaveTextContent('false');
    await userEvent.click(trigger());
    expect(screen.getByTestId('chevron')).toHaveTextContent('true');
  });
});
