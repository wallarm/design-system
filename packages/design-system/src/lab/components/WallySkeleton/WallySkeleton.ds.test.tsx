// components/WallySkeleton/WallySkeleton.test.tsx on the lab twin: only the import lines change.
import { createRef } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { WallySkeleton } from '.';
import { AgentAvatar } from '../../../components/AgentAvatar';

describe('WallySkeleton', () => {
  it('exposes one named loading status without interactive chat controls', () => {
    const { container } = render(<WallySkeleton />);

    expect(screen.getByRole('status', { name: 'Loading Wally' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.queryByRole('log')).toBeNull();
    expect(
      container.querySelector('button, input, textarea, select, a[href], [tabindex]'),
    ).toBeNull();
    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('forwards the ref and native attributes to the loading surface', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <WallySkeleton
        ref={ref}
        data-testid='loading'
        id='assistant-loading'
        className='rounded-16'
        aria-label='Loading assistant'
        data-analytics-id='assistant-loading'
      />,
    );

    const root = screen.getByRole('status', { name: 'Loading assistant' });
    expect(ref.current).toBe(root);
    expect(screen.getByTestId('loading')).toBe(root);
    expect(root).toHaveAttribute('id', 'assistant-loading');
    expect(root).toHaveAttribute('data-analytics-id', 'assistant-loading');
    expect(root).toHaveClass('rounded-16');
    expect(screen.getByTestId('loading--chat')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('loading--chat--header')).toBeInTheDocument();
    expect(screen.getByTestId('loading--chat--body')).toBeInTheDocument();
    expect(screen.getByTestId('loading--chat--footer')).toBeInTheDocument();
  });

  // WDS-203: the greeting's Wally is the 120 px character; the placeholder keeps its footprint, so the swap
  // from the skeleton to the empty chat does not move the greeting.
  it('sizes the Wally placeholder to the greeting character at 120 px', () => {
    render(<AgentAvatar agent='wally' seed='w' size={120} data-testid='wally' />);
    const wally = screen.getByTestId('wally');
    render(<WallySkeleton data-testid='loading' />);
    const box = screen.getByTestId('loading--wally');
    expect(box.style.getPropertyValue('--skeleton-width')).toBe(`${wally.getAttribute('width')}px`);
    expect(box.style.getPropertyValue('--skeleton-height')).toBe(
      `${wally.getAttribute('height')}px`,
    );
  });
});
