import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { AgentGlyph } from '../AgentGlyph';
import { WallyIcon } from './WallyIcon';

const paths = (el: Element) => [...el.querySelectorAll('path')].map(p => p.getAttribute('d'));

describe('WallyIcon', () => {
  it('draws the Wally glyph that AgentGlyph draws', () => {
    render(<AgentGlyph agent='wally' size={24} data-testid='glyph' />);
    render(<WallyIcon data-testid='icon' />);
    const glyph = screen.getByTestId('glyph');
    const icon = screen.getByTestId('icon');
    expect(paths(icon)).toEqual(paths(glyph));
    expect(icon.getAttribute('viewBox')).toBe(glyph.getAttribute('viewBox'));
  });

  it('puts the glyph on a round badge in the circle variant', () => {
    render(<WallyIcon variant='circle' size='xl' data-testid='icon' />);
    const icon = screen.getByTestId('icon');
    expect(icon.querySelector('circle')).toBeTruthy();
    expect(icon.querySelectorAll('g path').length).toBeGreaterThan(0);
  });

  it('passes extra attributes to the svg', () => {
    render(<WallyIcon aria-label='Wally' data-testid='wally' />);
    expect(screen.getByTestId('wally').getAttribute('aria-label')).toBe('Wally');
  });
});
