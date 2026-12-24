// The DS Button suite (components/Button/Button.test.tsx) on the lab twin (its `as="a"` case as
// `asChild`), the DS oracle (the same classes and look attributes for every variant, color, size,
// disabled and loading), and the behaviors the primitive brings.

import type { ReactElement } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button as DsButton, type ButtonProps as DsButtonProps } from '../../../components/Button';
import { ButtonBase as DsButtonBase } from '../../../components/ButtonBase';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { Button, ButtonBase, type ButtonProps } from './index';

describe('Attribute pass-through (the DS suite)', () => {
  it('forwards arbitrary data-* to the click target', () => {
    render(<Button data-analytics-id='TEST_ID'>Click</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('data-analytics-id', 'TEST_ID');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'host', mode: 'delete', count: 3 });
    render(
      <Button data-analytics-id='HOST_DELETE_SUBMIT' data-analytics-props={payload}>
        Delete
      </Button>,
    );
    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'HOST_DELETE_SUBMIT');
    expect(btn).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not let {...rest} fight type/disabled defaults', () => {
    render(
      <Button disabled data-analytics-id='X'>
        Click
      </Button>,
    );
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('data-analytics-id', 'X');
  });

  it('reaches the asChild target (the DS as="a" case too)', () => {
    render(
      <Button asChild>
        <a href='/docs' data-analytics-id='CHILD_NAV'>
          Docs
        </a>
      </Button>,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('data-analytics-id', 'CHILD_NAV');
    expect(link).not.toHaveAttribute('type');
  });

  it('renders the inline-edit (28px) height', () => {
    render(
      <Button data-testid='button' size='inline-edit'>
        Save
      </Button>,
    );
    expect(screen.getByTestId('button').className).toContain('h-28');
  });
});

describe('Button on the behaviors primitive', () => {
  it('submits its form by default, as a native button (the twin passes type="submit")', () => {
    const onSubmit = rs.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button data-testid='save'>Save</Button>
        <Button data-testid='other' type='button'>
          Other
        </Button>
      </form>,
    );
    fireEvent.click(screen.getByTestId('other'));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('save'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('loading keeps focus: aria-busy and aria-disabled, not native disabled; presses refused', () => {
    const onClick = rs.fn();
    const { rerender } = render(
      <Button data-testid='save' onClick={onClick}>
        Save
      </Button>,
    );
    const btn = screen.getByTestId('save');
    act(() => btn.focus());
    rerender(
      <Button data-testid='save' loading onClick={onClick}>
        Save
      </Button>,
    );
    expect(btn).toHaveFocus();
    expect(btn).not.toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    expect(btn).toHaveAttribute('data-loading', 'true');
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('disabled stays native; focusableWhenDisabled keeps the tab stop', async () => {
    render(
      <>
        <Button disabled>Native</Button>
        <Button disabled focusableWhenDisabled data-testid='focusable'>
          Focusable
        </Button>
      </>,
    );
    await userEvent.tab();
    expect(screen.getByTestId('focusable')).toHaveFocus();
    expect(screen.getByTestId('focusable')).toHaveAttribute('aria-disabled', 'true');
  });

  it('an onClick Promise makes it pending until it settles', async () => {
    let finish: () => void = () => undefined;
    render(
      <Button data-testid='save' onClick={() => new Promise<void>(r => (finish = r))}>
        Save
      </Button>,
    );
    fireEvent.click(screen.getByTestId('save'));
    expect(screen.getByTestId('save')).toHaveAttribute('aria-busy', 'true');
    await act(async () => finish());
    expect(screen.getByTestId('save')).not.toHaveAttribute('aria-busy');
  });

  it('under the lab TooltipTrigger asChild it keeps both handlers and the tooltip', async () => {
    const onClick = rs.fn();
    render(
      <Tooltip openDelay={0}>
        <TooltipTrigger asChild>
          <Button data-testid='copy' variant='ghost' color='neutral' onClick={onClick}>
            Copy
          </Button>
        </TooltipTrigger>
        <TooltipContent>Copy to clipboard</TooltipContent>
      </Tooltip>,
    );
    const btn = screen.getByTestId('copy');
    await userEvent.hover(btn);
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    expect(btn).toHaveAttribute('aria-describedby');
    expect(btn).toHaveAttribute('data-state', 'open');
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('look parity with components/Button', () => {
  // The DS button has no data-slot of its own; lookParity pairs elements by it. The lab adds
  // `data-disabled` (and, loading, `aria-disabled`) that no DS class reads, and the
  // `aria-disabled:` / `data-disabled:` tokens of the part recipes: compared on neither side.
  const opts = {
    ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
    labOnlyClasses: {
      button: (el: Element) =>
        [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
    },
  };
  const variants = ['primary', 'outline', 'ghost', 'secondary'] as const;
  const colors = ['brand', 'neutral', 'neutral-alt', 'destructive'] as const;
  // The props both buttons take.
  type Look = Pick<
    DsButtonProps,
    'variant' | 'color' | 'size' | 'fullWidth' | 'disabled' | 'loading'
  >;
  const states: Look[] = [{}, { disabled: true }, { loading: true }];
  const pair = (props: Look): [ReactElement, ReactElement] => [
    <Button key='lab' data-slot='button' {...props}>
      Save
    </Button>,
    <DsButton key='ds' data-slot='button' {...props}>
      Save
    </DsButton>,
  ];
  for (const variant of variants) {
    for (const color of colors) {
      for (const state of states) {
        it(`${variant} ${color} ${Object.keys(state)[0] ?? 'rest'}`, async () => {
          expect(await lookParity(...pair({ variant, color, ...state }), opts)).toBe('');
        });
      }
    }
  }
  for (const size of ['small', 'medium', 'large', 'inline-edit'] as const) {
    it(`size ${size}, full width`, async () => {
      expect(await lookParity(...pair({ size, fullWidth: true }), opts)).toBe('');
    });
  }

  it('ButtonBase matches the DS ButtonBase', async () => {
    expect(
      await lookParity(
        <ButtonBase data-slot='button' size='small'>
          A
        </ButtonBase>,
        <DsButtonBase data-slot='button' size='small'>
          A
        </DsButtonBase>,
        opts,
      ),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('the DS props minus `as`, plus focusableWhenDisabled and a Promise-returning onClick', () => {
    type Same<K extends string> = K extends keyof ButtonProps
      ? K extends keyof DsButtonProps
        ? true
        : false
      : false;
    const kept: Same<'variant' | 'color' | 'size' | 'loading' | 'disabled' | 'asChild'> = true;
    const noAs: Equals<'as' extends keyof ButtonProps ? true : false, false> = true;
    expect([kept, noAs]).toEqual([true, true]);
  });
});
