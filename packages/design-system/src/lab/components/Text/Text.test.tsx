// The lab Text is the DS file re-exported. The DS has no unit suite for it; this pins the oracle
// (same export, same look for every variant) and the analytics contract on the root.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Text';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { Text, type TextProps } from './index';
import * as Stories from './Text.stories';

describe('Text', () => {
  it('is the DS component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Text).toBe(DsIndex.Text);
  });

  it('forwards consumer attributes and the ref to the root', () => {
    let node: HTMLElement | null = null;
    const ref = (el: HTMLElement | null) => {
      node = el;
    };
    render(
      <Text
        ref={ref}
        id='t'
        data-testid='text'
        data-analytics-id='intro'
        data-analytics-props='{"a":1}'
      >
        Body
      </Text>,
    );
    const text = screen.getByTestId('text');
    expect(text.tagName).toBe('P');
    expect(text).toHaveAttribute('id', 't');
    expect(text).toHaveAttribute('data-analytics-id', 'intro');
    expect(text).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(node).toBe(text);
  });

  it('asChild puts the typography on the child', () => {
    renderStory(Stories.AsChild);
    const span = screen.getByTestId('lab-as-child');
    expect(span.tagName).toBe('SPAN');
    expect(span).toHaveClass('text-base', 'font-medium');
  });

  it('the stories render each size', () => {
    renderStory(Stories.Sizes);
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      expect(screen.getByTestId(`lab-size-${size}`)).toBeVisible();
    }
  });
});

describe('look parity with components/Text', () => {
  const cases: TextProps[] = [
    {},
    { size: 'xs', weight: 'light', color: 'secondary' },
    { size: 'xl', weight: 'bold', color: 'danger', align: 'center' },
    { truncate: true, inline: true, grow: true },
    { decoration: 'dashed', lineHeight: 'tight', textTransform: 'uppercase', lineClamp: 2 },
  ];

  it.each(cases)('%o', async props => {
    // The DS root has no data-slot of its own; lookParity pairs elements by it.
    expect(
      await lookParity(
        <Text data-slot='text' {...props}>
          Body
        </Text>,
        <DsIndex.Text data-slot='text' {...props}>
          Body
        </DsIndex.Text>,
      ),
    ).toBe('');
  });
});
