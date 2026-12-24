// The lab WallyIcon (the DS one, re-exported): the same look for every variant and size, the
// consumer attributes and ref on the svg, and the same public API as components/WallyIcon. The DS
// e2e spec is screenshots only, so there are no behavior scenarios to carry over.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { AgentGlyph } from '../../../components/AgentGlyph';
import * as DsIndex from '../../../components/WallyIcon';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { WallyIcon, type WallyIconProps } from './index';
import * as Stories from './WallyIcon.stories';

const variants = ['simple', 'circle'] as const;
const paths = (el: Element) => [...el.querySelectorAll('path')].map(p => p.getAttribute('d'));
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

describe('look parity with components/WallyIcon', () => {
  for (const variant of variants) {
    it.each(sizes)(`${variant}, size %s`, async size => {
      expect(
        await lookParity(
          <WallyIcon variant={variant} size={size} />,
          <DsIndex.WallyIcon variant={variant} size={size} />,
        ),
      ).toBe('');
    });
  }

  it('defaults and className', async () => {
    expect(
      await lookParity(<WallyIcon className='ml-4' />, <DsIndex.WallyIcon className='ml-4' />),
    ).toBe('');
  });
});

describe('WallyIcon', () => {
  it('renders the simple mark at md by default', () => {
    renderStory(Stories.Basic, Stories.Basic.args);
    const icon = screen.getByTestId('wally-icon');
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon).toHaveAttribute('viewBox', '-8 -14 136 128');
    expect(icon).toHaveAttribute('data-slot', 'wally-icon');
    expect(icon).toHaveClass('w-auto');
  });

  it('renders both variants and every size', () => {
    renderStory(Stories.Sizes);
    for (const size of sizes) {
      expect(screen.getByTestId(`wally-icon-circle-${size}`)).toHaveAttribute(
        'data-slot',
        'wally-icon',
      );
    }
    renderStory(Stories.Styles, Stories.Styles.args);
    expect(screen.getByTestId('wally-icon-simple').innerHTML).not.toBe(
      screen.getByTestId('wally-icon-circle').innerHTML,
    );
  });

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

  it('forwards consumer attributes, className and ref to the svg', () => {
    let node: SVGSVGElement | null = null;
    const ref = (el: SVGSVGElement | null) => {
      node = el;
    };
    render(
      <WallyIcon
        ref={ref}
        id='wally'
        aria-label='Wally'
        className='ml-4'
        data-analytics-id='assistant-wally'
        data-testid='wally-icon'
      />,
    );
    const icon = screen.getByTestId('wally-icon');
    expect(icon).toHaveAttribute('id', 'wally');
    expect(icon).toHaveAttribute('aria-label', 'Wally');
    expect(icon).toHaveAttribute('data-analytics-id', 'assistant-wally');
    expect(icon).toHaveClass('ml-4');
    expect(node).toBe(icon);
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.WallyIcon).toBe(DsIndex.WallyIcon);
    const same: Equals<WallyIconProps, DsIndex.WallyIconProps> = true;
    expect(same).toBe(true);
  });
});
