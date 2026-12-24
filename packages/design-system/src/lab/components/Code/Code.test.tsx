// The lab Code is the DS file re-exported. DS Code has no unit suite and its e2e spec is screenshots
// only, so this checks the twin against the DS: the same markup and look per variant, attributes on
// the real node, and the same public API.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Code';
import type { CodeProps as DsCodeProps } from '../../../components/Code/Code';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Stories from './Code.stories';
import * as LabIndex from './index';
import { Code, type CodeProps } from './index';

describe('Code', () => {
  it('renders a p with the DS defaults', () => {
    renderStory(Stories.Basic);
    const code = screen.getByTestId('code');
    expect(code.tagName).toBe('P');
    expect(code).toHaveClass('font-mono', 'text-base', 'font-normal', 'text-text-primary');
  });

  it('asChild puts the classes on the child', () => {
    renderStory(Stories.AsChild);
    const code = screen.getByTestId('code');
    expect(code.tagName).toBe('CODE');
    expect(code).toHaveClass('font-mono', 'text-sm', 'font-medium');
  });

  it('forwards attributes and ref to the root', () => {
    let node: HTMLParagraphElement | null = null;
    const ref = (el: HTMLParagraphElement | null) => {
      node = el;
    };
    render(<Code ref={ref} id='c' data-analytics-id='code-copy' data-testid='code' />);
    const code = screen.getByTestId('code');
    expect(code).toHaveAttribute('id', 'c');
    expect(code).toHaveAttribute('data-analytics-id', 'code-copy');
    expect(node).toBe(code);
  });
});

describe('look parity with components/Code', () => {
  const cases: DsCodeProps[] = [
    {},
    ...(['xs', 's', 'm', 'l'] as const).map(size => ({ size })),
    ...(['light', 'regular', 'medium', 'bold'] as const).map(weight => ({ weight })),
    ...(['primary', 'primary-alt', 'secondary', 'destructive'] as const).map(color => ({ color })),
    { italic: true, truncate: true, lineClamp: 2, className: 'mt-4' },
  ];

  it.each(cases)('%o', async props => {
    // The DS root has no data-slot of its own; lookParity pairs elements by it.
    expect(
      await lookParity(
        <Code data-slot='code' {...props}>
          x
        </Code>,
        <DsIndex.Code data-slot='code' {...props}>
          x
        </DsIndex.Code>,
      ),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const same: Equals<CodeProps, DsCodeProps> = true;
    expect(same).toBe(true);
  });
});
