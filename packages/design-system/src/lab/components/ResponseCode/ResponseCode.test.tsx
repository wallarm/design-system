// The lab ResponseCode is the DS files re-exported. The DS has no unit suite and its e2e spec is
// screenshots only (no scenarios to carry), so this pins the twin against the DS: the same exports,
// the category colours, attributes and ref on the real node, and look parity for every DS story case.
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/ResponseCode';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { ResponseCode, type ResponseCodeProps } from './index';
import * as Stories from './ResponseCode.stories';

describe('Public API', () => {
  it('exports what the DS index exports, the same values', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(ResponseCode).toBe(DsIndex.ResponseCode);
    expect(LabIndex.getResponseCodeCategory).toBe(DsIndex.getResponseCodeCategory);
    expect(LabIndex.RESPONSE_CODE_COLOR).toBe(DsIndex.RESPONSE_CODE_COLOR);
  });
});

describe('ResponseCode', () => {
  it('renders the code in a badge tagged with its category', () => {
    renderStory(Stories.AllCategories);
    expect(screen.getByTestId('code-200')).toHaveTextContent('200');
    expect(screen.getByTestId('code-200')).toHaveAttribute('data-slot', 'badge');
    expect(screen.getByTestId('code-100')).toHaveAttribute(
      'data-response-category',
      'informational',
    );
    expect(screen.getByTestId('code-200')).toHaveAttribute('data-response-category', 'success');
    expect(screen.getByTestId('code-300')).toHaveAttribute('data-response-category', 'redirection');
    expect(screen.getByTestId('code-400')).toHaveAttribute(
      'data-response-category',
      'client-error',
    );
    expect(screen.getByTestId('code-500')).toHaveAttribute(
      'data-response-category',
      'server-error',
    );
  });

  it('a mask takes its leading digit; an unknown code is printed verbatim', () => {
    renderStory(Stories.WildcardGroups);
    expect(screen.getByTestId('code-4xx')).toHaveAttribute(
      'data-response-category',
      'client-error',
    );
    renderStory(Stories.UnknownCodeFallsBackToSlate);
    expect(screen.getByTestId('code-unknown')).toHaveTextContent('???');
    expect(screen.getByTestId('code-unknown')).toHaveAttribute('data-response-category', 'unknown');
  });

  it('forwards attributes and ref to the badge', () => {
    let node: HTMLDivElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <ResponseCode
        ref={ref}
        code={404}
        id='rc'
        data-analytics-id='status'
        aria-label='Not found'
        data-testid='response-code'
      />,
    );
    const badge = screen.getByTestId('response-code');
    expect(badge).toHaveAttribute('id', 'rc');
    expect(badge).toHaveAttribute('data-analytics-id', 'status');
    expect(badge).toHaveAttribute('aria-label', 'Not found');
    expect(node).toBe(badge);
  });
});

describe('Look parity with components/ResponseCode', () => {
  const cases: ResponseCodeProps[] = [
    ...[100, 101, 200, 204, 301, 304, 404, 429, 500, 504, 0, 42, 999, '???'].map(code => ({
      code,
    })),
    ...['1XX', '2XX', '3XX', '4XX', '5XX', '40X'].map(code => ({ code })),
    ...[100, 200, 301, 404, 500].map(code => ({ code, size: 'large' as const })),
  ];

  it.each(cases)('%j', async props => {
    expect(await lookParity(<ResponseCode {...props} />, <DsIndex.ResponseCode {...props} />)).toBe(
      '',
    );
  });
});
