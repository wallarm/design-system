import { createRef } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { cleanup, render, screen } from '@testing-library/react';

import { Prose, ProseScroll } from './index';

afterEach(cleanup);

describe('Prose', () => {
  it('renders a div that styles its content by element', () => {
    render(
      <Prose data-testid='prose'>
        <p>Text</p>
      </Prose>,
    );
    const root = screen.getByTestId('prose');
    expect(root.tagName).toBe('DIV');
    expect(root).toHaveClass('typeset');
    expect(root).not.toHaveClass('typeset-compact');
    expect(root).toHaveAttribute('data-slot', 'prose');
  });

  it('renders the child element with asChild and merges its classes', () => {
    render(
      <Prose asChild size='compact' className='max-w-444' data-testid='prose'>
        <article className='p-16'>Text</article>
      </Prose>,
    );
    const root = screen.getByTestId('prose');
    expect(root.tagName).toBe('ARTICLE');
    expect(root).toHaveClass('typeset', 'typeset-compact', 'max-w-444', 'p-16');
    expect(root).toHaveAttribute('data-slot', 'prose');
  });

  it('forwards the ref and native attributes to the root', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Prose ref={ref} id='notes' aria-label='Release notes' data-analytics-id='notes'>
        Text
      </Prose>,
    );
    expect(ref.current).toHaveAttribute('id', 'notes');
    expect(ref.current).toHaveAttribute('aria-label', 'Release notes');
    expect(ref.current).toHaveAttribute('data-analytics-id', 'notes');
    expect(ref.current).not.toHaveAttribute('data-testid');
  });
});

describe('ProseScroll', () => {
  it('renders a named, focusable region around the table', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Prose data-testid='prose'>
        <ProseScroll ref={ref} aria-label='Endpoints' className='mt-0' data-analytics-id='scroll'>
          <table />
        </ProseScroll>
      </Prose>,
    );
    const region = screen.getByRole('region', { name: 'Endpoints' });
    expect(region).toBe(ref.current);
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toHaveAttribute('data-slot', 'prose-scroll');
    expect(region).toHaveAttribute('data-testid', 'prose--scroll');
    expect(region).toHaveAttribute('data-analytics-id', 'scroll');
    expect(region).toHaveClass('typeset-scroll', 'scroll-fade-x', 'mt-0');
  });

  it('keeps the DOM clean without a test id and prefers its own', () => {
    const { rerender } = render(<ProseScroll aria-label='Endpoints' />);
    expect(screen.getByRole('region')).not.toHaveAttribute('data-testid');
    rerender(
      <Prose data-testid='prose'>
        <ProseScroll aria-label='Endpoints' data-testid='own' />
      </Prose>,
    );
    expect(screen.getByRole('region')).toHaveAttribute('data-testid', 'own');
  });
});
