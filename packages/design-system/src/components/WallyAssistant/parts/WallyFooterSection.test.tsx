import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { TestIdProvider } from '../../../utils/testId';
import { WallyFooterSection } from './WallyFooterSection';

describe('WallyFooterSection', () => {
  it('does not reserve space or mount controls before the first opening', () => {
    render(
      <WallyFooterSection open={false} slot='extras'>
        <button>Hidden</button>
      </WallyFooterSection>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps one section and control through an open update', () => {
    const view = (label: string) => (
      <TestIdProvider value='chat'>
        <WallyFooterSection open slot='extras'>
          <button data-testid='action'>{label}</button>
        </WallyFooterSection>
      </TestIdProvider>
    );
    const { rerender } = render(view('Pending'));
    const section = screen.getByTestId('chat--extras');
    const action = screen.getByTestId('action');
    action.focus();
    rerender(view('Updated'));
    expect(screen.getByTestId('chat--extras')).toBe(section);
    expect(screen.getByTestId('action')).toBe(action);
    expect(action).toHaveFocus();
    expect(action).toHaveTextContent('Updated');
  });
});
