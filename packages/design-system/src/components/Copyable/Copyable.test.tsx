import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { copyText } from '../../utils/copyText';
import { Copyable } from './Copyable';
import { CopyableProvider } from './CopyableContext';
import { CopyableIcon } from './CopyableIcon';
import { CopyableLabel } from './CopyableLabel';

rs.mock('../../utils/copyText', () => ({
  copyText: rs.fn(() => Promise.resolve()),
}));

afterEach(() => {
  rs.mocked(copyText).mockClear();
});

describe('Copyable', () => {
  it('keeps both glyphs and labels mounted while exposing only the active label', () => {
    const { rerender } = render(
      <CopyableProvider value={{ copied: false }}>
        <button type='button' data-testid='copy'>
          <CopyableIcon data-testid='active-icon' />
          <CopyableLabel idle='Copy' />
        </button>
      </CopyableProvider>,
    );
    const button = screen.getByTestId('copy');
    const icons = button.querySelectorAll('svg');
    expect(icons).toHaveLength(2);
    expect(button).toHaveAccessibleName('Copy');
    expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
    expect(icons[1]).toHaveAttribute('aria-hidden', 'true');
    rerender(
      <CopyableProvider value={{ copied: true }}>
        <button type='button' data-testid='copy'>
          <CopyableIcon data-testid='active-icon' />
          <CopyableLabel idle='Copy' />
        </button>
      </CopyableProvider>,
    );
    expect(button.querySelectorAll('svg')[0]).toBe(icons[0]);
    expect(button.querySelectorAll('svg')[1]).toBe(icons[1]);
    expect(screen.getByTestId('active-icon')).toBe(icons[1]);
    expect(button).toHaveAccessibleName('Copied');
    expect(screen.getByText('Copy')).toHaveAttribute('aria-hidden', 'true');
  });

  it('copies a string text', async () => {
    const onCopied = rs.fn();

    render(
      <Copyable text='static value' onCopied={onCopied}>
        <button type='button' data-testid='copy-trigger'>
          Copy
        </button>
      </Copyable>,
    );

    await userEvent.click(screen.getByTestId('copy-trigger'));

    expect(copyText).toHaveBeenCalledWith('static value');
    expect(onCopied).toHaveBeenCalledTimes(1);
  });

  it('calls a function text lazily at click time and copies its result', async () => {
    let current = 'initial';
    const getText = rs.fn(() => current);

    render(
      <Copyable text={getText}>
        <button type='button' data-testid='copy-trigger'>
          Copy
        </button>
      </Copyable>,
    );

    expect(getText).not.toHaveBeenCalled();

    current = 'updated at click';
    await userEvent.click(screen.getByTestId('copy-trigger'));

    expect(getText).toHaveBeenCalledTimes(1);
    expect(copyText).toHaveBeenCalledWith('updated at click');
  });

  it('supports a function text together with a tooltip', async () => {
    render(
      <Copyable text={() => 'from fn'} tooltip>
        <button type='button' data-testid='copy-trigger'>
          Copy
        </button>
      </Copyable>,
    );

    await userEvent.click(screen.getByTestId('copy-trigger'));

    expect(copyText).toHaveBeenCalledWith('from fn');
  });
});
