import { afterEach, describe, expect, it } from '@rstest/core';
import type { Virtualizer } from '@tanstack/react-virtual';
import { render, screen, waitFor } from '@testing-library/react';
import { measureVirtualElement } from '../../utils/measureVirtualElement';
import { CodeSnippetCode } from './CodeSnippetCode';
import { CodeSnippetContent } from './CodeSnippetContent';
import { CodeSnippetRoot } from './CodeSnippetRoot';
import { VirtualizedSpacer } from './internal/VirtualizedSpacer';

describe('VirtualizedSpacer', () => {
  it('renders a div with the given height', () => {
    const { container } = render(<VirtualizedSpacer height={100} />);
    const div = container.firstElementChild;
    expect(div).not.toBeNull();
    expect(div).toHaveStyle({ height: '100px' });
  });

  it('renders nothing when height is 0', () => {
    const { container } = render(<VirtualizedSpacer height={0} />);
    expect(container.firstElementChild).toBeNull();
  });

  it('renders nothing when height is negative', () => {
    const { container } = render(<VirtualizedSpacer height={-10} />);
    expect(container.firstElementChild).toBeNull();
  });
});

describe('measureVirtualElement', () => {
  it('returns borderBoxSize from entry when ResizeObserver entry is provided', () => {
    const fakeEntry = { borderBoxSize: [{ blockSize: 24 }] } as unknown as ResizeObserverEntry;
    const fakeElement = document.createElement('div');
    fakeElement.setAttribute('data-index', '0');

    const fakeInstance = {
      indexFromElement: () => 0,
      measurementsCache: [{ size: 20 }],
      options: { estimateSize: () => 20 },
      scrollElement: document.createElement('div'),
    } as unknown as Virtualizer<Element, Element>;

    // When entry is provided, it delegates to TanStack's measureElement
    // which reads borderBoxSize[0].blockSize → 24
    const result = measureVirtualElement(fakeElement, fakeEntry, fakeInstance);
    expect(result).toBe(24);
  });

  it('returns cached size when no entry is provided', () => {
    const fakeElement = document.createElement('div');
    fakeElement.setAttribute('data-index', '0');

    const fakeInstance = {
      indexFromElement: () => 0,
      measurementsCache: [{ size: 42 }],
      options: { estimateSize: () => 20 },
    } as unknown as Virtualizer<Element, Element>;

    const result = measureVirtualElement(fakeElement, undefined, fakeInstance);
    expect(result).toBe(42);
  });

  it('returns estimated size when no entry and no cache', () => {
    const fakeElement = document.createElement('div');
    fakeElement.setAttribute('data-index', '5');

    const fakeInstance = {
      indexFromElement: () => 5,
      measurementsCache: [],
      options: { estimateSize: () => 20 },
    } as unknown as Virtualizer<Element, Element>;

    const result = measureVirtualElement(fakeElement, undefined, fakeInstance);
    expect(result).toBe(20);
  });
});

describe('CodeSnippet virtualized rendering', () => {
  // jsdom has no layout engine — offsetWidth/offsetHeight are always 0.
  // TanStack Virtual reads offsetHeight on the scroll element to determine
  // how many items fit. The stub below gives every element a 400×800 layout
  // so the virtualizer produces a bounded window of items.
  const originalOffsetHeight = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetHeight',
  );
  const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');

  afterEach(() => {
    if (originalOffsetHeight)
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
    if (originalOffsetWidth)
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth);
  });

  /** Stub offsetWidth/offsetHeight so the virtualizer sees a non-zero container. */
  const stubLayout = () => {
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get: () => 400,
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: () => 800,
    });
  };

  it('mounts without errors when virtualized is set', () => {
    const code = Array.from({ length: 100 }, (_, i) => `line ${i + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} data-testid='snippet'>
        <CodeSnippetContent virtualized className='h-[200px]'>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    expect(screen.getByTestId('snippet--content')).toHaveAttribute(
      'data-slot',
      'code-snippet-content',
    );
  });

  it('renders the code-snippet-code data-slot', () => {
    const code = Array.from({ length: 50 }, (_, i) => `line ${i + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} data-testid='snippet'>
        <CodeSnippetContent virtualized className='h-[200px]'>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    const codeSlot = screen.getByTestId('snippet--code');
    expect(codeSlot).toHaveAttribute('data-slot', 'code-snippet-code');
  });

  it('renders with wrapLines and virtualized without crashing', () => {
    const code = Array.from({ length: 100 }, (_, i) => `line ${i + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} data-testid='snippet' wrapLines>
        <CodeSnippetContent virtualized className='h-[200px]'>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    expect(screen.getByTestId('snippet--content')).toBeInTheDocument();
    expect(screen.getByTestId('snippet--code')).toBeInTheDocument();
  });

  it('renders a bounded window of items when scroll element has layout', async () => {
    stubLayout();

    const totalLines = 100;
    const code = Array.from({ length: totalLines }, (_, i) => `line ${i + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} data-testid='snippet'>
        <CodeSnippetContent virtualized className='h-[400px]'>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    // After mount the virtualizer observes the scroll element's offsetHeight
    // (stubbed to 400px), calculates the visible range and triggers a re-render.
    // Each code line renders a div.leading-sm inside <code>; in non-wrap mode
    // there is no data-index wrapper (measureElement is only set for wrap).
    const codeEl = screen.getByTestId('snippet--code').querySelector('code')!;

    await waitFor(() => {
      const lines = codeEl.querySelectorAll('.leading-sm');
      expect(lines.length).toBeGreaterThan(0);
    });

    const lineCount = codeEl.querySelectorAll('.leading-sm').length;
    // With 400px container / 20px line height = 20 visible + 10 overscan = ~30.
    // Must be fewer than the total 100 lines to prove virtualization works.
    expect(lineCount).toBeGreaterThan(0);
    expect(lineCount).toBeLessThan(totalLines);
  });
});
