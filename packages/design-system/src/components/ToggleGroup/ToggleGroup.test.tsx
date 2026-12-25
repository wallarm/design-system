import { createRef } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { ToggleGroup, ToggleGroupItem } from './index';

describe('ToggleGroup', () => {
  it('toggles several independent values and forwards the Ark payload', async () => {
    const user = userEvent.setup();
    const onValueChange = rs.fn();
    render(
      <ToggleGroup aria-label='Options' defaultValue={['a']} onValueChange={onValueChange}>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
        <ToggleGroupItem value='b'>Beta</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group', { name: 'Options' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Beta' }));
    expect(onValueChange).toHaveBeenLastCalledWith({ value: ['a', 'b'] });
    await user.click(screen.getByRole('button', { name: 'Alpha' }));
    expect(onValueChange).toHaveBeenLastCalledWith({ value: ['b'] });
    expect(screen.getByRole('button', { name: 'Alpha' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Beta' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps controlled values and updates from the parent', async () => {
    const user = userEvent.setup();
    const change = rs.fn();
    const { rerender } = render(
      <ToggleGroup value={[]} onValueChange={change}>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
      </ToggleGroup>,
    );
    await user.click(screen.getByRole('button'));
    expect(change).toHaveBeenCalledWith({ value: ['a'] });
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
    rerender(
      <ToggleGroup value={['a']}>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('preserves joined geometry and allows spaced and ghost press feedback', () => {
    const { rerender } = render(
      <ToggleGroup className='gap-4' data-testid='group'>
        <ToggleGroupItem value='a' className='text-xs'>
          Alpha
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByTestId('group')).toHaveClass('gap-4');
    expect(screen.getByRole('button')).toHaveClass('active:not-disabled:scale-none', 'text-xs');
    expect(screen.getByRole('button')).not.toHaveClass('active:not-disabled:scale-[.97]');
    rerender(
      <ToggleGroup attached={false}>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByRole('button')).toHaveClass('active:not-disabled:scale-[.97]');
    rerender(
      <ToggleGroup variant='ghost'>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group')).toHaveClass('gap-2');
    expect(screen.getByRole('button')).not.toHaveClass('not-first:-ms-px');
  });

  it('cascades test IDs with overrides and leaves unrequested IDs absent', () => {
    const { rerender } = render(
      <ToggleGroup data-testid='group'>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
        <ToggleGroupItem value='b' data-testid='override'>
          Beta
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByTestId('group')).toHaveAttribute('data-slot', 'toggle-group');
    expect(screen.getByTestId('group--item')).toHaveAttribute('data-slot', 'toggle-group-item');
    expect(screen.getByTestId('override')).toHaveTextContent('Beta');
    rerender(
      <ToggleGroup>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group')).not.toHaveAttribute('data-testid');
    expect(screen.getByRole('button')).not.toHaveAttribute('data-testid');
  });

  it('forwards attributes, refs, and composed events to the button', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLButtonElement>();
    const onClick = rs.fn();
    const captured = captureAnalyticsClicks();
    const payload = '{ "option": "alpha" }';
    render(
      <ToggleGroup>
        <ToggleGroupItem
          value='a'
          id='alpha'
          ref={ref}
          onClick={onClick}
          data-analytics-id='alpha'
          data-analytics-props={payload}
        >
          Alpha
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    const button = screen.getByRole('button');
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('id', 'alpha');
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('data-analytics-props', payload);
    expect(captured).toHaveBeenCalledWith('alpha');
  });

  it('disables items at group and item level', async () => {
    const user = userEvent.setup();
    const onClick = rs.fn();
    const { rerender } = render(
      <ToggleGroup>
        <ToggleGroupItem value='a' disabled onClick={onClick}>
          Alpha
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    await user.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
    rerender(
      <ToggleGroup disabled>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('enters once with Tab and navigates without selecting, skipping disabled items', async () => {
    const user = userEvent.setup();
    render(
      <>
        <ToggleGroup aria-label='Options'>
          <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
          <ToggleGroupItem value='b' disabled>
            Beta
          </ToggleGroupItem>
          <ToggleGroupItem value='c'>Gamma</ToggleGroupItem>
        </ToggleGroup>
        <button>After</button>
      </>,
    );
    await user.tab();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Alpha' })).toHaveFocus());
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Gamma' })).toHaveFocus());
    expect(screen.getByRole('button', { name: 'Gamma' })).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard('{Home}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Alpha' })).toHaveFocus());
    await user.keyboard('{End}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Gamma' })).toHaveFocus());
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Gamma' })).toHaveAttribute('aria-pressed', 'true');
    await user.tab();
    await waitFor(() => expect(screen.getByRole('button', { name: 'After' })).toHaveFocus());
  });

  it('uses vertical arrows and reverses horizontal arrows in RTL', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <ToggleGroup orientation='vertical'>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
        <ToggleGroupItem value='b'>Beta</ToggleGroupItem>
      </ToggleGroup>,
    );
    await user.click(screen.getByRole('button', { name: 'Alpha' }));
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Beta' })).toHaveFocus());
    await user.keyboard('{ArrowUp}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Alpha' })).toHaveFocus());
    rerender(
      <ToggleGroup dir='rtl'>
        <ToggleGroupItem value='a'>Alpha</ToggleGroupItem>
        <ToggleGroupItem value='b'>Beta</ToggleGroupItem>
      </ToggleGroup>,
    );
    await user.keyboard('{ArrowLeft}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Beta' })).toHaveFocus());
  });
});
