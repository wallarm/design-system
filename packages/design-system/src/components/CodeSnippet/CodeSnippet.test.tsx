import { afterEach, describe, expect, it, rs } from '@rstest/core';
import type { Virtualizer } from '@tanstack/react-virtual';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { measureVirtualElement } from '../../utils/measureVirtualElement';
import { TabsContent, TabsList } from '../Tabs';
import { CodeSnippetActions } from './CodeSnippetActions';
import { CodeSnippetCode } from './CodeSnippetCode';
import { CodeSnippetContent } from './CodeSnippetContent';
import { CodeSnippetCopyButton } from './CodeSnippetCopyButton';
import { CodeSnippetFullscreenButton } from './CodeSnippetFullscreenButton';
import { CodeSnippetHeader } from './CodeSnippetHeader';
import { CodeSnippetLineNumbers } from './CodeSnippetLineNumbers';
import { CodeSnippetRoot } from './CodeSnippetRoot';
import { CodeSnippetShowMoreButton } from './CodeSnippetShowMoreButton';
import { CodeSnippetTab } from './CodeSnippetTab';
import { CodeSnippetTabs } from './CodeSnippetTabs';
import { CodeSnippetWrapButton } from './CodeSnippetWrapButton';
import { VirtualizedSpacer } from './internal/VirtualizedSpacer';

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the CodeSnippetCopyButton <button>', () => {
    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetCopyButton data-testid='copy-btn' data-analytics-id='COPY_CODE' />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    const btn = screen.getByTestId('copy-btn');
    expect(btn.tagName).toBe('BUTTON');
    expect(btn).toHaveAttribute('data-analytics-id', 'COPY_CODE');
  });

  it('forwards data-analytics-id to CodeSnippetWrapButton and CodeSnippetFullscreenButton', () => {
    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetWrapButton data-testid='wrap-btn' data-analytics-id='TOGGLE_WRAP' />
          <CodeSnippetFullscreenButton data-testid='fs-btn' data-analytics-id='TOGGLE_FULLSCREEN' />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    expect(screen.getByTestId('wrap-btn')).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
    expect(screen.getByTestId('fs-btn')).toHaveAttribute('data-analytics-id', 'TOGGLE_FULLSCREEN');
  });

  it('forwards data-analytics-props verbatim on toolbar buttons', () => {
    const payload = JSON.stringify({ feature: 'docs', lang: 'tsx' });

    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetCopyButton
            data-testid='copy-btn'
            data-analytics-id='COPY_CODE'
            data-analytics-props={payload}
          />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    expect(screen.getByTestId('copy-btn')).toHaveAttribute('data-analytics-props', payload);
  });

  it('composes consumer onClick alongside the internal copy handler', async () => {
    const onClick = rs.fn();

    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetCopyButton
            data-testid='copy-btn'
            data-analytics-id='COPY_CODE'
            onClick={onClick}
          />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    await userEvent.click(screen.getByTestId('copy-btn'));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('composes consumer onToggle alongside the internal wrap handler', async () => {
    const onToggle = rs.fn();

    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetWrapButton
            data-testid='wrap-btn'
            data-analytics-id='TOGGLE_WRAP'
            onToggle={onToggle}
          />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    await userEvent.click(screen.getByTestId('wrap-btn'));

    expect(onToggle).toHaveBeenCalledWith(true, expect.anything());
  });

  it('forwards data-analytics-id to each CodeSnippetTab trigger', () => {
    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetHeader>
          <CodeSnippetTabs defaultValue='ts'>
            <TabsList>
              <CodeSnippetTab value='ts' data-testid='tab-ts' data-analytics-id='TAB_TS'>
                TypeScript
              </CodeSnippetTab>
              <CodeSnippetTab value='js' data-testid='tab-js' data-analytics-id='TAB_JS'>
                JavaScript
              </CodeSnippetTab>
            </TabsList>
            <TabsContent value='ts'>TS content</TabsContent>
            <TabsContent value='js'>JS content</TabsContent>
          </CodeSnippetTabs>
        </CodeSnippetHeader>
      </CodeSnippetRoot>,
    );

    const tabTs = screen.getByTestId('tab-ts');
    const tabJs = screen.getByTestId('tab-js');

    expect(tabTs.tagName).toBe('BUTTON');
    expect(tabTs).toHaveAttribute('data-analytics-id', 'TAB_TS');
    expect(tabJs).toHaveAttribute('data-analytics-id', 'TAB_JS');
  });

  it('CodeSnippetCopyButton click resolves to its data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetCopyButton data-testid='copy-btn' data-analytics-id='COPY_CODE' />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    await userEvent.click(screen.getByTestId('copy-btn'));

    expect(captured).toHaveBeenCalledWith('COPY_CODE');
  });

  it('CodeSnippetWrapButton click resolves to its data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetWrapButton data-testid='wrap-btn' data-analytics-id='TOGGLE_WRAP' />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    await userEvent.click(screen.getByTestId('wrap-btn'));

    expect(captured).toHaveBeenCalledWith('TOGGLE_WRAP');
  });

  it('CodeSnippetFullscreenButton click resolves to its data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    render(
      <CodeSnippetRoot code='hello'>
        <CodeSnippetActions>
          <CodeSnippetFullscreenButton data-testid='fs-btn' data-analytics-id='TOGGLE_FULLSCREEN' />
        </CodeSnippetActions>
      </CodeSnippetRoot>,
    );

    await userEvent.click(screen.getByTestId('fs-btn'));

    expect(captured).toHaveBeenCalledWith('TOGGLE_FULLSCREEN');
  });

  it('forwards data-analytics-id to an explicit CodeSnippetShowMoreButton', async () => {
    const captured = captureAnalyticsClicks();
    const code = Array.from({ length: 10 }, (_, index) => `line ${index + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} maxLines={4}>
        <CodeSnippetContent>
          <CodeSnippetCode />
        </CodeSnippetContent>
        <CodeSnippetShowMoreButton data-testid='show-more-btn' data-analytics-id='CODE_SHOW_MORE' />
      </CodeSnippetRoot>,
    );

    const button = await screen.findByTestId('show-more-btn');

    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('data-analytics-id', 'CODE_SHOW_MORE');

    await userEvent.click(button);

    expect(captured).toHaveBeenCalledWith('CODE_SHOW_MORE');
  });

  it('renders only the explicit CodeSnippetShowMoreButton when one is provided', () => {
    const code = Array.from({ length: 10 }, (_, index) => `line ${index + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} maxLines={4}>
        <CodeSnippetContent>
          <CodeSnippetCode />
        </CodeSnippetContent>
        <CodeSnippetShowMoreButton data-testid='show-more-btn' />
      </CodeSnippetRoot>,
    );

    expect(screen.getAllByRole('button', { name: /show more/i })).toHaveLength(1);
    expect(screen.getByTestId('show-more-btn')).toBeInTheDocument();
  });

  it('keeps auto-rendering the default show-more button when no explicit button is provided', () => {
    const code = Array.from({ length: 10 }, (_, index) => `line ${index + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} maxLines={4}>
        <CodeSnippetContent>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    expect(screen.getByRole('button', { name: /show more/i })).toBeInTheDocument();
  });

  it('forwards FoldRegion toggleProps to the fold gutter button', async () => {
    const captured = captureAnalyticsClicks();
    const payload = '{"feature":"code","target":"fold-toggle"}';

    render(
      <CodeSnippetRoot
        code={'function test() {\n  return true;\n}'}
        folds={[
          {
            id: 'function-body',
            startLine: 1,
            endLine: 3,
            toggleProps: {
              'data-testid': 'fold-toggle',
              'data-analytics-id': 'FOLD_TOGGLE',
              'data-analytics-props': payload,
            },
          },
        ]}
      >
        <CodeSnippetContent>
          <CodeSnippetLineNumbers />
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    const toggle = await screen.findByTestId('fold-toggle');

    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle).toHaveAttribute('data-analytics-id', 'FOLD_TOGGLE');
    expect(toggle).toHaveAttribute('data-analytics-props', payload);

    await userEvent.click(toggle);

    expect(captured).toHaveBeenCalledWith('FOLD_TOGGLE');
  });

  it('forwards FoldRegion summaryProps to the inline fold-summary button', async () => {
    const captured = captureAnalyticsClicks();
    const payload = '{"feature":"code","target":"fold-summary"}';

    render(
      <CodeSnippetRoot
        code={'function test() {\n  return true;\n}'}
        folds={[
          {
            id: 'function-body',
            startLine: 1,
            endLine: 3,
            defaultCollapsed: true,
            summaryProps: {
              'data-testid': 'fold-summary',
              'data-analytics-id': 'FOLD_SUMMARY',
              'data-analytics-props': payload,
            },
          },
        ]}
      >
        <CodeSnippetContent>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    const summary = await screen.findByTestId('fold-summary');

    expect(summary.tagName).toBe('BUTTON');
    expect(summary).toHaveAttribute('data-analytics-id', 'FOLD_SUMMARY');
    expect(summary).toHaveAttribute('data-analytics-props', payload);

    await userEvent.click(summary);

    expect(captured).toHaveBeenCalledWith('FOLD_SUMMARY');
  });

  it('composes FoldRegion button handlers with the internal fold toggle handler', async () => {
    const onToggleClick = rs.fn();
    const onSummaryClick = rs.fn();

    render(
      <CodeSnippetRoot
        code={'function test() {\n  return true;\n}'}
        folds={[
          {
            id: 'function-body',
            startLine: 1,
            endLine: 3,
            toggleProps: {
              'data-testid': 'fold-toggle',
              onClick: onToggleClick,
            },
            summaryProps: {
              'data-testid': 'fold-summary',
              onClick: onSummaryClick,
            },
          },
        ]}
      >
        <CodeSnippetContent>
          <CodeSnippetLineNumbers />
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    await userEvent.click(await screen.findByTestId('fold-toggle'));
    await userEvent.click(await screen.findByTestId('fold-summary'));

    expect(onToggleClick).toHaveBeenCalledOnce();
    expect(onSummaryClick).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('fold-summary')).not.toBeInTheDocument();
  });
});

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

  /**
   * Count the rendered code lines by their `data-testid` attribute.
   * Each `CodeLine` renders with `data-testid='{root}--line'`, so we count
   * those elements to avoid accidentally including virtualizer spacers.
   */
  const countRenderedLines = (codeEl: Element): number =>
    codeEl.querySelectorAll('[data-testid="snippet--line"]').length;

  it('renders a bounded window of items in non-wrap mode', async () => {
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

    // Verify the data-slots are correct
    expect(screen.getByTestId('snippet--content')).toHaveAttribute(
      'data-slot',
      'code-snippet-content',
    );
    expect(screen.getByTestId('snippet--code')).toHaveAttribute('data-slot', 'code-snippet-code');

    const codeEl = screen.getByTestId('snippet--code');

    // After mount the virtualizer observes the scroll element's offsetHeight
    // (stubbed to 400px), calculates the visible range and triggers a re-render.
    await waitFor(() => {
      expect(countRenderedLines(codeEl)).toBeGreaterThan(0);
    });

    const lineCount = countRenderedLines(codeEl);
    // With 400px container / 20px line height = 20 visible + 10 overscan = ~30.
    // Must be fewer than the total 100 lines to prove virtualization works.
    expect(lineCount).toBeLessThan(totalLines);
  });

  it('renders a bounded window of items in wrap mode', async () => {
    stubLayout();

    const totalLines = 100;
    const code = Array.from({ length: totalLines }, (_, i) => `line ${i + 1}`).join('\n');

    render(
      <CodeSnippetRoot code={code} data-testid='snippet' wrapLines>
        <CodeSnippetContent virtualized className='h-[400px]'>
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );

    expect(screen.getByTestId('snippet--content')).toBeInTheDocument();
    expect(screen.getByTestId('snippet--code')).toBeInTheDocument();

    const codeEl = screen.getByTestId('snippet--code');

    // In wrap mode, each line is wrapped in a data-index div for measurement
    await waitFor(() => {
      expect(countRenderedLines(codeEl)).toBeGreaterThan(0);
    });

    const lineCount = countRenderedLines(codeEl);
    expect(lineCount).toBeLessThan(totalLines);
  });
});
