// The lab HttpMethod is the DS file re-exported. DS HttpMethod has no unit suite and its e2e spec
// is screenshots only, so this checks the twin against the DS: the same markup and look per method
// and size, attributes on the real node, and the same public API.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/HttpMethod';
import type { HttpMethodProps as DsHttpMethodProps } from '../../../components/HttpMethod/HttpMethod';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Stories from './HttpMethod.stories';
import * as LabIndex from './index';
import { HttpMethod, type HttpMethodProps } from './index';

describe('HttpMethod', () => {
  it('renders every known method as a code badge with its text', () => {
    renderStory(Stories.AllMethods);
    for (const method of [...LabIndex.HTTP_METHODS, 'OTHER']) {
      const badge = screen.getByTestId(`http-method-${method}`);
      expect(badge).toHaveTextContent(method);
      expect(badge).toHaveAttribute('data-method', method);
      expect(badge).toHaveAttribute('data-slot', 'badge');
    }
  });

  it('renders an unknown method verbatim', () => {
    renderStory(Stories.UnknownMethodFallsBackToSlate);
    expect(screen.getByTestId('http-method-TRACE')).toHaveTextContent('TRACE');
  });

  it('forwards attributes and ref to the root', () => {
    let node: HTMLDivElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <HttpMethod
        method='GET'
        ref={ref}
        id='m'
        data-analytics-id='endpoint-method'
        data-testid='http-method'
      />,
    );
    const badge = screen.getByTestId('http-method');
    expect(badge).toHaveAttribute('id', 'm');
    expect(badge).toHaveAttribute('data-analytics-id', 'endpoint-method');
    expect(node).toBe(badge);
  });
});

describe('look parity with components/HttpMethod', () => {
  const cases: DsHttpMethodProps[] = [
    ...[...DsIndex.HTTP_METHODS, 'TRACE'].map(method => ({ method })),
    { method: 'GET', size: 'large' },
    { method: 'DELETE', size: 'large', className: 'mt-4' },
  ];

  it.each(cases)('%o', async props => {
    expect(await lookParity(<HttpMethod {...props} />, <DsIndex.HttpMethod {...props} />)).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.HTTP_METHOD_COLOR).toBe(DsIndex.HTTP_METHOD_COLOR);
    const same: Equals<HttpMethodProps, DsHttpMethodProps> = true;
    expect(same).toBe(true);
  });
});
