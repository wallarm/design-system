import { type KeyboardEvent, Profiler, StrictMode, useState } from 'react';
import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { destroyed, toggle, unbound } from '../tests/togglePrimitive';
import { createParts } from './createParts';
import { usePrimitive, useSlotState } from './usePrimitive';

const { Root, Item } = createParts(toggle, { root: 'button', item: 'span' });

function Controlled() {
  const [pressed, setPressed] = useState(true);
  return <Root pressed={pressed} onPressedChange={setPressed} aria-label='controlled' />;
}

function Readout({ pressed }: { pressed?: boolean }) {
  const handle = usePrimitive(toggle, { pressed });
  const state = useSlotState(handle, current => (current.pressed ? 'on' : 'off'));
  const onClick = () => handle.api.toggle();
  return (
    <button type='button' onClick={onClick}>
      {state}
    </button>
  );
}

function Frozen() {
  return <Root pressed={false} aria-label='frozen' />;
}

describe('createParts', () => {
  it('renders root with data-slot and role', () => {
    render(<Root data-testid='t'>Bold</Root>);
    const root = screen.getByRole('button', { name: 'Bold' });
    expect(root).toHaveAttribute('data-slot', 'toggle');
    expect(root).toHaveAttribute('aria-pressed', 'false');
    // Options are not DOM attributes.
    render(<Root defaultPressed data-testid='d' />);
    expect(screen.getByTestId('d')).not.toHaveAttribute('defaultpressed');
  });

  it('uncontrolled press toggles state; controlled value is honored', async () => {
    render(
      <>
        <Root>Plain</Root>
        <Controlled />
        <Frozen />
      </>,
    );
    const plain = screen.getByRole('button', { name: 'Plain' });
    await userEvent.click(plain);
    expect(plain).toHaveAttribute('aria-pressed', 'true');

    const controlled = screen.getByRole('button', { name: 'controlled' });
    expect(controlled).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(controlled);
    expect(controlled).toHaveAttribute('aria-pressed', 'false');

    const frozen = screen.getByRole('button', { name: 'frozen' });
    await userEvent.click(frozen);
    expect(frozen).toHaveAttribute('aria-pressed', 'false');
  });

  it('wires on handlers after the consumer and binds the element in its ref', async () => {
    unbound.length = 0;
    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.ctrlKey) event.preventDefault();
    };
    const { unmount } = render(<Root onKeyDown={onKeyDown}>k</Root>);
    const root = screen.getByRole('button', { name: 'k' });
    expect(root.dataset.bound).toBeTruthy();

    act(() => root.focus());
    await userEvent.keyboard('p');
    expect(root).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Control>}p{/Control}');
    expect(root).toHaveAttribute('aria-pressed', 'true');

    unmount();
    expect(unbound).toEqual([root.dataset.bound]);
  });

  it('useSlotState reads the store with controlled options over it', async () => {
    render(
      <>
        <Readout />
        <Readout pressed />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'off' }));
    expect(screen.getAllByRole('button', { name: 'on' })).toHaveLength(2);
    await userEvent.click(screen.getAllByRole('button', { name: 'on' })[1] as HTMLElement);
    expect(screen.getAllByRole('button', { name: 'on' })).toHaveLength(2);
  });

  it('cascades data-testid to parts and renders none without a base', () => {
    render(
      <>
        <Root data-testid='x'>
          <Item value='a'>a</Item>
          <Item value='b' data-testid='own'>
            b
          </Item>
        </Root>
        <Root>
          <Item value='c'>c</Item>
        </Root>
      </>,
    );
    expect(screen.getByText('a')).toHaveAttribute('data-testid', 'x--item');
    expect(screen.getByText('b')).toHaveAttribute('data-testid', 'own');
    expect(screen.getByText('c')).not.toHaveAttribute('data-testid');
    expect(screen.getByText('c')).toHaveAttribute('data-slot', 'toggle-item');
  });

  it('sets displayName from primitive and slot names', () => {
    expect(Root.displayName).toBe('ToggleRoot');
    expect(Item.displayName).toBe('ToggleItem');
  });

  it('throws a readable error when a part renders outside its root', () => {
    const { error } = console;
    console.error = () => undefined;
    try {
      expect(() => render(<Item value='a' />)).toThrow(
        '[behaviors] ToggleItem must be inside <ToggleRoot>',
      );
    } finally {
      console.error = error;
    }
  });

  it('re-renders only the parts whose attributes changed', async () => {
    const renders: string[] = [];
    const onRender = (id: string) => renders.push(id);
    render(
      <Root aria-label='r'>
        <Profiler id='a' onRender={onRender}>
          <Item value='a'>a</Item>
        </Profiler>
        <Profiler id='b' onRender={onRender}>
          <Item value='b'>b</Item>
        </Profiler>
      </Root>,
    );
    renders.length = 0;
    await userEvent.click(screen.getByRole('button', { name: 'r' }));
    expect(screen.getByText('a')).toHaveAttribute('data-on', '');
    expect(renders).toEqual(['a']);
  });

  it('keeps one instance per mounted root in StrictMode', async () => {
    destroyed.length = 0;
    const { unmount } = render(
      <StrictMode>
        <Root aria-label='s' />
      </StrictMode>,
    );
    const root = screen.getByRole('button', { name: 's' });
    await userEvent.click(root);
    expect(root).toHaveAttribute('aria-pressed', 'true');
    await act(() => Promise.resolve());
    expect(destroyed).toEqual([]);

    unmount();
    await act(() => Promise.resolve());
    expect(destroyed).toHaveLength(1);
  });
});
