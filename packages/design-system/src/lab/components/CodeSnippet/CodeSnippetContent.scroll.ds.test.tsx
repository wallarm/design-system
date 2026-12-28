/* oxlint-disable typescript/no-deprecated -- Verify the deprecated compatibility prop remains a no-op. */
// The DS oracle: components/CodeSnippet/CodeSnippetContent.scroll.test.tsx, run on the lab twin; unchanged.
import { createRef } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';

import { CodeSnippetContent } from './CodeSnippetContent';
import { CodeSnippetRoot } from './CodeSnippetRoot';
describe('CodeSnippet native scrolling', () => {
  it('uses one native viewport regardless of the deprecated nativeScroll prop', () => {
    const ref = createRef<HTMLDivElement>();
    const onScroll = rs.fn();
    const payload = '{ "source": "example" }';
    const { rerender } = render(
      <CodeSnippetRoot code='Text' data-testid='code'>
        <CodeSnippetContent
          ref={ref}
          nativeScroll={false}
          onScroll={onScroll}
          data-analytics-id='code'
          data-analytics-props={payload}
        >
          Text
        </CodeSnippetContent>
      </CodeSnippetRoot>,
    );
    const viewport = screen.getByTestId('code--content');
    expect(ref.current).toBe(viewport);
    expect(viewport).toHaveClass('overflow-auto', 'scroll-fade-xy', 'overscroll-x-none');
    expect(viewport.querySelector('[data-scope="scroll-area"]')).toBeNull();
    expect(viewport).toHaveAttribute('data-analytics-props', payload);
    fireEvent.scroll(viewport);
    expect(onScroll).toHaveBeenCalled();
    rerender(
      <CodeSnippetRoot code='Text' data-testid='code'>
        <CodeSnippetContent nativeScroll>Text</CodeSnippetContent>
      </CodeSnippetRoot>,
    );
    expect(screen.getByTestId('code--content')).toBe(viewport);
  });
  it('keeps wrapping code vertically scrollable', () => {
    render(
      <CodeSnippetRoot code='Text' data-testid='code' wrapLines>
        <CodeSnippetContent>Text</CodeSnippetContent>
      </CodeSnippetRoot>,
    );
    expect(screen.getByTestId('code--content')).toHaveClass('overflow-x-hidden', 'overflow-y-auto');
  });
});
