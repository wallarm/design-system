import type { ComponentProps, MouseEvent, Ref } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Content,
  Indicator,
  Item,
  List,
  NextTrigger,
  PrevTrigger,
  Root,
  Separator,
  Trigger,
} from './Stepper';
import { clampStep } from './stepperPrimitive';

type FixtureProps = ComponentProps<typeof Root> & {
  triggerProps?: Omit<ComponentProps<typeof Trigger>, 'index'>;
  prevProps?: ComponentProps<typeof PrevTrigger>;
  nextProps?: ComponentProps<typeof NextTrigger>;
};

// The DS markup: root > list > item > (trigger > indicator, separator), contents, prev, next.
function Fixture({ triggerProps, prevProps, nextProps, ...props }: FixtureProps) {
  const indices = Array.from({ length: props.count }, (_, index) => index);
  return (
    <Root data-testid='st' {...props}>
      <List>
        {indices.map(index => (
          <Item key={index} index={index}>
            <Trigger index={index} {...triggerProps}>
              <Indicator index={index}>{index + 1}</Indicator>
              Step {index + 1}
            </Trigger>
            <Separator index={index} />
          </Item>
        ))}
      </List>
      {indices.map(index => (
        <Content key={index} index={index}>
          Content {index + 1}
        </Content>
      ))}
      <PrevTrigger {...prevProps}>{prevProps?.children ?? 'Prev'}</PrevTrigger>
      <NextTrigger {...nextProps}>{nextProps?.children ?? 'Next'}</NextTrigger>
    </Root>
  );
}

const triggers = () => screen.queryAllByTestId('st--trigger');
const trigger = (index: number) => {
  const found = triggers()[index];
  if (!found) throw new Error(`no trigger ${index}`);
  return found;
};
const prev = () => screen.getByTestId('st--prev-trigger');
const next = () => screen.getByTestId('st--next-trigger');
const current = () =>
  triggers().flatMap((el, index) => (el.getAttribute('aria-current') === 'step' ? [index] : []));
const open = () =>
  triggers().flatMap((el, index) => (el.getAttribute('data-state') === 'open' ? [index] : []));

// A component child that renders a <button> (as the DS Button).
function ChildButton({
  ref,
  ...props
}: ComponentProps<'button'> & { ref?: Ref<HTMLButtonElement> }) {
  return <button type='button' ref={ref} {...props} />;
}

const prevent = (event: MouseEvent) => event.preventDefault();

describe('Stepper primitive', () => {
  it('clampStep keeps a step within [0, count - 1]', () => {
    expect(clampStep(3, 2)).toBe(1);
    expect(clampStep(-1, 4)).toBe(0);
    expect(clampStep(2, 0)).toBe(0);
    expect(clampStep(2, 4)).toBe(2);
  });

  it('uncontrolled: a press moves aria-current; controlled: nothing moves until the parent', async () => {
    const { unmount } = render(<Fixture count={4} />);
    expect(current()).toEqual([0]);
    await userEvent.click(trigger(2));
    expect(current()).toEqual([2]);
    unmount();

    const onStepChange = rs.fn();
    const view = render(<Fixture count={4} step={0} onStepChange={onStepChange} />);
    await userEvent.click(trigger(2));
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange.mock.calls[0]?.[0]).toBe(2);
    expect(onStepChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'item-press' });
    expect(current()).toEqual([0]);
    view.rerender(<Fixture count={4} step={2} onStepChange={onStepChange} />);
    expect(current()).toEqual([2]);
  });

  it('a press on the current step calls nothing', async () => {
    const onStepChange = rs.fn();
    render(<Fixture count={4} defaultStep={1} onStepChange={onStepChange} />);
    await userEvent.click(trigger(1));
    expect(onStepChange).not.toHaveBeenCalled();
  });

  it('Next never reaches count; Prev is disabled at 0, Next at count - 1', async () => {
    const onStepChange = rs.fn();
    render(<Fixture count={4} onStepChange={onStepChange} />);
    expect(prev()).toBeDisabled();
    expect(prev()).toHaveAttribute('data-disabled', '');
    expect(next()).not.toBeDisabled();
    expect(next()).not.toHaveAttribute('data-disabled');
    for (let i = 0; i < 6; i++) act(() => next().click());
    expect(onStepChange.mock.calls.map(call => call[0])).toEqual([1, 2, 3]);
    expect(onStepChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'next-press' });
    expect(next()).toBeDisabled();
    expect(next()).toHaveAttribute('data-disabled', '');
    expect(prev()).not.toBeDisabled();
    await userEvent.click(prev());
    expect(onStepChange).toHaveBeenLastCalledWith(
      2,
      expect.objectContaining({ reason: 'prev-press' }),
    );
  });

  describe('count shrink while uncontrolled (Review Focus 5)', () => {
    it('shows one current step, the last; no trigger is open (raw step 3); Prev steps back', async () => {
      const onStepChange = rs.fn();
      const view = render(<Fixture count={4} defaultStep={3} onStepChange={onStepChange} />);
      view.rerender(<Fixture count={2} defaultStep={3} onStepChange={onStepChange} />);
      expect(current()).toEqual([1]);
      expect(open()).toEqual([]);
      expect(next()).toBeDisabled();
      await userEvent.click(prev());
      expect(onStepChange).toHaveBeenCalledTimes(1);
      expect(onStepChange.mock.calls[0]?.[0]).toBe(0);
    });

    it('a press on the shown current step calls onStepChange(1) (Q1)', async () => {
      const onStepChange = rs.fn();
      const view = render(<Fixture count={4} defaultStep={3} onStepChange={onStepChange} />);
      view.rerender(<Fixture count={2} defaultStep={3} onStepChange={onStepChange} />);
      await userEvent.click(trigger(1));
      expect(onStepChange).toHaveBeenCalledTimes(1);
      expect(onStepChange.mock.calls[0]?.[0]).toBe(1);
      expect(open()).toEqual([1]);
    });
  });

  it('a <div> asChild Next on the last step: no call, aria-disabled (R121); a button child: native disabled', () => {
    const onStepChange = rs.fn();
    const { unmount } = render(
      <Fixture
        count={3}
        defaultStep={2}
        onStepChange={onStepChange}
        nextProps={{ asChild: true, children: <div>Next</div> }}
      />,
    );
    expect(next().tagName).toBe('DIV');
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    act(() => next().click());
    expect(onStepChange).not.toHaveBeenCalled();
    unmount();

    render(
      <Fixture
        count={3}
        defaultStep={2}
        nextProps={{ asChild: true, children: <ChildButton>Next</ChildButton> }}
      />,
    );
    expect(next().tagName).toBe('BUTTON');
    expect(next()).toBeDisabled();
    expect(next()).not.toHaveAttribute('aria-disabled');
  });

  it('a consumer disabled stands off the bound; a child disabled={false} loses at the bound', () => {
    const { unmount } = render(
      <Fixture count={4} defaultStep={1} nextProps={{ disabled: true }} />,
    );
    expect(next()).toBeDisabled();
    unmount();

    render(
      <Fixture
        count={4}
        defaultStep={3}
        nextProps={{
          asChild: true,
          children: (
            <button type='button' disabled={false}>
              Next
            </button>
          ),
        }}
      />,
    );
    expect(next()).toBeDisabled();
  });

  it('a consumer onClick that prevents default cancels the press', async () => {
    const onStepChange = rs.fn();
    render(
      <Fixture
        count={4}
        defaultStep={1}
        onStepChange={onStepChange}
        triggerProps={{ onClick: prevent }}
        prevProps={{ onClick: prevent }}
        nextProps={{ onClick: prevent }}
      />,
    );
    await userEvent.click(trigger(3));
    await userEvent.click(prev());
    await userEvent.click(next());
    expect(onStepChange).not.toHaveBeenCalled();
    expect(current()).toEqual([1]);
  });

  it('markup: separators but the last, content groups, plain button triggers', () => {
    render(<Fixture count={3} defaultStep={1} />);
    expect(screen.getAllByTestId('st--separator')).toHaveLength(2);
    const contents = screen.getAllByTestId('st--content');
    expect(contents.map(el => el.hidden)).toEqual([true, false, true]);
    expect(contents.map(el => el.getAttribute('data-state'))).toEqual(['closed', 'open', 'closed']);
    for (const content of contents) {
      expect(content).toHaveAttribute('role', 'group');
      expect(content).not.toHaveAttribute('tabindex');
      expect(content).not.toHaveAttribute('id');
      expect(content).not.toHaveAttribute('aria-labelledby');
    }
    for (const el of triggers()) {
      expect(el.tagName).toBe('BUTTON');
      expect(el).toHaveAttribute('type', 'button');
      expect(el).toHaveAttribute('tabindex', '0');
      expect(el).not.toHaveAttribute('role');
      expect(el).not.toHaveAttribute('id');
    }
    expect(open()).toEqual([1]);
    for (const el of screen.getAllByTestId('st--indicator'))
      expect(el).toHaveAttribute('aria-hidden', 'true');
    for (const el of screen.getAllByTestId('st--separator'))
      expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(prev()).toHaveAttribute('type', 'button');
    expect(next()).toHaveAttribute('type', 'button');
  });

  it('data-slots equal the DS ones; data-orientation as Zag', () => {
    render(<Fixture count={2} />);
    const slots: [string, string][] = [
      ['st', 'stepper'],
      ['st--list', 'stepper-list'],
      ['st--item', 'stepper-item'],
      ['st--trigger', 'stepper-trigger'],
      ['st--indicator', 'stepper-indicator'],
      ['st--separator', 'stepper-separator'],
      ['st--content', 'stepper-content'],
      ['st--prev-trigger', 'stepper-prev-trigger'],
      ['st--next-trigger', 'stepper-next-trigger'],
    ];
    for (const [testId, slot] of slots)
      expect(screen.getAllByTestId(testId)[0]).toHaveAttribute('data-slot', slot);
    for (const testId of [
      'st',
      'st--list',
      'st--item',
      'st--trigger',
      'st--content',
      'st--separator',
    ])
      expect(screen.getAllByTestId(testId)[0]).toHaveAttribute('data-orientation', 'horizontal');
    expect(screen.getAllByTestId('st--indicator')[0]).not.toHaveAttribute('data-orientation');
  });
});
