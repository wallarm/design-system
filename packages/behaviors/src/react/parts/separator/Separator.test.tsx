// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { separator, separatorAttrs } from '../../../primitives/separator/separatorPrimitive';
import { Root as Separator } from './Separator';

describe('Separator primitive', () => {
  // packages/react/test/separator.test.tsx (`render` there, `asChild` here).
  it("a separator's rendered element follows a new orientation", () => {
    const line = (orientation: 'horizontal' | 'vertical') => (
      <Separator orientation={orientation} asChild>
        <hr title={orientation} />
      </Separator>
    );
    const { container, rerender } = render(line('horizontal'));
    rerender(line('vertical'));
    const hr = container.querySelector('hr');
    expect(hr).toHaveAttribute('data-slot', 'separator');
    expect(hr).toHaveAttribute('role', 'separator');
    expect(hr).toHaveAttribute('aria-orientation', 'vertical');
    expect(hr).toHaveAttribute('data-orientation', 'vertical');
    expect(hr).toHaveAttribute('title', 'vertical');
  });

  // tests/specs/separator.spec.ts
  it('a separator is announced with its orientation', () => {
    render(
      <>
        <Separator orientation='vertical' />
        <Separator />
      </>,
    );
    const [first, last] = screen.getAllByRole('separator');
    expect(first).toHaveAttribute('aria-orientation', 'vertical');
    expect(last).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it("a separator can't be focused", () => {
    render(<Separator />);
    expect(screen.getByRole('separator')).not.toHaveAttribute('tabindex');
  });

  it('a separator carries its orientation for styling', () => {
    render(
      <>
        <Separator orientation='vertical' />
        <Separator />
      </>,
    );
    const [first, last] = screen.getAllByRole('separator');
    expect(first).toHaveAttribute('data-orientation', 'vertical');
    expect(last).toHaveAttribute('data-orientation', 'horizontal');
  });

  // Ours: the option's documented contract.
  it('decorative is role=none with no aria-orientation, and data-orientation stays', () => {
    render(<Separator decorative orientation='vertical' data-testid='s' />);
    const el = screen.getByTestId('s');
    expect(el).toHaveAttribute('role', 'none');
    expect(el).not.toHaveAttribute('aria-orientation');
    expect(el).toHaveAttribute('data-orientation', 'vertical');
    expect(el).not.toHaveAttribute('decorative');
  });

  it('an unknown orientation falls back to horizontal', () => {
    // An untyped caller's value: the type only takes the two orientations.
    const options: Parameters<typeof separator.config.state>[0] = {};
    Reflect.set(options, 'orientation', 'diagonal');
    const { orientation } = separator.config.state(options);
    expect(orientation).toBe('horizontal');
  });

  it('renders the same on the server', () => {
    expect(renderToString(<Separator orientation='vertical' />)).toBe(
      '<div data-slot="separator" role="separator" aria-orientation="vertical" data-orientation="vertical"></div>',
    );
  });

  it('separatorAttrs gives the root attributes without the part (and no data-slot)', () => {
    expect(separatorAttrs(separator.config.state({ decorative: true }))).toEqual({
      role: 'none',
      'aria-orientation': undefined,
      'data-orientation': 'horizontal',
    });
  });

  it('agents never list it', () => {
    expect(separator.config.agent?.shown?.(separator.config.state({}))).toBe(false);
  });
});
