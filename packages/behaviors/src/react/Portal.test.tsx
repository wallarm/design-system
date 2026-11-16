import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { Portal } from './Portal';

describe('Portal', () => {
  it('Portal renders into body', () => {
    const { container } = render(
      <Portal>
        <div data-testid='content' />
      </Portal>,
    );
    const content = screen.getByTestId('content');
    expect(content.parentElement).toBe(document.body);
    expect(container.contains(content)).toBe(false);
  });

  it('Portal renders into container', () => {
    const target = document.createElement('section');
    document.body.append(target);
    render(
      <Portal container={target}>
        <div data-testid='content' />
      </Portal>,
    );
    expect(screen.getByTestId('content').parentElement).toBe(target);
    target.remove();
  });

  it('a null container falls back to body', () => {
    render(
      <Portal container={null}>
        <div data-testid='content' />
      </Portal>,
    );
    expect(screen.getByTestId('content').parentElement).toBe(document.body);
  });
});
