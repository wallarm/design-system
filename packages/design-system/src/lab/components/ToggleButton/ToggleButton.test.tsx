// The DS ToggleButton suite (components/ToggleButton/ToggleButton.test.tsx) on the lab twin, plus
// the DS oracle: the same classes for every variant, color, pressed state, size, disabled, loading
// and icon layout, and the CodeSnippetWrapButton composition under a TooltipTrigger asChild.
// Deliberate differences (API.md): aria-pressed / data-pressed, type="button", a focusable loading
// toggle with aria-busy, and the consumer className merged.
import { type MouseEvent, type ReactElement, useState } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createAgent } from '@wallarm-org/behaviors/agent';

import type { ToggleButtonProps as DsToggleButtonProps } from '../../../components/ToggleButton';
import * as DsIndex from '../../../components/ToggleButton';
import { ChevronLeft, ChevronRight, WrapText } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import type { Assignable, Equals } from '../../testing/typeEquals';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import * as LabIndex from './index';
import { ToggleButton, type ToggleButtonProps } from './index';

describe('Attribute pass-through (the DS suite)', () => {
  it('forwards data-analytics-id to the <button>', () => {
    render(<ToggleButton data-analytics-id='TOGGLE_WRAP'>Wrap</ToggleButton>);
    expect(screen.getByRole('button')).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'editor', flag: 'wrap' });
    render(
      <ToggleButton data-analytics-id='TOGGLE_WRAP' data-analytics-props={payload}>
        Wrap
      </ToggleButton>,
    );
    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
    expect(btn).toHaveAttribute('data-analytics-props', payload);
  });

  it('onToggle still fires when consumer attrs are present', async () => {
    const onToggle = rs.fn();
    render(
      <ToggleButton data-analytics-id='TOGGLE_WRAP' onToggle={onToggle}>
        Wrap
      </ToggleButton>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledWith(true, expect.anything());
  });

  it('preserves data-analytics-id across toggle state changes', async () => {
    render(<ToggleButton data-analytics-id='TOGGLE_WRAP'>Wrap</ToggleButton>);
    const btn = screen.getByRole('button');
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
  });
});

describe('ToggleButton on the behaviors toggle primitive', () => {
  it('a press flips aria-pressed and the pressed look, and onToggle gets React’s click', async () => {
    const onToggle = rs.fn(
      (_active: boolean, event: MouseEvent<HTMLButtonElement> | Event | undefined) =>
        expect(event?.currentTarget).toBe(screen.getByRole('button')),
    );
    render(<ToggleButton onToggle={onToggle}>Wrap</ToggleButton>);
    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    expect(btn).not.toHaveAttribute('data-state');
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(btn).toHaveAttribute('data-pressed', '');
    expect(btn.className).toContain('overlay-states-brand-active');
    expect(onToggle).toHaveBeenCalledWith(true, expect.objectContaining({ type: 'click' }));
  });

  it('Enter and Space toggle it; it never submits its form (type="button")', async () => {
    const onSubmit = rs.fn();
    render(
      <form onSubmit={onSubmit}>
        <ToggleButton>Wrap</ToggleButton>
      </form>,
    );
    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('type', 'button');
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('controlled active stays as the owner says; defaultValue starts it pressed', async () => {
    const onToggle = rs.fn();
    render(
      <>
        <ToggleButton active={false} onToggle={onToggle}>
          Held
        </ToggleButton>
        {/* The DS type intersects boolean with the button's own defaultValue; the lab's doesn't. */}
        <ToggleButton defaultValue>Free</ToggleButton>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Held' }));
    expect(onToggle).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.getByRole('button', { name: 'Held' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Free' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('disabled is native (the DS), and presses nothing', async () => {
    const onToggle = rs.fn();
    render(
      <ToggleButton disabled onToggle={onToggle}>
        Wrap
      </ToggleButton>,
    );
    expect(screen.getByRole('button')).toBeDisabled();
    await userEvent.click(screen.getByRole('button'));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('loading keeps focus (focusableWhenDisabled) with aria-busy and presses nothing', async () => {
    const onToggle = rs.fn();
    render(
      <ToggleButton loading active onToggle={onToggle}>
        Wrap
      </ToggleButton>,
    );
    const btn = screen.getByRole('button');
    expect(btn).not.toBeDisabled();
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    expect(btn).toHaveAttribute('aria-busy', 'true');
    expect(btn).toHaveAttribute('data-loading', 'true');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    await userEvent.tab();
    expect(btn).toHaveFocus();
    await userEvent.click(btn);
    await userEvent.keyboard('{Enter}');
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('an agent presses a controlled toggle: onToggle runs (no event), and a later click hands its own', async () => {
    const seen: (string | undefined)[] = [];
    const Held = () => {
      const [active, setActive] = useState(false);
      const handleToggle = (
        next: boolean,
        event: MouseEvent<HTMLButtonElement> | Event | undefined,
      ) => {
        seen.push(event?.type);
        setActive(next);
      };
      return (
        <ToggleButton active={active} onToggle={handleToggle}>
          Wrap
        </ToggleButton>
      );
    };
    render(<Held />);
    const btn = screen.getByRole('button');
    await userEvent.click(btn);
    // Outside React's `act`, which would hold the owner's render until the step returns.
    const result = await createAgent().act({
      steps: [{ ref: 'Wrap', action: 'setPressed', args: [false] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    expect(seen).toEqual(['click', undefined]);
  });

  it('an agent presses a toggle never clicked: onToggle gets undefined, not null', async () => {
    const onToggle = rs.fn<(active: boolean, event: unknown) => void>();
    render(<ToggleButton onToggle={onToggle}>Wrap</ToggleButton>);
    const result = await createAgent().act({
      steps: [{ ref: 'Wrap', action: 'setPressed', args: [true] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(onToggle.mock.calls).toEqual([[true, undefined]]);
  });

  it('a consumer className is merged (the DS drops it)', () => {
    render(<ToggleButton className='ml-8'>Wrap</ToggleButton>);
    expect(screen.getByRole('button')).toHaveClass('ml-8', 'disabled:opacity-50');
  });
});

// CodeSnippetWrapButton's shape: an icon-only ghost toggle under a TooltipTrigger asChild.
describe('Under TooltipTrigger asChild (CodeSnippetWrapButton)', () => {
  const Wrap = ({ loading, onClick }: { loading?: boolean; onClick?: () => void }) => (
    <Tooltip>
      <TooltipTrigger asChild onClick={onClick}>
        <ToggleButton
          variant='ghost'
          color='neutral'
          size='small'
          loading={loading}
          aria-label='Toggle line wrapping'
          data-testid='wrap'
        >
          <WrapText />
        </ToggleButton>
      </TooltipTrigger>
      <TooltipContent>Wrap lines</TooltipContent>
    </Tooltip>
  );

  it('keeps aria-pressed, gets aria-describedby, and runs both handlers', () => {
    const onClick = rs.fn();
    render(<Wrap onClick={onClick} />);
    const btn = screen.getByTestId('wrap');
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => btn.focus());
    const tip = screen.getByRole('tooltip');
    expect(btn).toHaveAttribute('aria-describedby', tip.id);
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });

  it('a loading toggle keeps its tooltip on focus', () => {
    render(<Wrap loading />);
    const btn = screen.getByTestId('wrap');
    fireEvent.keyDown(document.body, { key: 'Tab' });
    act(() => btn.focus());
    expect(btn).toHaveFocus();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Wrap lines');
  });
});

const CASES: (Omit<DsToggleButtonProps, 'onToggle'> & { label: string })[] = (
  ['outline', 'ghost'] as const
).flatMap(variant =>
  (['brand', 'neutral'] as const).flatMap(color =>
    [false, true].flatMap(active => [
      { label: 'Toggle', variant, color, active },
      { label: 'Disabled', variant, color, active, disabled: true },
      { label: 'Loading', variant, color, active, loading: true },
    ]),
  ),
);
const LAYOUTS: { name: string; props: Omit<DsToggleButtonProps, 'onToggle'> }[] = [
  { name: 'small', props: { size: 'small', children: 'Small' } },
  { name: 'medium', props: { size: 'medium', children: 'Medium' } },
  {
    name: 'icons',
    props: { children: [<ChevronLeft key='l' />, 'Both', <ChevronRight key='r' />] },
  },
  { name: 'icon only', props: { 'aria-label': 'Next', children: <ChevronRight /> } },
  {
    name: 'icon only loading',
    props: { 'aria-label': 'Next', loading: true, children: <ChevronRight /> },
  },
];

// The aria-disabled / data-disabled classes the part recipes add for a focusable disabled toggle.
const PART_ONLY = /^(aria-disabled|data-disabled):/;
const parity = (lab: ReactElement, ds: ReactElement) =>
  lookParity(lab, ds, {
    labOnlyAttrs: { toggle: ['aria-pressed'] },
    ignoreAttrs: { toggle: ['aria-disabled', 'data-disabled'] },
    labOnlyClasses: {
      toggle: el => [...el.classList].filter(token => PART_ONLY.test(token)).join(' '),
    },
  });

describe('look parity with components/ToggleButton', () => {
  for (const { label, ...props } of CASES) {
    it(`${props.variant} ${props.color}, active ${props.active}: ${label}`, async () => {
      expect(
        await parity(
          <ToggleButton data-slot='toggle' {...props}>
            {label}
          </ToggleButton>,
          <DsIndex.ToggleButton data-slot='toggle' {...props}>
            {label}
          </DsIndex.ToggleButton>,
        ),
      ).toBe('');
    });
  }

  for (const { name, props } of LAYOUTS) {
    it(name, async () => {
      expect(
        await parity(
          <ToggleButton data-slot='toggle' {...props} />,
          <DsIndex.ToggleButton data-slot='toggle' {...props} />,
        ),
      ).toBe('');
    });
  }

  it('the loading markup inside is the DS one', () => {
    const inner = (tree: ReactElement) => {
      const { container, unmount } = render(tree);
      const looks = [...container.querySelectorAll('button *')].map(
        el => `${el.tagName} ${[...el.classList].sort().join(' ')}`,
      );
      unmount();
      return looks;
    };
    expect(inner(<ToggleButton loading>Wrap</ToggleButton>)).toEqual(
      inner(<DsIndex.ToggleButton loading>Wrap</DsIndex.ToggleButton>),
    );
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    // Only the props the DS type gets wrong differ (see ToggleButtonProps).
    type Fixed = 'defaultValue' | 'onToggle' | 'onClick';
    const same: Equals<Omit<ToggleButtonProps, Fixed>, Omit<DsToggleButtonProps, Fixed>> = true;
    // A DS handler types the event as the click, which an agent's `setPressed` doesn't send.
    const fits: Assignable<DsToggleButtonProps['onToggle'], ToggleButtonProps['onToggle']> = false;
    expect([same, fits]).toEqual([true, false]);
  });
});
