// The lab Logo (the DS one, re-exported): the same look for every type, colour and size, the
// consumer attributes and ref on the svg, and the same public API as components/Logo.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Logo';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { Logo, type LogoProps } from './index';
import * as Stories from './Logo.stories';

const types = ['icon', 'wordmark', 'full'] as const;
const colors = ['default', 'white', 'full-white'] as const;
const sizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;

describe('look parity with components/Logo', () => {
  for (const type of types) {
    for (const color of colors) {
      it(`${type}, ${color}`, async () => {
        expect(
          await lookParity(
            <Logo type={type} color={color} />,
            <DsIndex.Logo type={type} color={color} />,
          ),
        ).toBe('');
      });
    }
  }

  it.each(sizes)('size %s', async size => {
    expect(await lookParity(<Logo size={size} />, <DsIndex.Logo size={size} />)).toBe('');
  });
});

describe('Logo', () => {
  it('renders the full lockup by default', () => {
    renderStory(Stories.Basic, Stories.Basic.args);
    const logo = screen.getByTestId('logo');
    expect(logo.tagName.toLowerCase()).toBe('svg');
    expect(logo).toHaveAttribute('viewBox', '0 0 118 20');
    expect(logo).toHaveClass('h-[20px]', 'w-auto');
  });

  it('renders each form with its viewBox', () => {
    renderStory(Stories.Types, Stories.Types.args);
    expect(screen.getByTestId('logo-icon')).toHaveAttribute('viewBox', '0 0 34 20');
    expect(screen.getByTestId('logo-wordmark')).toHaveAttribute('viewBox', '0 0 75 20');
    expect(screen.getByTestId('logo-full')).toHaveAttribute('viewBox', '0 0 118 20');
  });

  it('forwards consumer attributes, className and ref to the svg', () => {
    let node: SVGSVGElement | null = null;
    const ref = (el: SVGSVGElement | null) => {
      node = el;
    };
    render(
      <Logo
        ref={ref}
        id='brand'
        aria-label='Wallarm'
        className='ml-4'
        data-analytics-id='header-logo'
        data-testid='logo'
      />,
    );
    const logo = screen.getByTestId('logo');
    expect(logo).toHaveAttribute('id', 'brand');
    expect(logo).toHaveAttribute('aria-label', 'Wallarm');
    expect(logo).toHaveAttribute('data-analytics-id', 'header-logo');
    expect(logo).toHaveAttribute('data-slot', 'logo');
    expect(logo).toHaveClass('ml-4');
    expect(node).toBe(logo);
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Logo).toBe(DsIndex.Logo);
    const same: Equals<LogoProps, DsIndex.LogoProps> = true;
    expect(same).toBe(true);
  });
});
