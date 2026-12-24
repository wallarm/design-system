import { createRef } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { toggle, unbound } from '../tests/togglePrimitive';
import { createParts } from './createParts';
import { Slot } from './Slot';

const { Root, Item } = createParts(toggle, { root: 'button', item: 'span' });

describe('Slot', () => {
  it('asChild puts attrs, handlers and ref on the consumer element', async () => {
    unbound.length = 0;
    const calls: string[] = [];
    const ref = createRef<HTMLAnchorElement>();
    const onPressedChange = () => calls.push('built-in');
    const onClick = () => calls.push('user');

    render(
      <Root asChild onPressedChange={onPressedChange} data-testid='t'>
        {/* biome-ignore lint/a11y/useValidAnchor: asChild must carry a consumer link's own handler */}
        <a href='#x' className='own' onClick={onClick} ref={ref}>
          x
        </a>
      </Root>,
    );
    const link = screen.getByTestId('t');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('role', 'button');
    expect(link).toHaveAttribute('data-slot', 'toggle');
    expect(link).toHaveAttribute('href', '#x');
    expect(link).toHaveClass('own');
    expect(ref.current).toBe(link);

    await userEvent.click(link);
    expect(calls).toEqual(['user', 'built-in']);
    expect(link).toHaveAttribute('aria-pressed', 'true');
    // New attrs don't re-attach the merged ref, so `bind` ran once.
    expect(link.dataset.bound).toBeTruthy();
    expect(unbound).toEqual([]);
  });

  it('concatenates the slot and child className', () => {
    render(
      <Slot className='part' data-testid='s'>
        <span className='child'>x</span>
      </Slot>,
    );
    expect(screen.getByTestId('s')).toHaveAttribute('class', 'child part');
  });

  it('asChild keeps the child element own data-testid over the cascaded one', () => {
    render(
      <Root data-testid='t'>
        <Item value='a' asChild>
          <span data-testid='own'>a</span>
        </Item>
      </Root>,
    );
    expect(screen.getByTestId('own')).toHaveAttribute('data-slot', 'toggle-item');
    expect(screen.queryByTestId('t--item')).toBeNull();
  });
});
