// The lab UtilityPage (the DS one, re-exported): the same look per story, the consumer attributes
// and ref on the root, the lab Buttons in the action column, and the same public API as
// components/UtilityPage. The DS e2e spec is screenshots only, so there are no behavior scenarios.

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/UtilityPage';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { UtilityPage, type UtilityPageProps } from './index';
import * as Stories from './UtilityPage.stories';

// jsdom has no 2D canvas or matchMedia; the AnimatedBackground engine only needs calls that do
// nothing, and draws one static frame under reduced motion (as the DS e2e spec takes it).
const getContext = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext');
const reducedMotion = (query: string) => ({
  matches: true,
  media: query,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
});
beforeEach(() => {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    writable: true,
    value: () => new Proxy({}, { get: () => () => undefined }),
  });
  rs.stubGlobal('matchMedia', reducedMotion);
});
afterEach(() => {
  if (getContext) Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', getContext);
  rs.restoreAllMocks();
  rs.unstubAllGlobals();
});

const copy = { title: '404', subtitle: 'Page not found.', description: 'Check the link.' };

describe('look parity with components/UtilityPage', () => {
  it('with an action', async () => {
    expect(
      await lookParity(
        <UtilityPage {...copy} className='mt-4'>
          <span>Go</span>
        </UtilityPage>,
        <DsIndex.UtilityPage {...copy} className='mt-4'>
          <span>Go</span>
        </DsIndex.UtilityPage>,
      ),
    ).toBe('');
  });

  it('without children', async () => {
    expect(await lookParity(<UtilityPage {...copy} />, <DsIndex.UtilityPage {...copy} />)).toBe('');
  });
});

describe('UtilityPage', () => {
  it('renders the copy and the lab buttons', () => {
    renderStory(Stories.Error500, Stories.Error500.args);
    const page = screen.getByTestId('utility-page');
    expect(page).toHaveAttribute('data-slot', 'utility-page');
    expect(page).toHaveClass('min-h-screen', 'bg-component-app-shell-bg');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('500');
    expect(page).toHaveTextContent('Something broke.');
    expect(screen.getByTestId('utility-page-status').tagName).toBe('BUTTON');
  });

  it('leaves out the action column without children', () => {
    render(<UtilityPage {...copy} data-testid='utility-page' />);
    expect(screen.getByTestId('utility-page')).not.toHaveTextContent('Go');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('forwards consumer attributes, className and ref to the root', () => {
    let node: HTMLDivElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <UtilityPage
        {...copy}
        ref={ref}
        id='not-found'
        className='mt-4'
        data-analytics-id='utility-404'
        data-testid='utility-page'
      />,
    );
    const page = screen.getByTestId('utility-page');
    expect(page).toHaveAttribute('id', 'not-found');
    expect(page).toHaveAttribute('data-analytics-id', 'utility-404');
    expect(page).toHaveClass('mt-4');
    expect(node).toBe(page);
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.UtilityPage).toBe(DsIndex.UtilityPage);
    const same: Equals<UtilityPageProps, DsIndex.UtilityPageProps> = true;
    expect(same).toBe(true);
  });
});
