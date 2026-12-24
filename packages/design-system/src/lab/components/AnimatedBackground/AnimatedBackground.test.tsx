// The lab AnimatedBackground (the DS one, re-exported). The DS has no unit suite and no e2e spec,
// so this pins the twin to the DS: the same markup and look per variant (the static DOM; the canvas
// frames and blob drift are the same engine and CSS), the attribute surface and ref on the root,
// aria-hidden and pointer pass-through, and the same public API.

import type { ReactElement } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/AnimatedBackground';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Stories from './AnimatedBackground.stories';
import * as LabIndex from './index';
import { AnimatedBackground, type AnimatedBackgroundProps } from './index';

// jsdom has no 2D canvas or matchMedia; the pixel engine only needs calls that do nothing, and
// draws one static frame under reduced motion (the static frame the look is compared on). The game
// loads its HUD font through document.fonts, which jsdom lacks too.
const noopContext = new Proxy({}, { get: () => () => undefined });
const getContext = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext');
const reducedMotion = (query: string) => ({
  matches: true,
  media: query,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
});
beforeEach(() => {
  // Defined rather than spied: the fake is no `RenderingContext` to the types, only to the engine.
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    writable: true,
    value: () => noopContext,
  });
  rs.stubGlobal('matchMedia', reducedMotion);
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { load: () => Promise.resolve([]) },
  });
});
afterEach(() => {
  rs.restoreAllMocks();
  if (getContext) Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', getContext);
  rs.unstubAllGlobals();
  Reflect.deleteProperty(document, 'fonts');
});

const markup = (tree: ReactElement): string => {
  const { container, unmount } = render(tree);
  const html = container.innerHTML;
  unmount();
  return html;
};

const cases: [string, AnimatedBackgroundProps][] = [
  ['pixel', {}],
  ['pixel with a card and game', { game: true, excludeCardSize: { width: 300, height: 200 } }],
  ['blur', { variant: 'blur' }],
  ['blur chat palette', { variant: 'blur', palette: 'chat' }],
];

describe('look parity with components/AnimatedBackground', () => {
  it.each(cases)('%s', async (_, props) => {
    expect(
      await lookParity(
        <AnimatedBackground className='h-screen' {...props} />,
        <DsIndex.AnimatedBackground className='h-screen' {...props} />,
      ),
    ).toBe('');
    expect(markup(<AnimatedBackground {...props} />)).toBe(
      markup(<DsIndex.AnimatedBackground {...props} />),
    );
  });

  it.each(cases)('%s with children', async (_, props) => {
    expect(
      await lookParity(
        <AnimatedBackground {...props}>
          <span>Card</span>
        </AnimatedBackground>,
        <DsIndex.AnimatedBackground {...props}>
          <span>Card</span>
        </DsIndex.AnimatedBackground>,
      ),
    ).toBe('');
  });
});

describe('AnimatedBackground', () => {
  it('pixel: a hidden canvas the pointer passes through', () => {
    renderStory(Stories.Pixel);
    const root = screen.getByTestId('animated-background');
    expect(root.tagName).toBe('CANVAS');
    expect(root).toHaveAttribute('data-slot', 'pixel-background');
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveClass('pointer-events-none', 'h-screen', 'w-screen');
  });

  it('pixel with children: the canvas takes the pointer while the game runs', () => {
    renderStory(Stories.PixelWithCard);
    const root = screen.getByTestId('animated-background');
    expect(root.tagName).toBe('DIV');
    expect(root.querySelector('canvas')).toHaveClass('pointer-events-auto');
    expect(root).toHaveTextContent('Sign In');
  });

  it('blur: a hidden mesh', () => {
    renderStory(Stories.Blur);
    expect(screen.getByTestId('animated-background')).toHaveAttribute(
      'data-slot',
      'blur-background',
    );
    expect(screen.getByTestId('animated-background')).toHaveAttribute('aria-hidden', 'true');
  });

  it.each(['pixel', 'blur'] as const)('%s forwards consumer attributes and ref', variant => {
    let node: HTMLElement | null = null;
    const ref = (el: HTMLElement | null) => {
      node = el;
    };
    render(
      <AnimatedBackground
        variant={variant}
        ref={ref}
        id='bg'
        className='mt-4'
        data-analytics-id='login-bg'
        data-analytics-props='{"page":"login"}'
        data-testid='animated-background'
      />,
    );
    const root = screen.getByTestId('animated-background');
    expect(root).toHaveAttribute('id', 'bg');
    expect(root).toHaveAttribute('data-analytics-id', 'login-bg');
    expect(root).toHaveAttribute('data-analytics-props', '{"page":"login"}');
    expect(root).toHaveClass('mt-4');
    expect(node).toBe(root);
  });
});

describe('Public API', () => {
  it('exports what the DS index exports, the same components', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.AnimatedBackground).toBe(DsIndex.AnimatedBackground);
    expect(LabIndex.PixelBackground).toBe(DsIndex.PixelBackground);
    expect(LabIndex.BlurBackground).toBe(DsIndex.BlurBackground);
    const same: Equals<AnimatedBackgroundProps, DsIndex.AnimatedBackgroundProps> = true;
    expect(same).toBe(true);
  });
});
