// Ported from components/Stepper: Stepper.test.tsx, Stepper.a11y.test.tsx, Stepper.testid.test.tsx
// and Stepper.analytics.test.tsx, every case. Three DS cases pin Ark internals and are replaced:
// a11y `relies on Zag mergeProps removing an attribute set to null` (the reset constants are not
// used), test `useStepperContext never goes past the last step, unlike Ark` (compared with Ark's
// raw `useStepsContext`) and test `drops an onStepChange at count reached through the raw Ark API`;
// their replacement is `useStepperContext().setStep(count) is dropped and a step is still current`.
// `onStepChange` details gain `reason` (R115). Added: the jsdom-able interaction scenarios of
// Stepper.e2e.ts:102-181 on the lab stories, Review Focus 5 (Q1), Q2, `ids`, `useStepper` from
// outside the provider, look parity with the DS, and the type and export parity.
import { createRef, type FC, type HTMLAttributes, type ReactNode, type Ref, useState } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StepperReason } from '@wallarm-org/behaviors';
import { Button } from '../../components/Button';
import * as DsIndex from '../../components/Stepper';
import {
  type StepperContentProps as DsStepperContentProps,
  type StepperDescriptionProps as DsStepperDescriptionProps,
  type StepperIndicatorProps as DsStepperIndicatorProps,
  type StepperItemContextValue as DsStepperItemContextValue,
  type StepperItemProps as DsStepperItemProps,
  type StepperListProps as DsStepperListProps,
  StepperNextTrigger as DsStepperNextTrigger,
  type StepperNextTriggerProps as DsStepperNextTriggerProps,
  StepperPrevTrigger as DsStepperPrevTrigger,
  type StepperPrevTriggerProps as DsStepperPrevTriggerProps,
  type StepperProps as DsStepperProps,
  type StepperRootProviderProps as DsStepperRootProviderProps,
  type StepperSeparatorProps as DsStepperSeparatorProps,
  type StepperTitleProps as DsStepperTitleProps,
  type StepperTriggerProps as DsStepperTriggerProps,
  type UseStepperContextReturn as DsUseStepperContextReturn,
  type UseStepperProps as DsUseStepperProps,
  type UseStepperReturn as DsUseStepperReturn,
} from '../../components/Stepper';
import * as DsStories from '../../components/Stepper/Stepper.stories';
import { Lock } from '../../icons';
import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { StepperFixture as DsStepperFixture } from '../../testUtils/StepperFixture';
import { TestIdProvider } from '../../utils/testId';
import { lookParity } from '../testing/lookParity';
import type { Equals } from '../testing/typeEquals';
import * as LabIndex from './index';
import {
  Stepper,
  StepperContent,
  type StepperContentProps,
  StepperDescription,
  type StepperDescriptionProps,
  StepperIndicator,
  type StepperIndicatorProps,
  StepperItem,
  type StepperItemContextValue,
  type StepperItemProps,
  type StepperItemStatus,
  StepperList,
  type StepperListProps,
  StepperNextTrigger,
  type StepperNextTriggerProps,
  StepperPrevTrigger,
  type StepperPrevTriggerProps,
  type StepperProps,
  StepperRootProvider,
  type StepperRootProviderProps,
  StepperSeparator,
  type StepperSeparatorProps,
  type StepperStatusLabels,
  type StepperStepChangeDetails,
  StepperTitle,
  type StepperTitleProps,
  StepperTrigger,
  type StepperTriggerProps,
  type StepperVisualStatus,
  type UseStepperContextReturn,
  type UseStepperProps,
  type UseStepperReturn,
  useStepper,
  useStepperContext,
  useStepperItemContext,
} from './index';
import * as LabStories from './Stepper.stories';

// The lab stories, rendered as components (their story args are unused).
const Stories = LabStories as unknown as Record<Exclude<keyof typeof LabStories, 'default'>, FC>;

afterEach(() => {
  rs.restoreAllMocks();
});

// testUtils/StepperFixture on the lab parts: the full compound anatomy from data.
type DataAttributes = { [key: `data-${string}`]: string | undefined };

interface FixtureStep {
  title: string;
  description?: string;
  status?: StepperItemStatus;
  statusLabel?: string;
  indicator?: ReactNode;
  item?: HTMLAttributes<HTMLLIElement> & DataAttributes;
  trigger?: Omit<StepperTriggerProps, 'children'> & DataAttributes;
}

const FIGMA_STEPS: FixtureStep[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', status: 'danger' },
  { title: 'Scope' },
  { title: 'Review' },
];

const POLICY = ['General', 'Rules', 'Scope', 'Review'];

interface FixtureProps extends Partial<Omit<StepperProps, 'children'>> {
  steps?: FixtureStep[];
  listLabel?: string;
  withContent?: boolean;
  withNav?: boolean;
}

const Fixture: FC<FixtureProps> = ({
  steps = FIGMA_STEPS,
  listLabel = 'Create policy steps',
  withContent = false,
  withNav = false,
  ...props
}) => (
  <Stepper data-testid='ps' count={steps.length} {...props}>
    <StepperList aria-label={listLabel}>
      {steps.map((s, i) => (
        <StepperItem
          key={s.title}
          index={i}
          status={s.status}
          statusLabel={s.statusLabel}
          {...s.item}
        >
          <StepperTrigger {...s.trigger}>
            <StepperIndicator>{s.indicator}</StepperIndicator>
            <StepperTitle>{s.title}</StepperTitle>
            {s.description && <StepperDescription>{s.description}</StepperDescription>}
          </StepperTrigger>
          <StepperSeparator />
        </StepperItem>
      ))}
    </StepperList>
    {withContent &&
      steps.map((s, i) => (
        <StepperContent key={s.title} index={i}>
          <label>
            {s.title} name
            <input />
          </label>
        </StepperContent>
      ))}
    {withNav && (
      <>
        <StepperPrevTrigger>Back</StepperPrevTrigger>
        <StepperNextTrigger>Next</StepperNextTrigger>
      </>
    )}
  </Stepper>
);

const FixtureWithProbe: FC<Partial<StepperProps> & { probe: ReactNode }> = ({
  probe,
  ...props
}) => (
  <Stepper data-testid='ps' count={4} {...props}>
    {probe}
    <StepperList>
      {POLICY.map((title, i) => (
        <StepperItem key={title} index={i}>
          <StepperTrigger>
            <StepperTitle>{title}</StepperTitle>
          </StepperTrigger>
        </StepperItem>
      ))}
    </StepperList>
    {POLICY.map((title, i) => (
      <StepperContent key={title} index={i}>
        {title}
      </StepperContent>
    ))}
  </Stepper>
);

const trigger = (index: number) => screen.getByTestId(`ps--item-${index}--trigger`);
const content = (index: number) => screen.getByTestId(`ps--content-${index}`);
const prev = () => screen.getByTestId('ps--prev-trigger');
const next = () => screen.getByTestId('ps--next-trigger');
const currentSteps = () => document.querySelectorAll('[aria-current="step"]');
const change = (step: number, reason: StepperReason) => ({ step, reason });

describe('Stepper', () => {
  it('renders one button per StepperItem, from the explicit count and index', () => {
    render(<Fixture />);
    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(screen.getByTestId('ps--item-3--indicator')).toHaveTextContent('4');
  });

  it('calls onStepChange forward and back', async () => {
    const onStepChange = rs.fn();
    render(<Fixture defaultStep={1} onStepChange={onStepChange} />);
    await userEvent.click(trigger(3));
    expect(onStepChange).toHaveBeenLastCalledWith(change(3, 'item-press'));
    await userEvent.click(trigger(0));
    expect(onStepChange).toHaveBeenLastCalledWith(change(0, 'item-press'));
    expect(onStepChange).toHaveBeenCalledTimes(2);
  });

  it('moves aria-current to the clicked step when uncontrolled', async () => {
    render(<Fixture />);
    expect(trigger(0)).toHaveAttribute('aria-current', 'step');
    await userEvent.click(trigger(2));
    expect(trigger(2)).toHaveAttribute('aria-current', 'step');
    expect(trigger(0)).not.toHaveAttribute('aria-current');
    expect(currentSteps()).toHaveLength(1);
  });

  it('does not move when controlled until the parent updates step', async () => {
    const onStepChange = rs.fn();
    const { rerender } = render(<Fixture step={0} onStepChange={onStepChange} />);
    await userEvent.click(trigger(2));
    expect(onStepChange).toHaveBeenCalledWith(change(2, 'item-press'));
    expect(trigger(0)).toHaveAttribute('aria-current', 'step');
    rerender(<Fixture step={2} onStepChange={onStepChange} />);
    expect(trigger(2)).toHaveAttribute('aria-current', 'step');
    expect(currentSteps()).toHaveLength(1);
  });

  it('follows the parent in a controlled round trip', async () => {
    const Controlled = () => {
      const [step, setStep] = useState(0);
      return <Fixture step={step} onStepChange={({ step }) => setStep(step)} />;
    };
    render(<Controlled />);
    await userEvent.click(trigger(3));
    expect(trigger(3)).toHaveAttribute('aria-current', 'step');
    await userEvent.click(trigger(1));
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
  });

  it('resolves data-status like the Figma example, on the item and every item part', () => {
    render(
      <Fixture
        step={2}
        steps={POLICY.map((title, i) => ({
          title,
          description: 'Optional',
          status: (['completed', 'danger', 'danger', 'upcoming'] as const)[i],
        }))}
      />,
    );
    const expected = ['completed', 'danger', 'active', 'upcoming'];
    for (const part of ['', '--trigger', '--indicator', '--title', '--description']) {
      expect(
        [0, 1, 2, 3].map(i => screen.getByTestId(`ps--item-${i}${part}`).dataset.status),
      ).toEqual(expected);
    }
    expect(
      [0, 1, 2].map(i => screen.getByTestId(`ps--item-${i}--separator`).dataset.status),
    ).toEqual(expected.slice(0, 3));
  });

  it('shows the current danger step as active, and danger again after leaving it', async () => {
    render(<Fixture defaultStep={1} />);
    expect(trigger(1)).toHaveAttribute('data-status', 'active');
    expect(screen.getByTestId('ps--item-1--title')).toHaveAttribute('data-status', 'active');
    const indicator = screen.getByTestId('ps--item-1--indicator');
    expect(indicator).toHaveAttribute('data-status', 'active');
    expect(indicator).toHaveTextContent('2');
    expect(screen.getByTestId('ps--item-1--separator')).toHaveAttribute('data-status', 'active');
    await userEvent.click(trigger(2));
    expect(trigger(1)).toHaveAttribute('data-status', 'danger');
    expect(screen.getByTestId('ps--item-1--indicator')).toHaveTextContent('!');
  });

  it('renders the indicator content by status', () => {
    render(<Fixture step={2} />);
    expect(screen.getByTestId('ps--item-0--indicator').querySelector('svg')).not.toBeNull();
    expect(screen.getByTestId('ps--item-1--indicator')).toHaveTextContent('!');
    expect(screen.getByTestId('ps--item-2--indicator')).toHaveTextContent('3');
    expect(screen.getByTestId('ps--item-3--indicator')).toHaveTextContent('4');
  });

  it('maps step status to shared NumericBadge variants without adding interactive indicators', () => {
    render(<Fixture step={2} />);
    const variants = [
      ['secondary', 'neutral'],
      ['secondary', 'danger'],
      ['secondary', 'brand'],
      ['outline', 'neutral'],
    ];
    for (const [index, [type, color]] of variants.entries()) {
      const indicator = screen.getByTestId(`ps--item-${index}--indicator`);
      expect(indicator).toHaveAttribute('data-type', type);
      expect(indicator).toHaveAttribute('data-color', color);
      expect(indicator).toHaveAttribute('aria-hidden', 'true');
      expect(indicator).not.toHaveAttribute('tabindex');
    }
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('lets StepperIndicator children replace the default content', () => {
    render(
      <Fixture
        steps={[
          { title: 'General', status: 'completed', indicator: 'A' },
          { title: 'Rules', indicator: <svg data-testid='lock' /> },
          { title: 'Review' },
        ]}
      />,
    );
    expect(screen.getByTestId('ps--item-0--indicator')).toHaveTextContent(/^A$/);
    expect(screen.getByTestId('ps--item-0--indicator').querySelector('svg')).toBeNull();
    expect(within(screen.getByTestId('ps--item-1--indicator')).getByTestId('lock')).toBeTruthy();
    expect(screen.getByTestId('ps--item-2--indicator')).toHaveTextContent('3');
  });

  it('renders count - 1 separators: StepperSeparator renders nothing on the last item', () => {
    render(<Fixture />);
    for (const i of [0, 1, 2]) {
      expect(screen.getByTestId(`ps--item-${i}--separator`)).toBeInTheDocument();
    }
    expect(screen.queryByTestId('ps--item-3--separator')).toBeNull();
    expect(document.querySelectorAll('[data-testid$="--separator"]')).toHaveLength(3);
  });

  it('gives every indicator status its own padding, the upcoming one net of its border', () => {
    render(<Fixture step={2} />);
    const completed = screen.getByTestId('ps--item-0--indicator');
    expect(completed).toHaveClass('px-2', 'py-2');
    expect(completed).not.toHaveClass('px-4');
    for (const i of [1, 2]) {
      const indicator = screen.getByTestId(`ps--item-${i}--indicator`);
      expect(indicator).toHaveClass('px-4', 'py-2');
      expect(indicator).not.toHaveClass('px-3', 'py-1');
    }
    const upcoming = screen.getByTestId('ps--item-3--indicator');
    expect(upcoming).toHaveClass('border-1', 'px-3', 'py-1');
    expect(upcoming).not.toHaveClass('px-4');
    expect(upcoming).not.toHaveClass('py-2');
  });

  it('lays the trigger out as a grid: indicator over two rows, title row 1, description row 2', () => {
    render(
      <Fixture steps={[{ title: 'General', description: 'Optional' }, { title: 'Review' }]} />,
    );
    expect(trigger(0)).toHaveClass(
      'grid',
      'grid-cols-[auto_minmax(0,1fr)]',
      'grid-rows-[20px]',
      'gap-x-4',
    );
    expect(screen.getByTestId('ps--item-0--indicator')).toHaveClass('row-span-2', 'col-start-1');
    expect(screen.getByTestId('ps--item-0--title')).toHaveClass('col-start-2', 'row-start-1');
    expect(screen.getByTestId('ps--item-0--title')).not.toHaveClass('-mb-2');
    expect(screen.getByTestId('ps--item-0--description')).toHaveClass(
      'col-start-2',
      'row-start-2',
      '-mt-2',
    );
    for (const part of ['title', 'description']) {
      expect(screen.getByTestId(`ps--item-0--${part}`)).toHaveClass(
        'max-w-320',
        'truncate',
        'block',
      );
    }
  });

  it('puts the bar styles on the list and keeps the root a plain container', () => {
    render(<Fixture />);
    expect(screen.getByTestId('ps--list')).toHaveClass(
      'px-24',
      'pb-12',
      'flex',
      'items-start',
      'list-none',
    );
    expect(screen.getByTestId('ps--list')).not.toHaveClass('border-b-1');
    expect(screen.getByTestId('ps')).not.toHaveClass('border-b-1');
    expect(screen.getByTestId('ps')).not.toHaveClass('px-24');
  });

  it('renders type="button" and never submits a surrounding form', async () => {
    const onSubmit = rs.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Fixture withNav />
      </form>,
    );
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('type', 'button');
    }
    await userEvent.click(trigger(2));
    await userEvent.click(next());
    await userEvent.click(prev());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(trigger(2)).toHaveAttribute('aria-current', 'step');
  });

  it('runs a consumer onClick, and preventDefault in it cancels navigation', async () => {
    const onClick = rs.fn();
    const onBlocked = rs.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const onStepChange = rs.fn();
    render(
      <Fixture
        onStepChange={onStepChange}
        steps={[
          { title: 'General' },
          { title: 'Rules', trigger: { onClick } },
          { title: 'Review', trigger: { onClick: onBlocked } },
        ]}
      />,
    );
    await userEvent.click(trigger(1));
    expect(onClick).toHaveBeenCalledOnce();
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    await userEvent.click(trigger(2));
    expect(onBlocked).toHaveBeenCalledOnce();
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(onStepChange).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['step', { step: 4 }, 3],
    ['step', { step: -1 }, 0],
    ['defaultStep', { defaultStep: 99 }, 3],
  ] as const)('clamps an out-of-range %s and warns', (_, props, expected) => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<Fixture {...props} />);
    expect(trigger(expected)).toHaveAttribute('aria-current', 'step');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('out of range'));
  });

  it('keeps the last step current when an uncontrolled count shrinks below the step, and warns', async () => {
    const Items: FC<{ count: number }> = ({ count }) => (
      <Fixture steps={POLICY.slice(0, count).map(title => ({ title }))} />
    );
    const { rerender } = render(<Items count={4} />);
    await userEvent.click(trigger(3));
    expect(trigger(3)).toHaveAttribute('aria-current', 'step');

    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    rerender(<Items count={2} />);
    expect(currentSteps()).toHaveLength(1);
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(trigger(1)).toHaveAttribute('data-status', 'active');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('out of range'));

    await userEvent.click(trigger(0));
    expect(trigger(0)).toHaveAttribute('aria-current', 'step');
    expect(currentSteps()).toHaveLength(1);
  });

  it('does not fire onStepChange for a click on the current step', async () => {
    const onStepChange = rs.fn();
    render(<Fixture defaultStep={1} onStepChange={onStepChange} />);
    await userEvent.click(trigger(1));
    expect(onStepChange).not.toHaveBeenCalled();
  });

  it('does not warn for an in-range step', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<Fixture step={3} />);
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns for more than six steps', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<Fixture steps={['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(title => ({ title }))} />);
    expect(screen.getAllByRole('button')).toHaveLength(7);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('7 steps'));
  });

  it('works when items sit inside a wrapper component, since index is explicit', async () => {
    const Steps = () => (
      <>
        {['General', 'Rules', 'Review'].map((title, i) => (
          <StepperItem key={title} index={i}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>{title}</StepperTitle>
            </StepperTrigger>
            <StepperSeparator />
          </StepperItem>
        ))}
      </>
    );
    render(
      <Stepper data-testid='ps' count={3}>
        <StepperList>
          <Steps />
        </StepperList>
      </Stepper>,
    );
    expect(screen.getByTestId('ps--item-2--indicator')).toHaveTextContent('3');
    expect(screen.queryByTestId('ps--item-2--separator')).toBeNull();
    await userEvent.click(trigger(2));
    expect(trigger(2)).toHaveAttribute('aria-current', 'step');
  });

  it('changes step when the title span inside the tooltip trigger is clicked', async () => {
    render(<Fixture />);
    await userEvent.click(screen.getByTestId('ps--item-3--title'));
    expect(trigger(3)).toHaveAttribute('aria-current', 'step');
  });

  it('merges className and forwards refs to the real node of every part', () => {
    const refs = {
      root: createRef<HTMLDivElement>(),
      list: createRef<HTMLOListElement>(),
      item: createRef<HTMLLIElement>(),
      trigger: createRef<HTMLButtonElement>(),
      indicator: createRef<HTMLSpanElement>(),
      title: createRef<HTMLSpanElement>(),
      description: createRef<HTMLSpanElement>(),
      separator: createRef<HTMLSpanElement>(),
      content: createRef<HTMLDivElement>(),
      prev: createRef<HTMLButtonElement>(),
      next: createRef<HTMLButtonElement>(),
    };
    render(
      <Stepper data-testid='ps' count={2} ref={refs.root} className='c-root'>
        <StepperList ref={refs.list} className='c-list'>
          <StepperItem index={0} ref={refs.item} className='c-item'>
            <StepperTrigger ref={refs.trigger} className='c-trigger'>
              <StepperIndicator ref={refs.indicator} className='c-indicator' />
              <StepperTitle ref={refs.title} className='c-title'>
                General
              </StepperTitle>
              <StepperDescription ref={refs.description} className='c-description'>
                Optional
              </StepperDescription>
            </StepperTrigger>
            <StepperSeparator ref={refs.separator} className='c-separator' />
          </StepperItem>
        </StepperList>
        <StepperContent index={0} ref={refs.content} className='c-content'>
          Body
        </StepperContent>
        <StepperPrevTrigger ref={refs.prev} className='c-prev'>
          Back
        </StepperPrevTrigger>
        <StepperNextTrigger ref={refs.next} className='c-next'>
          Next
        </StepperNextTrigger>
      </Stepper>,
    );
    const nodes: [keyof typeof refs, string, string][] = [
      ['root', 'ps', 'DIV'],
      ['list', 'ps--list', 'OL'],
      ['item', 'ps--item-0', 'LI'],
      ['trigger', 'ps--item-0--trigger', 'BUTTON'],
      ['indicator', 'ps--item-0--indicator', 'SPAN'],
      ['title', 'ps--item-0--title', 'SPAN'],
      ['description', 'ps--item-0--description', 'SPAN'],
      ['separator', 'ps--item-0--separator', 'SPAN'],
      ['content', 'ps--content-0', 'DIV'],
      ['prev', 'ps--prev-trigger', 'BUTTON'],
      ['next', 'ps--next-trigger', 'BUTTON'],
    ];
    for (const [key, testId, tag] of nodes) {
      const node = screen.getByTestId(testId);
      expect(refs[key].current).toBe(node);
      expect(node.tagName).toBe(tag);
      expect(node).toHaveClass(`c-${key}`);
    }
    expect(trigger(0)).toHaveClass('cursor-pointer');
  });

  it('sets data-slot on every part', () => {
    render(
      <Fixture
        withContent
        withNav
        steps={[{ title: 'General', description: 'Optional' }, { title: 'Review' }]}
      />,
    );
    const root = screen.getByTestId('ps');
    expect(root).toHaveAttribute('data-slot', 'stepper');
    for (const [testId, slot] of [
      ['ps--list', 'stepper-list'],
      ['ps--item-0', 'stepper-item'],
      ['ps--item-0--trigger', 'stepper-trigger'],
      ['ps--item-0--indicator', 'stepper-indicator'],
      ['ps--item-0--title', 'stepper-title'],
      ['ps--item-0--description', 'stepper-description'],
      ['ps--item-0--separator', 'stepper-separator'],
      ['ps--content-0', 'stepper-content'],
      ['ps--prev-trigger', 'stepper-previous'],
      ['ps--next-trigger', 'stepper-next'],
    ] as const) {
      expect(within(root).getByTestId(testId)).toHaveAttribute('data-slot', slot);
    }
    expect(within(root).getByTestId('ps--item-0--description')).toHaveTextContent('Optional');
  });

  it('keeps data-orientation="horizontal" and the raw trigger data-state (Zag), and drops data-complete/current/incomplete', async () => {
    render(<Fixture withContent />);
    for (const testId of ['ps', 'ps--list', 'ps--item-0', 'ps--item-0--separator']) {
      expect(screen.getByTestId(testId)).toHaveAttribute('data-orientation', 'horizontal');
    }
    expect(trigger(0)).toHaveAttribute('data-orientation', 'horizontal');
    expect(content(0)).toHaveAttribute('data-orientation', 'horizontal');
    expect(trigger(0)).toHaveAttribute('data-state', 'open');
    expect(trigger(1)).toHaveAttribute('data-state', 'closed');
    await userEvent.click(trigger(1));
    expect(trigger(1)).toHaveAttribute('data-state', 'open');
    for (const attr of ['data-complete', 'data-current', 'data-incomplete', 'dir']) {
      expect(document.querySelector(`[${attr}]`)).toBeNull();
    }
    expect(screen.getByTestId('ps')).not.toHaveAttribute('style');
  });
});

describe('Stepper — content', () => {
  it('keeps every StepperContent mounted and shows only the current one', async () => {
    render(<Fixture withContent />);
    expect(content(0)).toBeVisible();
    for (const i of [1, 2, 3]) {
      expect(content(i)).toBeInTheDocument();
      expect(content(i)).not.toBeVisible();
      expect(content(i)).toHaveAttribute('hidden');
      expect(content(i)).toHaveAttribute('data-state', 'closed');
    }
    await userEvent.click(trigger(2));
    expect(content(2)).toBeVisible();
    expect(content(2)).toHaveAttribute('data-state', 'open');
    expect(content(0)).not.toBeVisible();
  });

  it('keeps field values when moving between steps', async () => {
    render(<Fixture withContent />);
    const input = within(content(0)).getByRole('textbox');
    await userEvent.type(input, 'Policy A');
    await userEvent.click(trigger(1));
    await userEvent.click(trigger(0));
    expect(within(content(0)).getByRole('textbox')).toHaveValue('Policy A');
  });

  it('follows a controlled step', () => {
    const { rerender } = render(<Fixture withContent step={1} />);
    expect(content(1)).toBeVisible();
    rerender(<Fixture withContent step={3} />);
    expect(content(3)).toBeVisible();
    expect(content(1)).not.toBeVisible();
  });
});

describe('Stepper — Prev / Next triggers', () => {
  it('moves back and forward and fires onStepChange', async () => {
    const onStepChange = rs.fn();
    render(<Fixture withNav withContent onStepChange={onStepChange} />);
    await userEvent.click(next());
    expect(onStepChange).toHaveBeenLastCalledWith(change(1, 'next-press'));
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(content(1)).toBeVisible();
    await userEvent.click(next());
    expect(trigger(2)).toHaveAttribute('aria-current', 'step');
    await userEvent.click(prev());
    expect(onStepChange).toHaveBeenLastCalledWith(change(1, 'previous-press'));
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
  });

  it('disables Prev on the first step and Next on the last step', async () => {
    render(<Fixture withNav />);
    expect(prev()).toBeDisabled();
    expect(next()).toBeEnabled();
    await userEvent.click(trigger(3));
    expect(prev()).toBeEnabled();
    expect(next()).toBeDisabled();
  });

  it('never moves the step to count (Ark "completed"): there is always a current step', async () => {
    const onStepChange = rs.fn();
    render(<Fixture withNav withContent onStepChange={onStepChange} />);
    for (let i = 0; i < 6; i++) await userEvent.click(next());
    expect(onStepChange.mock.calls.map(([d]) => d.step)).toEqual([1, 2, 3]);
    expect(trigger(3)).toHaveAttribute('aria-current', 'step');
    expect(currentSteps()).toHaveLength(1);
    expect(content(3)).toBeVisible();
  });

  it('blocks a last-step Next even when an asChild child ignores disabled', async () => {
    const onStepChange = rs.fn();
    render(
      <Stepper data-testid='ps' count={2} defaultStep={1} onStepChange={onStepChange}>
        <StepperList>
          {['A', 'B'].map((title, i) => (
            <StepperItem key={title} index={i}>
              <StepperTrigger>
                <StepperTitle>{title}</StepperTitle>
              </StepperTrigger>
            </StepperItem>
          ))}
        </StepperList>
        <StepperNextTrigger asChild>
          <div data-testid='fake-next'>Next</div>
        </StepperNextTrigger>
      </Stepper>,
    );
    await userEvent.click(screen.getByTestId('fake-next'));
    expect(onStepChange).not.toHaveBeenCalled();
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    // D5 (named): a host with no `disabled` gets aria-disabled; the DS sets nothing on it.
    expect(screen.getByTestId('fake-next')).toHaveAttribute('aria-disabled', 'true');
  });

  it('renders the asChild child as the trigger, keeping its own attributes', async () => {
    render(
      <Stepper data-testid='ps' count={2}>
        <StepperList>
          {['A', 'B'].map((title, i) => (
            <StepperItem key={title} index={i}>
              <StepperTrigger>
                <StepperTitle>{title}</StepperTitle>
              </StepperTrigger>
            </StepperItem>
          ))}
        </StepperList>
        <StepperNextTrigger asChild>
          <button type='button' className='child' data-foo='bar'>
            Next
          </button>
        </StepperNextTrigger>
      </Stepper>,
    );
    expect(next()).toHaveClass('child');
    expect(next()).toHaveAttribute('data-foo', 'bar');
    expect(next()).toHaveAttribute('data-slot', 'stepper-next');
    await userEvent.click(next());
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
  });

  it.each([
    ['Next on the last step', 1, 'next'],
    ['Prev on the first step', 0, 'prev'],
  ] as const)(
    'keeps %s disabled when an asChild child sets disabled={false}',
    async (_, defaultStep, which) => {
      const onStepChange = rs.fn();
      render(
        <Stepper data-testid='ps' count={2} defaultStep={defaultStep} onStepChange={onStepChange}>
          {which === 'next' ? (
            <StepperNextTrigger asChild>
              <Button disabled={false}>Next</Button>
            </StepperNextTrigger>
          ) : (
            <StepperPrevTrigger asChild>
              <Button disabled={false}>Back</Button>
            </StepperPrevTrigger>
          )}
        </Stepper>,
      );
      const button = which === 'next' ? next() : prev();
      expect(button).toBeDisabled();
      // A DS Button resolves to a <button> host: native disabled only (R127).
      expect(button).not.toHaveAttribute('aria-disabled');
      await userEvent.click(button);
      expect(onStepChange).not.toHaveBeenCalled();
    },
  );

  it('keeps an asChild child disabled={true} on an enabled step', () => {
    render(
      <Stepper data-testid='ps' count={3} defaultStep={1}>
        <StepperPrevTrigger asChild>
          <Button disabled>Back</Button>
        </StepperPrevTrigger>
        <StepperNextTrigger asChild>
          <Button disabled>Next</Button>
        </StepperNextTrigger>
      </Stepper>,
    );
    expect(prev()).toBeDisabled();
    expect(next()).toBeDisabled();
  });

  it.each([
    ['Next', 0, StepperNextTrigger, 'ps--next-trigger', 1, 'next-press'],
    ['Prev', 2, StepperPrevTrigger, 'ps--prev-trigger', 1, 'previous-press'],
  ] as const)(
    'runs a consumer onClick on %s, plain and on an asChild Button',
    async (_, defaultStep, Trigger, testId, expected, reason) => {
      const onClick = rs.fn();
      const childClick = rs.fn();
      const onStepChange = rs.fn();
      const { unmount } = render(
        <Stepper data-testid='ps' count={3} defaultStep={defaultStep} onStepChange={onStepChange}>
          <Trigger onClick={onClick}>Go</Trigger>
        </Stepper>,
      );
      await userEvent.click(screen.getByTestId(testId));
      expect(onClick).toHaveBeenCalledOnce();
      expect(onStepChange).toHaveBeenLastCalledWith(change(expected, reason));
      unmount();

      render(
        <Stepper data-testid='ps' count={3} defaultStep={defaultStep} onStepChange={onStepChange}>
          <Trigger asChild onClick={onClick}>
            <Button onClick={childClick}>Go</Button>
          </Trigger>
        </Stepper>,
      );
      await userEvent.click(screen.getByTestId(testId));
      expect(childClick).toHaveBeenCalledOnce();
      expect(onClick).toHaveBeenCalledTimes(2);
      expect(onStepChange).toHaveBeenCalledTimes(2);
      expect(onStepChange).toHaveBeenLastCalledWith(change(expected, reason));
    },
  );

  it.each([
    ['Next', 0, StepperNextTrigger, 'ps--next-trigger'],
    ['Prev', 2, StepperPrevTrigger, 'ps--prev-trigger'],
  ] as const)(
    'lets preventDefault in a consumer onClick on %s cancel navigation',
    async (_, defaultStep, Trigger, testId) => {
      const onStepChange = rs.fn();
      const childClick = rs.fn((e: { preventDefault: () => void }) => e.preventDefault());
      render(
        <Stepper data-testid='ps' count={3} defaultStep={defaultStep} onStepChange={onStepChange}>
          <Trigger asChild>
            <Button onClick={childClick}>Go</Button>
          </Trigger>
        </Stepper>,
      );
      await userEvent.click(screen.getByTestId(testId));
      expect(childClick).toHaveBeenCalledOnce();
      expect(onStepChange).not.toHaveBeenCalled();
    },
  );

  it('steps back from the shown step after an uncontrolled count shrinks', async () => {
    const Items: FC<{ count: number }> = ({ count }) => (
      <Fixture withNav steps={POLICY.slice(0, count).map(title => ({ title }))} />
    );
    const { rerender } = render(<Items count={4} />);
    await userEvent.click(trigger(3));
    rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    rerender(<Items count={2} />);
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(prev()).toBeEnabled();
    await userEvent.click(prev());
    expect(trigger(0)).toHaveAttribute('aria-current', 'step');
    expect(prev()).toBeDisabled();
  });

  it('never submits the form when Next swaps for the submit button on the last step', async () => {
    const onSubmit = rs.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const Recipe = () => {
      const [step, setStep] = useState(0);
      return (
        <form onSubmit={onSubmit}>
          <Stepper data-testid='ps' count={3} step={step} onStepChange={d => setStep(d.step)}>
            {step === 2 ? (
              <Button type='submit' data-testid='submit'>
                Create
              </Button>
            ) : (
              <StepperNextTrigger asChild>
                <Button>Next</Button>
              </StepperNextTrigger>
            )}
          </Stepper>
        </form>
      );
    };
    render(<Recipe />);
    await userEvent.click(next());
    await userEvent.click(next());
    expect(screen.getByTestId('submit')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByTestId('submit'));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('keeps a consumer disabled on Next', () => {
    render(
      <Stepper data-testid='ps' count={2}>
        <StepperNextTrigger disabled>Next</StepperNextTrigger>
      </Stepper>,
    );
    expect(next()).toBeDisabled();
  });

  it('Q2 (not copied): a child type="submit" on Next stays type="button" and never submits', async () => {
    const onSubmit = rs.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Stepper data-testid='ps' count={3}>
          <StepperList>
            {['A', 'B', 'C'].map((title, i) => (
              <StepperItem key={title} index={i}>
                <StepperTrigger>
                  <StepperTitle>{title}</StepperTitle>
                </StepperTrigger>
              </StepperItem>
            ))}
          </StepperList>
          <StepperNextTrigger asChild>
            <button type='submit'>Next</button>
          </StepperNextTrigger>
        </Stepper>
      </form>,
    );
    expect(next()).toHaveAttribute('type', 'button');
    await userEvent.click(next());
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('Stepper — Review Focus 5: an uncontrolled count shrink (Q1, copied)', () => {
  const Items: FC<{ count: number; onStepChange: StepperProps['onStepChange'] }> = ({
    count,
    onStepChange,
  }) => (
    <Fixture
      withNav
      onStepChange={onStepChange}
      steps={POLICY.slice(0, count).map(title => ({ title }))}
    />
  );
  const shrink = async (onStepChange: StepperProps['onStepChange']) => {
    const { rerender } = render(<Items count={4} onStepChange={onStepChange} />);
    await userEvent.click(trigger(3));
    rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    rerender(<Items count={2} onStepChange={onStepChange} />);
  };

  it('shows one current step, the last, while no trigger is data-state="open" (raw step 3)', async () => {
    await shrink(undefined);
    expect(currentSteps()).toHaveLength(1);
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    for (const index of [0, 1]) expect(trigger(index)).not.toHaveAttribute('data-state', 'open');
  });

  it('steps Prev back from the shown step', async () => {
    const onStepChange = rs.fn();
    await shrink(onStepChange);
    await userEvent.click(prev());
    expect(onStepChange).toHaveBeenLastCalledWith(change(0, 'previous-press'));
  });

  it('fires onStepChange({ step: 1 }) for a click on the shown step', async () => {
    const onStepChange = rs.fn();
    await shrink(onStepChange);
    await userEvent.click(trigger(1));
    expect(onStepChange).toHaveBeenLastCalledWith(change(1, 'item-press'));
    expect(trigger(1)).toHaveAttribute('data-state', 'open');
  });
});

describe('Stepper — hooks', () => {
  it('useStepperItemContext exposes index, current, last and status', async () => {
    const seen: Record<number, unknown> = {};
    const Probe = () => {
      const { index, current, last, status } = useStepperItemContext();
      seen[index] = { current, last, status };
      return null;
    };
    render(
      <Stepper data-testid='ps' count={3} defaultStep={1}>
        <StepperList>
          {(['completed', 'danger', undefined] as const).map((status, i) => (
            <StepperItem key={String(i)} index={i} status={status}>
              <StepperTrigger>
                <StepperTitle>{`Step ${i}`}</StepperTitle>
                <Probe />
              </StepperTrigger>
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>,
    );
    expect(seen).toEqual({
      0: { current: false, last: false, status: 'completed' },
      1: { current: true, last: false, status: 'active' },
      2: { current: false, last: true, status: 'upcoming' },
    });
    await userEvent.click(trigger(0));
    expect(seen[1]).toEqual({ current: false, last: false, status: 'danger' });
  });

  it('useStepperItemContext throws outside a StepperItem', () => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const Probe = () => {
      useStepperItemContext();
      return null;
    };
    expect(() =>
      render(
        <Stepper count={1}>
          <Probe />
        </Stepper>,
      ),
    ).toThrow(/inside a StepperItem/);
  });

  // Replaces the DS `useStepperContext never goes past the last step, unlike Ark` and `drops an
  // onStepChange at count reached through the raw Ark API` (both compare with Ark's own context).
  it('useStepperContext().setStep(count) is dropped and a step is still current', async () => {
    let api: UseStepperContextReturn | undefined;
    const Probe = () => {
      api = useStepperContext();
      return null;
    };
    const onStepChange = rs.fn();
    render(<FixtureWithProbe probe={<Probe />} defaultStep={3} onStepChange={onStepChange} />);
    expect(api?.value).toBe(3);
    expect(api?.count).toBe(4);
    expect(api?.hasNextStep).toBe(false);
    expect(api?.hasPrevStep).toBe(true);
    await act(async () => api?.goToNextStep());
    await act(async () => api?.setStep(4));
    await act(async () => api?.setStep(99));
    expect(api?.value).toBe(3);
    expect(onStepChange).not.toHaveBeenCalled();
    expect(currentSteps()).toHaveLength(1);
    expect(trigger(3)).toHaveAttribute('aria-current', 'step');
    expect(content(3)).toBeVisible();
    await act(async () => api?.goToPrevStep());
    expect(api?.value).toBe(2);
    expect(onStepChange).toHaveBeenLastCalledWith(change(2, 'imperative'));
    await act(async () => api?.resetStep());
    expect(api?.value).toBe(0);
    expect(onStepChange).toHaveBeenLastCalledWith(change(0, 'imperative'));
  });

  it('useStepper + StepperRootProvider drive the same parts with the same guards', async () => {
    const onStepChange = rs.fn();
    const External = () => {
      const stepper = useStepper({ count: 3, defaultStep: 7, onStepChange });
      return (
        <>
          <button type='button' data-testid='external-next' onClick={stepper.goToNextStep}>
            External next
          </button>
          <StepperRootProvider
            value={stepper}
            data-testid='ps'
            statusLabels={{ completed: 'Done' }}
          >
            <StepperList>
              {['A', 'B', 'C'].map((title, i) => (
                <StepperItem key={title} index={i} status='completed'>
                  <StepperTrigger>
                    <StepperTitle>{title}</StepperTitle>
                  </StepperTrigger>
                </StepperItem>
              ))}
            </StepperList>
            <StepperNextTrigger>Next</StepperNextTrigger>
          </StepperRootProvider>
        </>
      );
    };
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<External />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('out of range'));
    expect(screen.getByTestId('ps')).toHaveAttribute('data-slot', 'stepper');
    expect(trigger(2)).toHaveAttribute('aria-current', 'step');
    expect(next()).toBeDisabled();
    await userEvent.click(screen.getByTestId('external-next'));
    expect(onStepChange).not.toHaveBeenCalled();
    expect(trigger(0)).toHaveAccessibleName('A, Done');
    await userEvent.click(trigger(0));
    expect(onStepChange).toHaveBeenLastCalledWith(change(0, 'item-press'));
    await userEvent.click(screen.getByTestId('external-next'));
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(onStepChange).toHaveBeenLastCalledWith(change(1, 'imperative'));
  });

  it('useStepper().setStep clamps, so the machine never reaches Ark "completed"', async () => {
    const onStepChange = rs.fn();
    const { result } = renderHook(() => useStepper({ count: 3, onStepChange }));
    await act(async () => result.current.setStep(3));
    expect(result.current.value).toBe(2);
    expect(result.current.isCompleted).toBe(false);
    expect(result.current.hasNextStep).toBe(false);
    expect(onStepChange).toHaveBeenLastCalledWith(change(2, 'imperative'));
    await act(async () => result.current.goToPrevStep());
    expect(result.current.value).toBe(1);
    expect(onStepChange).toHaveBeenLastCalledWith(change(1, 'imperative'));
    await act(async () => result.current.setStep(-1));
    expect(result.current.value).toBe(0);
    expect(result.current.hasPrevStep).toBe(false);
    await act(async () => result.current.goToNextStep());
    expect(result.current.value).toBe(1);
    expect(result.current.percent).toBe((1 / 3) * 100);
    await act(async () => result.current.resetStep());
    expect(result.current.value).toBe(0);
    expect(onStepChange).toHaveBeenCalledTimes(5);
  });

  it('useStepper().goToNextStep from a button outside StepperRootProvider moves aria-current, and getItemState reads the step', async () => {
    let stepper: UseStepperReturn | undefined;
    const External = () => {
      stepper = useStepper({ id: 'flow', count: 3 });
      return (
        <>
          <button type='button' data-testid='external-next' onClick={stepper.goToNextStep}>
            External next
          </button>
          <StepperRootProvider value={stepper} data-testid='ps'>
            <StepperList>
              {['A', 'B', 'C'].map((title, i) => (
                <StepperItem key={title} index={i}>
                  <StepperTrigger>
                    <StepperTitle>{title}</StepperTitle>
                  </StepperTrigger>
                </StepperItem>
              ))}
            </StepperList>
            <StepperContent index={1}>Body</StepperContent>
          </StepperRootProvider>
        </>
      );
    };
    render(<External />);
    await userEvent.click(screen.getByTestId('external-next'));
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(stepper?.getItemState({ index: 1 })).toEqual({
      index: 1,
      first: false,
      last: false,
      current: true,
      completed: false,
      incomplete: false,
      triggerId: 'flow:trigger:1',
      contentId: 'flow:content:1',
    });
    expect(stepper?.getItemState({ index: 0 })).toMatchObject({ first: true, completed: true });
    expect(stepper?.getItemState({ index: 2 })).toMatchObject({ last: true, incomplete: true });
    expect(trigger(1)).toHaveAttribute('id', 'flow:trigger:1');
    expect(content(1)).toHaveAttribute('id', 'flow:content:1');
    expect(content(1)).toHaveAttribute('aria-labelledby', 'flow:trigger:1');
  });

  it.each([
    ['StepperList', () => <StepperList>{null}</StepperList>],
    [
      'StepperItem',
      () => (
        <StepperItem index={0}>
          <StepperTrigger>A</StepperTrigger>
        </StepperItem>
      ),
    ],
    ['StepperContent', () => <StepperContent index={0}>Body</StepperContent>],
    ['StepperPrevTrigger', () => <StepperPrevTrigger>Back</StepperPrevTrigger>],
    ['StepperNextTrigger', () => <StepperNextTrigger>Next</StepperNextTrigger>],
    [
      'useStepperContext',
      () => {
        const Probe = () => {
          useStepperContext();
          return null;
        };
        return <Probe />;
      },
    ],
  ] as const)('throws a [Stepper] error for %s outside a Stepper', (part, Part) => {
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Part />)).toThrow(
      `[Stepper] ${part} must be used inside a Stepper or StepperRootProvider.`,
    );
  });

  it('warns for a StepperItem outside a StepperList', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Stepper count={1}>
        <StepperItem index={0}>
          <StepperTrigger>
            <StepperTitle>A</StepperTitle>
          </StepperTrigger>
        </StepperItem>
      </Stepper>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('inside a StepperList'));
  });
});

const A11Y_STEPS: FixtureStep[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', status: 'danger', description: 'Optional' },
  { title: 'Scope' },
  { title: 'Review' },
];

const renderA11y = (props: FixtureProps = {}) =>
  render(<Fixture defaultStep={2} steps={A11Y_STEPS} {...props} />);

describe('Stepper — accessibility', () => {
  it('is a list of list items holding buttons', () => {
    renderA11y();
    const list = screen.getByRole('list', { name: 'Create policy steps' });
    expect(list.tagName).toBe('OL');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    for (const item of items) {
      expect(within(item).getByRole('button')).toBeInTheDocument();
    }
  });

  it('carries none of the tab ARIA Ark emits', () => {
    const { container } = renderA11y({ withContent: true });
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('tabpanel', { hidden: true })).toBeNull();
    for (const attribute of ['aria-selected', 'aria-owns', 'aria-controls', 'aria-orientation']) {
      expect(container.querySelector(`[${attribute}]`)).toBeNull();
    }
  });

  it('keeps a consumer aria-controls and role on the button', () => {
    renderA11y({
      steps: [
        { title: 'General', trigger: { 'aria-controls': 'panel' } },
        { title: 'Review', trigger: { role: 'link' } },
      ],
    });
    expect(trigger(0)).toHaveAttribute('aria-controls', 'panel');
    expect(trigger(1)).toHaveAttribute('role', 'link');
  });

  it('puts aria-current="step" on the button, never on the list item', () => {
    renderA11y();
    expect(trigger(2)).toHaveAttribute('aria-current', 'step');
    for (const item of screen.getAllByRole('listitem')) {
      expect(item).not.toHaveAttribute('aria-current');
    }
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1);
  });

  it('takes aria-label and aria-labelledby on StepperList, not the root', () => {
    render(
      <>
        <h2 id='steps-title'>Create policy</h2>
        <Stepper data-testid='ps' count={1}>
          <StepperList aria-labelledby='steps-title'>
            <StepperItem index={0}>
              <StepperTrigger>
                <StepperTitle>General</StepperTitle>
              </StepperTrigger>
            </StepperItem>
          </StepperList>
        </Stepper>
      </>,
    );
    expect(screen.getByTestId('ps--list')).toHaveAttribute('aria-labelledby', 'steps-title');
    expect(screen.getByRole('list', { name: 'Create policy' })).toBe(
      screen.getByTestId('ps--list'),
    );
    expect(screen.getByTestId('ps')).not.toHaveAttribute('aria-labelledby');
  });

  it('hides the indicator and separator from assistive tech', () => {
    renderA11y();
    expect(screen.getByTestId('ps--item-0--indicator')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('ps--item-0--separator')).toHaveAttribute('aria-hidden', 'true');
  });

  it('names each button by title, description and status suffix', () => {
    renderA11y();
    expect(screen.getByRole('button', { name: 'General, Completed' })).toBe(trigger(0));
    expect(screen.getByRole('button', { name: /^Rules\s?Optional, Has errors$/ })).toBe(trigger(1));
    expect(screen.getByRole('button', { name: 'Scope' })).toBe(trigger(2));
    expect(screen.getByRole('button', { name: 'Review' })).toBe(trigger(3));
  });

  it('puts the status suffix last inside the trigger, as a screen-reader-only span', () => {
    renderA11y();
    const last = trigger(0).lastElementChild;
    expect(last).toHaveClass('sr-only');
    expect(last).toHaveTextContent(', Completed');
  });

  it('adds no suffix to active and upcoming steps', () => {
    renderA11y();
    expect(trigger(2)).not.toHaveAccessibleName(/Completed|Has errors/);
    expect(trigger(3)).not.toHaveAccessibleName(/Completed|Has errors/);
  });

  it('overrides the suffix with statusLabels and a per-item statusLabel', () => {
    renderA11y({
      step: 2,
      statusLabels: { completed: 'Terminé', danger: 'Erreurs' },
      steps: [
        { title: 'General', status: 'completed' },
        { title: 'Rules', status: 'danger', statusLabel: 'Fix the rules' },
        { title: 'Review' },
      ],
    });
    expect(trigger(0)).toHaveAccessibleName('General, Terminé');
    expect(trigger(1)).toHaveAccessibleName('Rules, Fix the rules');
  });

  it('reaches every step with Tab, in order', async () => {
    renderA11y();
    const buttons = screen.getAllByRole('button');
    for (const button of buttons) {
      expect(button).toHaveAttribute('tabindex', '0');
    }
    for (const button of buttons) {
      await userEvent.tab();
      expect(button).toHaveFocus();
    }
  });

  it.each(['{Enter}', ' '])('activates a focused step with %s', async key => {
    renderA11y();
    const target = trigger(3);
    target.focus();
    await userEvent.keyboard(key);
    expect(target).toHaveAttribute('aria-current', 'step');
  });
});

describe('Stepper — content accessibility', () => {
  it('renders the current body as a group named by its step trigger', () => {
    renderA11y({ withContent: true });
    const group = screen.getByRole('group', { name: 'Scope' });
    expect(group).toBe(screen.getByTestId('ps--content-2'));
    expect(group).toHaveAttribute('aria-labelledby', trigger(2).id);
    expect(trigger(2).id).not.toBe('');
  });

  it('hides the other bodies from assistive tech', () => {
    renderA11y({ withContent: true });
    expect(screen.getAllByRole('group')).toHaveLength(1);
    for (const i of [0, 1, 3]) {
      expect(screen.getByTestId(`ps--content-${i}`)).toHaveAttribute('hidden');
    }
  });

  it('adds no Tab stop on the body: Tab goes from the last step to the first field', async () => {
    renderA11y({ withContent: true });
    for (const i of [0, 1, 2, 3]) {
      expect(screen.getByTestId(`ps--content-${i}`)).not.toHaveAttribute('tabindex');
    }
    trigger(3).focus();
    await userEvent.tab();
    expect(within(screen.getByTestId('ps--content-2')).getByRole('textbox')).toHaveFocus();
  });

  it('warns when StepperTrigger gets its own id, which would leave the body unnamed', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Stepper count={1} data-testid='ps'>
        <StepperList>
          <StepperItem index={0}>
            <StepperTrigger id='mine'>
              <StepperTitle>General</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        </StepperList>
        <StepperContent index={0}>Body</StepperContent>
      </Stepper>,
    );
    expect(trigger(0)).toHaveAttribute('id', 'mine');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ids.triggerId'));
  });

  it('takes deterministic ids from the root ids prop', () => {
    render(
      <Stepper
        count={1}
        ids={{ triggerId: i => `step-${i}`, contentId: i => `body-${i}` }}
        data-testid='ps'
      >
        <StepperList>
          <StepperItem index={0}>
            <StepperTrigger>
              <StepperTitle>General</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        </StepperList>
        <StepperContent index={0}>Body</StepperContent>
      </Stepper>,
    );
    expect(trigger(0)).toHaveAttribute('id', 'step-0');
    expect(screen.getByTestId('ps--content-0')).toHaveAttribute('id', 'body-0');
    expect(screen.getByTestId('ps--content-0')).toHaveAttribute('aria-labelledby', 'step-0');
  });

  it('maps ids.root and ids.list onto the root and the list', () => {
    render(
      <Stepper count={1} id='flow' ids={{ root: 'flow-root', list: 'flow-list' }} data-testid='ps'>
        <StepperList>
          <StepperItem index={0}>
            <StepperTrigger>
              <StepperTitle>General</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        </StepperList>
      </Stepper>,
    );
    expect(screen.getByTestId('ps')).toHaveAttribute('id', 'flow-root');
    expect(screen.getByTestId('ps--list')).toHaveAttribute('id', 'flow-list');
  });

  it('seeds the trigger and content ids from a root id, which lands on the root as given', () => {
    render(
      <Stepper count={2} id='flow' data-testid='ps'>
        <StepperList>
          {['A', 'B'].map((title, i) => (
            <StepperItem key={title} index={i}>
              <StepperTrigger>
                <StepperTitle>{title}</StepperTitle>
              </StepperTrigger>
            </StepperItem>
          ))}
        </StepperList>
        <StepperContent index={1}>Body</StepperContent>
      </Stepper>,
    );
    expect(screen.getByTestId('ps')).toHaveAttribute('id', 'flow');
    expect(screen.getByTestId('ps--list')).not.toHaveAttribute('id');
    expect(trigger(1)).toHaveAttribute('id', 'flow:trigger:1');
    expect(content(1)).toHaveAttribute('id', 'flow:content:1');
    expect(content(1)).toHaveAttribute('aria-labelledby', 'flow:trigger:1');
  });
});

describe('Stepper — test ids', () => {
  it('cascades {id}--list, --item-{index}, --content-{index}, --prev/next-trigger and the item parts', () => {
    render(
      <Fixture
        withContent
        withNav
        steps={[
          { title: 'General', description: 'Optional' },
          { title: 'Rules' },
          { title: 'Review' },
        ]}
      />,
    );
    const slots: [string, string][] = [
      ['ps', 'stepper'],
      ['ps--list', 'stepper-list'],
      ['ps--item-0--trigger', 'stepper-trigger'],
      ['ps--item-0--indicator', 'stepper-indicator'],
      ['ps--item-0--title', 'stepper-title'],
      ['ps--item-0--description', 'stepper-description'],
      ['ps--item-0--separator', 'stepper-separator'],
      ['ps--prev-trigger', 'stepper-previous'],
      ['ps--next-trigger', 'stepper-next'],
    ];
    for (const index of [0, 1, 2]) {
      slots.push(
        [`ps--item-${index}`, 'stepper-item'],
        [`ps--content-${index}`, 'stepper-content'],
      );
    }
    for (const [testId, slot] of slots) {
      expect(screen.getByTestId(testId)).toHaveAttribute('data-slot', slot);
    }
  });

  it('makes an item override the base for its own parts', () => {
    render(
      <Fixture
        steps={[{ title: 'General', item: { 'data-testid': 'step-general' } }, { title: 'Review' }]}
      />,
    );
    expect(screen.getByTestId('step-general')).toHaveAttribute('data-slot', 'stepper-item');
    for (const part of ['trigger', 'title', 'indicator', 'separator']) {
      expect(screen.getByTestId(`step-general--${part}`)).toBeInTheDocument();
    }
    expect(screen.queryByTestId('ps--item-0')).toBeNull();
    expect(screen.getByTestId('ps--item-1--trigger')).toBeInTheDocument();
  });

  it('lets a part override only its own id', () => {
    render(
      <Fixture steps={[{ title: 'General', trigger: { 'data-testid': 'general-button' } }]} />,
    );
    expect(screen.getByTestId('general-button')).toHaveAttribute('data-slot', 'stepper-trigger');
    expect(screen.getByTestId('ps--item-0--title')).toBeInTheDocument();
  });

  it('lets Content, Prev and Next override their own ids, plain or asChild', () => {
    render(
      <Stepper data-testid='ps' count={2} defaultStep={1}>
        <StepperContent index={0} data-testid='body'>
          Body
        </StepperContent>
        <StepperPrevTrigger data-testid='back'>Back</StepperPrevTrigger>
        <StepperNextTrigger asChild data-testid='next'>
          <Button>Next</Button>
        </StepperNextTrigger>
      </Stepper>,
    );
    const overrides: [string, string, string][] = [
      ['body', 'stepper-content', 'ps--content-0'],
      ['back', 'stepper-previous', 'ps--prev-trigger'],
      ['next', 'stepper-next', 'ps--next-trigger'],
    ];
    for (const [testId, slot, derived] of overrides) {
      expect(screen.getByTestId(testId)).toHaveAttribute('data-slot', slot);
      expect(screen.queryByTestId(derived)).toBeNull();
    }
    expect(screen.getByTestId('next').tagName).toBe('BUTTON');
  });

  it('honours an item override without a root id', () => {
    render(
      <Fixture
        data-testid={undefined}
        steps={[{ title: 'General', item: { 'data-testid': 'step-general' } }]}
      />,
    );
    expect(screen.getByTestId('step-general--title')).toBeInTheDocument();
  });

  it('keeps the DOM clean without a data-testid', () => {
    const { container } = render(
      <Fixture
        data-testid={undefined}
        withContent
        withNav
        steps={[{ title: 'General', description: 'Optional' }, { title: 'Review' }]}
      />,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('never inherits the parent cascade base as its own id', () => {
    const { container } = render(
      <TestIdProvider value='drawer'>
        <Fixture data-testid={undefined} steps={[{ title: 'General' }]} />
      </TestIdProvider>,
    );
    expect(container.querySelector('[data-testid="drawer"]')).toBeNull();
    expect(container.querySelector('[data-testid]')).toBeNull();
  });
});

const PROPS = '{"flow": "create policy", "step": "Правила — rules", "n": 2}';

describe('Stepper — analytics (docs/metrics/contract.md)', () => {
  it('lands data-analytics-id on the real step button', () => {
    render(
      <Fixture
        steps={[{ title: 'General', trigger: { 'data-analytics-id': 'POLICY_STEP_GENERAL' } }]}
      />,
    );
    const button = trigger(0);
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('data-analytics-id', 'POLICY_STEP_GENERAL');
    expect(screen.getByTestId('ps--item-0')).not.toHaveAttribute('data-analytics-id');
    expect(screen.getByTestId('ps')).not.toHaveAttribute('data-analytics-id');
  });

  it('forwards data-analytics-props byte-for-byte', () => {
    render(
      <Fixture
        steps={[
          {
            title: 'Rules',
            trigger: { 'data-analytics-id': 'POLICY_STEP', 'data-analytics-props': PROPS },
          },
        ]}
      />,
    );
    expect(trigger(0).getAttribute('data-analytics-props')).toBe(PROPS);
  });

  it('forwards arbitrary data-*, aria-* and id to the button', () => {
    rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Fixture
        steps={[
          {
            title: 'Rules',
            trigger: { id: 'rules-step', 'aria-describedby': 'hint', 'data-foo': 'bar' },
          },
        ]}
      />,
    );
    const button = trigger(0);
    expect(button).toHaveAttribute('id', 'rules-step');
    expect(button).toHaveAttribute('data-foo', 'bar');
    expect(button).toHaveAttribute('aria-describedby', 'hint');
  });

  it('forwards arbitrary attributes on the root and the content', () => {
    render(
      <Stepper data-testid='ps' count={1} data-analytics-id='POLICY_STEPPER' data-foo='bar'>
        <StepperContent index={0} data-analytics-id='POLICY_STEP_BODY' id='body'>
          Body
        </StepperContent>
      </Stepper>,
    );
    expect(screen.getByTestId('ps')).toHaveAttribute('data-analytics-id', 'POLICY_STEPPER');
    expect(screen.getByTestId('ps')).toHaveAttribute('data-foo', 'bar');
    expect(screen.getByTestId('ps--content-0')).toHaveAttribute(
      'data-analytics-id',
      'POLICY_STEP_BODY',
    );
    expect(screen.getByTestId('ps--content-0')).toHaveAttribute('id', 'body');
  });

  it.each([
    ['Prev plain, Next asChild', false],
    ['Prev asChild, Next plain', true],
  ] as const)('lands analytics on the Prev / Next button: %s', (_, prevAsChild) => {
    render(
      <Stepper data-testid='ps' count={3} defaultStep={1}>
        {prevAsChild ? (
          <StepperPrevTrigger asChild data-analytics-id='POLICY_BACK' data-analytics-props={PROPS}>
            <Button variant='outline' color='neutral'>
              Back
            </Button>
          </StepperPrevTrigger>
        ) : (
          <StepperPrevTrigger data-analytics-id='POLICY_BACK' data-analytics-props={PROPS}>
            Back
          </StepperPrevTrigger>
        )}
        {prevAsChild ? (
          <StepperNextTrigger data-analytics-id='POLICY_NEXT' data-analytics-props={PROPS}>
            Next
          </StepperNextTrigger>
        ) : (
          <StepperNextTrigger asChild data-analytics-id='POLICY_NEXT' data-analytics-props={PROPS}>
            <Button>Next</Button>
          </StepperNextTrigger>
        )}
      </Stepper>,
    );
    for (const [testId, id] of [
      ['ps--prev-trigger', 'POLICY_BACK'],
      ['ps--next-trigger', 'POLICY_NEXT'],
    ] as const) {
      const button = screen.getByTestId(testId);
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('data-analytics-id', id);
      expect(button.getAttribute('data-analytics-props')).toBe(PROPS);
    }
  });

  it('keeps the attributes through a step change', async () => {
    const Controlled = () => {
      const [step, setStep] = useState(0);
      return (
        <Fixture
          step={step}
          onStepChange={details => setStep(details.step)}
          steps={[
            {
              title: 'General',
              trigger: { 'data-analytics-id': 'STEP_0', 'data-analytics-props': PROPS },
            },
            { title: 'Rules', trigger: { 'data-analytics-id': 'STEP_1' } },
          ]}
        />
      );
    };
    render(<Controlled />);
    await userEvent.click(trigger(1));
    expect(trigger(1)).toHaveAttribute('aria-current', 'step');
    expect(trigger(0)).toHaveAttribute('data-analytics-id', 'STEP_0');
    expect(trigger(0).getAttribute('data-analytics-props')).toBe(PROPS);
    expect(trigger(1)).toHaveAttribute('data-analytics-id', 'STEP_1');
  });

  it('lets a document-level listener see the click (no stopPropagation)', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Fixture
        withNav
        steps={[
          { title: 'General' },
          { title: 'Rules', trigger: { 'data-analytics-id': 'POLICY_STEP_RULES' } },
        ]}
      />,
    );
    await userEvent.click(screen.getByTestId('ps--item-1--title'));
    expect(captured).toHaveBeenCalledWith('POLICY_STEP_RULES');
  });

  it('lets a document-level listener see a Next click', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Stepper data-testid='ps' count={2}>
        <StepperNextTrigger data-analytics-id='POLICY_NEXT'>Next</StepperNextTrigger>
      </Stepper>,
    );
    await userEvent.click(screen.getByTestId('ps--next-trigger'));
    expect(captured).toHaveBeenCalledWith('POLICY_NEXT');
  });
});

// Stepper.e2e.ts:102-181, on the lab half of the lab stories.
describe('Stepper — story interactions (e2e scenarios)', () => {
  const lab = () => within(screen.getByTestId('lab'));
  const step = (index: number) => lab().getByTestId(`stepper--item-${index}--trigger`);

  it('Navigation: a later and an earlier step click move the current step and the readout', async () => {
    render(<Stories.Navigation />);
    await userEvent.click(step(2));
    expect(step(2)).toHaveAttribute('aria-current', 'step');
    expect(step(2)).toHaveAttribute('data-status', 'active');
    expect(lab().getByTestId('stepper-readout')).toHaveTextContent('Current step: Scope');
    await userEvent.click(step(0));
    expect(step(0)).toHaveAttribute('aria-current', 'step');
    expect(step(2)).not.toHaveAttribute('aria-current');
  });

  it('WithFooter: Next advances, step 0 becomes completed and Back appears', async () => {
    render(<Stories.WithFooter />);
    expect(lab().queryByTestId('stepper-back')).toBeNull();
    await userEvent.click(lab().getByTestId('stepper-next'));
    expect(step(1)).toHaveAttribute('aria-current', 'step');
    expect(step(0)).toHaveAttribute('data-status', 'completed');
    expect(lab().getByTestId('stepper-back')).toBeVisible();
    await userEvent.click(lab().getByTestId('stepper-next'));
    await userEvent.click(lab().getByTestId('stepper-back'));
    expect(step(1)).toHaveAttribute('aria-current', 'step');
  });

  it('WithFooter: the last step swaps Next for the submit button, which takes focus', async () => {
    render(<Stories.WithFooter />);
    expect(lab().getByTestId('stepper-next')).toHaveTextContent('Next: Rules');
    expect(lab().queryByTestId('stepper-submit')).toBeNull();
    for (const index of [1, 2, 3]) {
      await userEvent.click(lab().getByTestId('stepper-next'));
      expect(step(index)).toHaveAttribute('aria-current', 'step');
    }
    expect(lab().queryByTestId('stepper-next')).toBeNull();
    expect(lab().getByTestId('stepper-submit')).toHaveAttribute('type', 'submit');
    expect(lab().getByTestId('stepper-submit')).toHaveFocus();
    expect(lab().getByTestId('stepper-back')).toBeVisible();
  });

  it('WithFooter: only the current step body is visible', async () => {
    render(<Stories.WithFooter />);
    expect(lab().getByTestId('stepper--content-0')).toBeVisible();
    expect(lab().getByTestId('stepper--content-1')).not.toBeVisible();
    await userEvent.click(step(1));
    expect(lab().getByTestId('stepper--content-1')).toBeVisible();
    expect(lab().getByTestId('stepper--content-0')).not.toBeVisible();
  });

  it('AnalyticsAndTestIds: analytics land on the steps and footer buttons', () => {
    render(<Stories.AnalyticsAndTestIds />);
    expect(step(0)).toHaveAttribute('data-analytics-id', 'POLICY_STEP_GENERAL');
    expect(lab().getByTestId('step-review')).toHaveAttribute(
      'data-analytics-id',
      'POLICY_STEP_REVIEW',
    );
    expect(lab().getByTestId('stepper--prev-trigger')).toHaveAttribute(
      'data-analytics-id',
      'POLICY_STEP_BACK',
    );
    expect(lab().getByTestId('stepper--next-trigger')).toHaveAttribute(
      'data-analytics-id',
      'POLICY_STEP_NEXT',
    );
  });
});

const TYPED_STEPS: FixtureStep[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', status: 'danger' },
  { title: 'Scope', status: 'danger' },
  { title: 'Review', status: 'upcoming' },
];
const DESCRIBED_STEPS: FixtureStep[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', description: 'Request · Lua · HMAC auth' },
  { title: 'Scope', description: 'Optional' },
  { title: 'Review' },
];
const LOCKED_STEPS: FixtureStep[] = [
  { title: 'General' },
  { title: 'Rules' },
  { title: 'Billing', indicator: <Lock size='sm' /> },
];

// Zag sets no data-disabled on Prev/Next; the kernel does (named in API.md). No DS CSS reads it.
// The kernel slots are stepper-previous / -next; the DS ones pair through aliases.
const NAV_PARITY = {
  aliases: { 'stepper-prev-trigger': 'stepper-previous', 'stepper-next-trigger': 'stepper-next' },
  ignoreAttrs: {
    'stepper-previous': ['data-disabled'],
    'stepper-next': ['data-disabled'],
  },
};

describe('Look parity with components/Stepper', () => {
  it('StepTypes (step 2)', async () => {
    expect(
      await lookParity(
        <Fixture step={2} steps={TYPED_STEPS} />,
        <DsStepperFixture step={2} steps={TYPED_STEPS} />,
      ),
    ).toBe('');
  });

  it('WithDescription (step 1)', async () => {
    expect(
      await lookParity(
        <Fixture defaultStep={1} steps={DESCRIBED_STEPS} />,
        <DsStepperFixture defaultStep={1} steps={DESCRIBED_STEPS} />,
      ),
    ).toBe('');
  });

  it('CustomIndicator', async () => {
    expect(
      await lookParity(<Fixture steps={LOCKED_STEPS} />, <DsStepperFixture steps={LOCKED_STEPS} />),
    ).toBe('');
  });

  it.each([0, 3])('Navigation with Prev/Next asChild on a DS Button, at step %i', async step => {
    const steps = POLICY.map(title => ({ title }));
    const lab = (
      <>
        <Fixture step={step} steps={steps} />
        <Stepper data-testid='nav' count={4} step={step}>
          <StepperPrevTrigger asChild>
            <Button variant='outline' color='neutral'>
              Back
            </Button>
          </StepperPrevTrigger>
          <StepperNextTrigger asChild>
            <Button>Next</Button>
          </StepperNextTrigger>
        </Stepper>
      </>
    );
    const ds = (
      <>
        <DsStepperFixture step={step} steps={steps} />
        <DsIndex.Stepper data-testid='nav' count={4} step={step}>
          <DsStepperPrevTrigger asChild>
            <Button variant='outline' color='neutral'>
              Back
            </Button>
          </DsStepperPrevTrigger>
          <DsStepperNextTrigger asChild>
            <Button>Next</Button>
          </DsStepperNextTrigger>
        </DsIndex.Stepper>
      </>
    );
    expect(await lookParity(lab, ds, NAV_PARITY)).toBe('');
  });
});

describe('Public API parity with components/Stepper', () => {
  it('has a lab story for every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('keeps the DS props, callback shapes and types (R115)', () => {
    type Drops = 'onStepChange';
    type Shared =
      | 'value'
      | 'count'
      | 'percent'
      | 'hasNextStep'
      | 'hasPrevStep'
      | 'isCompleted'
      | 'goToNextStep'
      | 'goToPrevStep'
      | 'resetStep'
      | 'setStep';
    type Pins = [
      Equals<Pick<StepperProps, Exclude<keyof DsStepperProps, Drops>>, Omit<DsStepperProps, Drops>>,
      Equals<Exclude<keyof StepperProps, keyof DsStepperProps>, never>,
      Equals<
        StepperProps['onStepChange'],
        ((details: StepperStepChangeDetails) => void) | undefined
      >,
      Equals<StepperStepChangeDetails, { step: number; reason: StepperReason }>,
      Equals<
        Pick<StepperRootProviderProps, Exclude<keyof DsStepperRootProviderProps, 'value'>>,
        Omit<DsStepperRootProviderProps, 'value'>
      >,
      Equals<StepperRootProviderProps['value'], UseStepperReturn>,
      Equals<
        Pick<UseStepperProps, Exclude<keyof DsUseStepperProps, Drops>>,
        Omit<DsUseStepperProps, Drops>
      >,
      Equals<UseStepperProps['onStepChange'], StepperProps['onStepChange']>,
      // D4: the return keeps the state and actions, without Zag's prop getters.
      Equals<Pick<UseStepperReturn, Shared>, Pick<DsUseStepperReturn, Shared>>,
      Equals<Extract<keyof UseStepperReturn, `get${string}Props`>, never>,
      Equals<StepperListProps, DsStepperListProps>,
      Equals<StepperItemProps, DsStepperItemProps>,
      Equals<StepperTriggerProps, DsStepperTriggerProps>,
      Equals<StepperIndicatorProps, DsStepperIndicatorProps>,
      Equals<StepperTitleProps, DsStepperTitleProps>,
      Equals<StepperDescriptionProps, DsStepperDescriptionProps>,
      Equals<StepperSeparatorProps, DsStepperSeparatorProps>,
      Equals<StepperContentProps, DsStepperContentProps>,
      Equals<StepperPrevTriggerProps, DsStepperPrevTriggerProps>,
      Equals<StepperNextTriggerProps, DsStepperNextTriggerProps>,
      Equals<StepperItemContextValue, DsStepperItemContextValue>,
      Equals<UseStepperContextReturn, DsUseStepperContextReturn>,
      Equals<StepperItemStatus, DsIndex.StepperItemStatus>,
      Equals<StepperVisualStatus, DsIndex.StepperVisualStatus>,
      Equals<StepperStatusLabels, DsIndex.StepperStatusLabels>,
      Equals<StepperProps['ref'], Ref<HTMLDivElement> | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);

    // Every DS prop set is a lab prop set, and a handler typed with the DS details compiles.
    const dsProps: Omit<DsStepperProps, Drops> = { count: 1, children: null };
    const labProps: StepperProps = dsProps;
    const onStepChange = (details: { step: number }) => details.step;
    render(<Stepper {...labProps} data-testid='ps' onStepChange={onStepChange} />);
    expect(screen.getByTestId('ps')).toBeInTheDocument();
  });
});
