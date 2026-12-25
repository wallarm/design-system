// components/MessageActions/MessageActions.test.tsx on the lab twin: only the import lines change,
// but two: the action's kernel-owned `data-slot` (`button`) is asserted, and the copyText module
// mock becomes a clipboard stub (the lab Copyable copies through the behaviors `useCopy`).
import { afterEach, beforeEach, onTestFinished, describe, expect, it, rs } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { MessageAction, MessageActions, MessageTimestamp } from '.';
import { ThumbsUp } from '../../../icons';
import { TestIdProvider } from '../../../utils/testId';
import { Copyable, CopyableIcon } from '../Copyable';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';

const copyText = rs.fn((_text: string) => Promise.resolve());

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: copyText },
  });
});
afterEach(() => {
  copyText.mockClear();
});

describe('MessageActions', () => {
  it('gives the action row one tab stop', async () => {
    const width = rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
    const height = rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
    onTestFinished(() => {
      width.mockRestore();
      height.mockRestore();
    });
    render(
      <MessageActions data-testid='bar'>
        <MessageAction aria-label='Copy'>Copy</MessageAction>
        <MessageAction aria-label='Edit'>Edit</MessageAction>
      </MessageActions>,
    );
    const bar = await screen.findByTestId('bar');
    expect(bar.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
  });

  it('renders a labelled group with its data-slot', () => {
    render(<MessageActions data-testid='row' />);
    const row = screen.getByTestId('row');
    expect(row).toBe(screen.getByRole('toolbar', { name: 'Message actions' }));
    expect(row).toHaveAttribute('data-slot', 'message-actions');
  });

  it('lets the consumer override aria-label', () => {
    render(<MessageActions data-testid='row' aria-label='Answer actions' />);
    expect(screen.getByTestId('row')).toHaveAttribute('aria-label', 'Answer actions');
  });

  it('is hidden until hover by default and forced on with visible', () => {
    const { rerender } = render(<MessageActions data-testid='row' />);
    expect(screen.getByTestId('row')).toHaveClass('opacity-0');
    rerender(<MessageActions data-testid='row' visible />);
    expect(screen.getByTestId('row')).toHaveClass('opacity-100');
    expect(screen.getByTestId('row')).not.toHaveClass('opacity-0');
  });
});

describe('MessageAction', () => {
  it('renders a ghost type=button with the aria-label as its name', () => {
    render(
      <MessageAction aria-label='Good response' data-testid='up'>
        <ThumbsUp />
      </MessageAction>,
    );
    const button = screen.getByTestId('up');
    expect(button).toBe(screen.getByRole('button', { name: 'Good response' }));
    expect(button).toHaveAttribute('type', 'button');
    // The lab Button's kernel owns the slot (DS: `message-action`), see MessageAction.tsx.
    expect(button).toHaveAttribute('data-slot', 'button');
  });

  it('shows the aria-label in a tooltip on hover', async () => {
    render(
      <MessageAction aria-label='Good response' data-testid='up'>
        <ThumbsUp />
      </MessageAction>,
    );
    await userEvent.hover(screen.getByTestId('up'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Good response');
  });

  it('passes aria-pressed through', () => {
    render(
      <MessageAction aria-label='Good response' aria-pressed data-testid='up'>
        <ThumbsUp />
      </MessageAction>,
    );
    expect(screen.getByTestId('up')).toHaveAttribute('aria-pressed', 'true');
  });

  it('copies inside Copyable, swaps the icon and keeps the consumer onClick', async () => {
    const onClick = rs.fn();
    render(
      <Copyable text='answer'>
        <MessageAction aria-label='Copy' data-testid='copy' onClick={onClick}>
          <CopyableIcon />
        </MessageAction>
      </Copyable>,
    );
    const button = screen.getByTestId('copy');
    const before = button.innerHTML;
    await userEvent.click(button);
    expect(copyText).toHaveBeenCalledWith('answer');
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(button.innerHTML).not.toBe(before));
  });

  it('works as DropdownMenuTrigger asChild and anchors the tooltip to the same id', async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <MessageAction aria-label='More actions' data-testid='more'>
            <ThumbsUp />
          </MessageAction>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Regenerate</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const button = screen.getByTestId('more');
    await userEvent.hover(button);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('More actions');
    expect(button.id).toBeTruthy();
    expect(tooltip.id).toBeTruthy();
    expect(button.getAttribute('aria-describedby')).toBe(tooltip.id);

    await userEvent.click(button);
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toHaveAttribute('aria-labelledby', button.id);
  });
});

describe('MessageAction — explicit id', () => {
  it('keeps a consumer id on the button and still opens the tooltip', async () => {
    render(
      <MessageAction aria-label='Copy' id='custom' data-testid='copy'>
        <ThumbsUp />
      </MessageAction>,
    );
    const button = screen.getByTestId('copy');
    expect(button).toHaveAttribute('id', 'custom');
    await userEvent.hover(button);
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Copy');
    expect(button.getAttribute('aria-describedby')).toBe(tooltip.id);
  });
});

describe('MessageTimestamp', () => {
  it('renders a <time> with dateTime and the text', () => {
    render(
      <MessageTimestamp data-testid='ts' dateTime='2026-10-21T09:41:00Z'>
        2m ago
      </MessageTimestamp>,
    );
    const ts = screen.getByTestId('ts');
    expect(ts.tagName).toBe('TIME');
    expect(ts).toHaveAttribute('dateTime', '2026-10-21T09:41:00Z');
    expect(ts).toHaveAttribute('data-slot', 'message-timestamp');
    expect(ts).toHaveTextContent('2m ago');
  });
});

describe('MessageActions — test-id cascade', () => {
  it('derives --actions--action and --actions--timestamp from a parent cascade', () => {
    render(
      <TestIdProvider value='msg'>
        <MessageActions>
          <MessageAction aria-label='Copy'>
            <ThumbsUp />
          </MessageAction>
          <MessageTimestamp>now</MessageTimestamp>
        </MessageActions>
      </TestIdProvider>,
    );
    expect(screen.getByTestId('msg--actions')).toHaveAttribute('data-slot', 'message-actions');
    expect(screen.getByTestId('msg--actions--action').tagName).toBe('BUTTON');
    expect(screen.getByTestId('msg--actions--timestamp').tagName).toBe('TIME');
  });

  it('uses its own data-testid as the base when standalone', () => {
    render(
      <MessageActions data-testid='row'>
        <MessageAction aria-label='Copy'>
          <ThumbsUp />
        </MessageAction>
      </MessageActions>,
    );
    expect(screen.getByTestId('row--action').tagName).toBe('BUTTON');
  });

  it('lets a leaf data-testid win over the cascade', () => {
    render(
      <MessageActions data-testid='row'>
        <MessageAction aria-label='Copy' data-testid='copy'>
          <ThumbsUp />
        </MessageAction>
      </MessageActions>,
    );
    expect(screen.getByTestId('copy').tagName).toBe('BUTTON');
    expect(screen.queryByTestId('row--action')).toBeNull();
  });

  it('derives the tooltip test id from the action', async () => {
    render(
      <MessageActions data-testid='row'>
        <MessageAction aria-label='Copy' data-testid='copy'>
          <ThumbsUp />
        </MessageAction>
      </MessageActions>,
    );
    await userEvent.hover(screen.getByTestId('copy'));
    expect(await screen.findByTestId('copy--content')).toHaveTextContent('Copy');
  });

  it('keeps the DOM clean without a data-testid', () => {
    const { container } = render(
      <MessageActions>
        <MessageAction aria-label='Copy'>
          <ThumbsUp />
        </MessageAction>
      </MessageActions>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
  });
});
