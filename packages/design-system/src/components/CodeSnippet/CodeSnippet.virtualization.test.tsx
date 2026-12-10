import { describe, expect, it } from '@rstest/core';
import type { Virtualizer } from '@tanstack/react-virtual';
import { render, screen } from '@testing-library/react';
import { CodeSnippetCode } from './CodeSnippetCode';
import { CodeSnippetContent } from './CodeSnippetContent';
import { CodeSnippetRoot } from './CodeSnippetRoot';
import { VirtualizedSpacer } from './internal/VirtualizedSpacer';
import { measureCodeLineElement } from './lib/measureCodeLineElement';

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

describe('measureCodeLineElement', () => {
  it('delegates to measureElement when ResizeObserver entry is provided', () => {
    const fakeEntry = { borderBoxSize: [{ blockSize: 24 }] } as unknown as ResizeObserverEntry;
    const fakeElement = document.createElement('div');
    fakeElement.setAttribute('data-index', '0');

    const fakeInstance = {
      indexFromElement: () => 0,
      measurementsCache: [{ size: 20 }],
      options: { estimateSize: () => 20 },
      scrollElement: document.createElement('div'),
    } as unknown as Virtualizer<Element, Element>;

    // When entry is provided, it should delegate to TanStack's measureElement
    // which uses borderBoxSize — the returned value should not be the cache fallback
    const result = measureCodeLineElement(fakeElement, fakeEntry, fakeInstance);
    expect(result).toBeTypeOf('number');
    expect(result).toBeGreaterThan(0);
  });

  it('returns cached size when no entry is provided', () => {
    const fakeElement = document.createElement('div');
    fakeElement.setAttribute('data-index', '0');

    const fakeInstance = {
      indexFromElement: () => 0,
      measurementsCache: [{ size: 42 }],
      options: { estimateSize: () => 20 },
    } as unknown as Virtualizer<Element, Element>;

    const result = measureCodeLineElement(fakeElement, undefined, fakeInstance);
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

    const result = measureCodeLineElement(fakeElement, undefined, fakeInstance);
    expect(result).toBe(20);
  });
});

describe('CodeSnippet virtualized rendering', () => {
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
});
