// The lab Loader (the DS one, re-exported). DS Loader has no unit suite and its e2e spec is
// screenshots only (taken with animations disabled), so this checks the twin against the DS: the
// same markup per type, size, colour and track, the test id on the svg, and the same public API.
// The svg has no data-slot for lookParity to pair by, so the markup is compared whole too.

import type { ReactElement } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Loader';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { Loader, type LoaderProps } from './index';
import * as Stories from './Loader.stories';

const markup = (tree: ReactElement): string => {
  const { container, unmount } = render(tree);
  const html = container.innerHTML;
  unmount();
  return html;
};

const cases: LoaderProps[] = [
  {},
  ...(['circle', 'sonner'] as const).flatMap(type =>
    (['sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const).map(size => ({ type, size })),
  ),
  ...(['circle', 'sonner'] as const).flatMap(type =>
    (['primary', 'primary-alt', 'primary-alt-fixed', 'brand', 'danger'] as const).map(color => ({
      type,
      color,
    })),
  ),
  { background: false },
  { type: 'sonner', background: false },
];

describe('look parity with components/Loader', () => {
  it.each(cases)('%o', async props => {
    expect(
      await lookParity(
        <div data-slot='loader'>
          <Loader {...props} />
        </div>,
        <div data-slot='loader'>
          <DsIndex.Loader {...props} />
        </div>,
      ),
    ).toBe('');
    expect(markup(<Loader {...props} />)).toBe(markup(<DsIndex.Loader {...props} />));
  });
});

describe('Loader', () => {
  it('renders a spinning svg with the DS defaults', () => {
    renderStory(Stories.Basic);
    const loader = screen.getByTestId('loader');
    expect(loader.tagName.toLowerCase()).toBe('svg');
    expect(loader).toHaveAttribute('data-role', 'spinner');
    expect(loader).toHaveClass('animate-spin', 'size-24');
  });

  it('drops the track ring with background={false}', () => {
    renderStory(Stories.CircleBackground);
    expect(screen.getByTestId('loader-track').querySelectorAll('path')).toHaveLength(2);
    expect(screen.getByTestId('loader-no-track').querySelectorAll('path')).toHaveLength(1);
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Loader).toBe(DsIndex.Loader);
    const same: Equals<LoaderProps, DsIndex.LoaderProps> = true;
    expect(same).toBe(true);
  });
});
