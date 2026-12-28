// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/gauge.test.ts ("progress parts", "progress labels") and
// gauge-value-hidden.test.ts (titles upstream's). Ours: an instance is `progress.create`, parts are
// read with `partAttrs`/`partState`, labels bind through React, inline styles are style objects;
// the last describe (`valueText`, `live`, rendering) is ours.

import { useState } from 'react';

import { describe, expect, test } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { progress } from '../../../primitives/progress/progressPrimitive';
import { partAttrs, partState } from '../../../testing/parts';
import { Indicator, Label, Root, Track, Value } from './Progress';

const bar = (options: Parameters<typeof progress.create>[0]) => progress.create(options, 'p');

describe('progress parts', () => {
  test('a progress bar reads its range and value', () => {
    const instance = bar({ value: 40 });
    expect(partAttrs(instance, 'root')).toMatchObject({
      role: 'progressbar',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': '40',
      'aria-valuetext': '40%',
      'data-progressing': '',
    });
    expect(partAttrs(instance, 'indicator').style).toEqual({
      insetInlineStart: '0',
      width: '40%',
    });
  });

  test('an indeterminate progress bar has no value', () => {
    const instance = bar({ value: null });
    expect(partAttrs(instance, 'root')['aria-valuenow']).toBeUndefined();
    expect(partAttrs(instance, 'root')['aria-valuetext']).toBeUndefined();
    expect(partAttrs(instance, 'root')['data-indeterminate']).toBe('');
    expect(partAttrs(instance, 'indicator').style).toBeUndefined();
    expect(partState(instance, 'root')).toMatchObject({ status: 'indeterminate' });
  });

  test('a progress bar at its maximum is complete', () => {
    const instance = bar({ value: 100 });
    expect(partAttrs(instance, 'track')).toMatchObject({ 'data-complete': '' });
    expect(partState(instance, 'root')).toMatchObject({ status: 'complete' });
  });

  test('a value label replaces the formatted value for screen readers', () => {
    const instance = bar({
      value: 3,
      max: 12,
      getValueLabel: (value, { formatted }) => `${value} of 12 files (${formatted})`,
    });
    expect(partAttrs(instance, 'root')['aria-valuetext']).toBe('3 of 12 files (25%)');
  });

  test('the visible value of a progress bar is hidden from screen readers', () => {
    for (const value of [0, 40, null]) {
      expect(partAttrs(bar({ value }), 'value')).toMatchObject({ 'aria-hidden': 'true' });
    }
  });
});

describe('progress labels', () => {
  test('the bar stays named while any of its labels is on the page', () => {
    function Bar() {
      const [labels, setLabels] = useState(2);
      return (
        <Root value={40} aria-label={labels ? undefined : 'Upload'} data-testid='bar'>
          {labels > 0 && <Label>Upload</Label>}
          {labels > 1 && <Label>Files</Label>}
          <button type='button' onClick={() => setLabels(labels - 1)}>
            less
          </button>
        </Root>
      );
    }
    render(<Bar />);
    const root = screen.getByTestId('bar');
    const id = root.getAttribute('aria-labelledby');
    expect(id).toBeTruthy();
    fireEvent.click(screen.getByText('less'));
    expect(screen.getByTestId('bar').getAttribute('aria-labelledby')).toBe(id);
    fireEvent.click(screen.getByText('less'));
    expect(screen.getByTestId('bar').hasAttribute('aria-labelledby')).toBe(false);
  });
});

// UI SDK 387c19c0 (packages/vue/test/gauge-label.test.ts, first-write.test.ts): a reference
// outranks aria-label, so a made one gives way to the author's name, on the server too.
describe('UI SDK 387c19c0 author label', () => {
  test('a progress named with aria-label keeps that name when a label shows after mount', () => {
    const { rerender } = render(<Root value={40} aria-label='Upload' data-testid='bar' />);
    rerender(
      <Root value={40} aria-label='Upload' data-testid='bar'>
        <Label>Files</Label>
      </Root>,
    );
    const root = screen.getByTestId('bar');
    expect(root.getAttribute('aria-label')).toBe('Upload');
    expect(root.hasAttribute('aria-labelledby')).toBe(false);
  });

  test("the server's HTML names the bar with the author's aria-label, not a made reference", () => {
    const html = renderToString(
      <Root value={40} aria-label='Upload'>
        <Label>Files</Label>
      </Root>,
    );
    expect(html).toContain('aria-label="Upload"');
    expect(html).not.toContain('aria-labelledby');
  });

  test('a blank aria-label names nothing, so the label still does', () => {
    const blank = '';
    render(
      <Root value={40} aria-label={blank} data-testid='bar'>
        <Label>Files</Label>
      </Root>,
    );
    expect(screen.getByTestId('bar').getAttribute('aria-labelledby')).toBe(
      screen.getByText('Files').id,
    );
  });
});

describe('progress, ours', () => {
  test('a value outside the bounds reads as the nearest bound; NaN as 0', () => {
    expect(partAttrs(bar({ value: 150 }), 'root')).toMatchObject({
      'aria-valuenow': '100',
      'aria-valuetext': '100%',
      'data-complete': '',
    });
    expect(partAttrs(bar({ value: -5 }), 'indicator').style).toMatchObject({ width: '0%' });
    expect(partAttrs(bar({ value: Number.NaN }), 'root')['aria-valuenow']).toBe('0');
  });

  test('valueText: false leaves aria-valuetext off', () => {
    expect(
      partAttrs(bar({ value: 40, valueText: false }), 'root')['aria-valuetext'],
    ).toBeUndefined();
  });

  test('a live value is a polite live region, not hidden', () => {
    const instance = bar({ value: 40 });
    const attrs = partAttrs(instance, 'value', { live: true });
    expect(attrs['aria-live']).toBe('polite');
    expect(attrs['aria-hidden']).toBeUndefined();
  });

  test('renders the parts, the value text and --progress-value', () => {
    render(
      <Root value={30} max={60} aria-label='Upload' data-testid='bar'>
        <Track>
          <Indicator data-testid='fill' />
        </Track>
        <Value data-testid='value' />
      </Root>,
    );
    const root = screen.getByRole('progressbar', { name: 'Upload' });
    expect(root.style.getPropertyValue('--progress-value')).toBe('50%');
    expect(root).toHaveAttribute('aria-valuetext', '50%');
    expect(screen.getByTestId('fill').style.width).toBe('50%');
    expect(screen.getByTestId('value')).toHaveTextContent('50%');
    expect(screen.getByTestId('value')).toHaveAttribute('aria-hidden', 'true');
  });

  test('the server names the bar by its label', () => {
    const html = renderToString(
      <Root value={40}>
        <Label>Upload</Label>
      </Root>,
    );
    const labelledby = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(labelledby).toBeTruthy();
    expect(html).toContain(`id="${labelledby}"`);
  });
});
