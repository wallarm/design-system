import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import {
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperRoot,
  StepperSeparator,
  StepperTrigger,
} from '@wallarm-org/behaviors/react';
import { Check } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  stepperItemRecipe,
  stepperListRecipe,
  stepperSeparatorLineClasses,
  stepperSeparatorRecipe,
  stepperTitleRecipe,
  stepperTriggerRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Stepper',
  component: StepperRoot,
} satisfies Meta<typeof StepperRoot>;

export default meta;

const STEPS = ['Account', 'Profile', 'Review', 'Done'];

// The DS Stepper look from its recipes. The indicator's badge colors copy the NumericBadge ones
// per step status, since the recipes key status on a prop and the story on `aria-current`. The current
// step's trigger carries `aria-current="step"`, so its indicator and title turn brand through
// `group-aria-[current=step]:`.
const card = 'flex w-640 flex-col overflow-hidden rounded-12 border-1 border-border-primary-light';
const list = cn(stepperListRecipe(), 'pt-16');
const item = stepperItemRecipe();
const trigger = cn('group', stepperTriggerRecipe(), 'text-start');
const badge = cn(
  'col-start-1 row-span-2 row-start-1 inline-flex h-20 min-w-16 shrink-0 items-center justify-center whitespace-nowrap rounded-full',
  "font-mono font-medium text-xs [font-feature-settings:'liga'_0] [&_svg]:icon-sm",
);
// Upcoming: the outline badge. Current: the brand secondary badge.
const indicator = cn(
  badge,
  'border-1 border-border-primary bg-component-outline-button-bg px-3 py-1 text-text-primary',
  'group-aria-[current=step]:border-0 group-aria-[current=step]:bg-states-brand-active group-aria-[current=step]:px-4 group-aria-[current=step]:py-2 group-aria-[current=step]:text-text-brand',
);
// Completed: the neutral secondary badge with a check.
const completedIndicator = cn(
  badge,
  'bg-states-primary-active px-2 py-2 text-icon-primary',
  'group-aria-[current=step]:bg-states-brand-active group-aria-[current=step]:px-4 group-aria-[current=step]:text-text-brand',
);
const title = cn(
  stepperTitleRecipe({ status: 'upcoming' }),
  'group-aria-[current=step]:text-text-brand',
);
const separator = stepperSeparatorRecipe();
const separatorLine = stepperSeparatorLineClasses;
const content = 'px-24 py-16';
const placeholder =
  'flex h-200 w-full items-center justify-center rounded-12 bg-bg-surface-5 text-sm text-text-secondary';
const footer = 'flex items-center gap-8 rounded-b-12 bg-bg-surface-2 px-24 py-16';
const back = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const forward = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
  'ms-auto',
);
const note = 'text-sm text-text-secondary';

const renderItem = (name: string, index: number) => (
  <StepperItem key={name} index={index} asChild className={item}>
    <li>
      <StepperTrigger index={index} className={trigger}>
        <StepperIndicator index={index} className={indicator}>
          {index + 1}
        </StepperIndicator>
        <span className={title}>{name}</span>
      </StepperTrigger>
      <StepperSeparator index={index} className={separator}>
        <span className={separatorLine} />
      </StepperSeparator>
    </li>
  </StepperItem>
);

const renderContent = (name: string, index: number) => (
  <StepperContent key={name} index={index} className={content}>
    <div className={placeholder}>{name} content</div>
  </StepperContent>
);

/** Click Review: it turns brand and its content shows. Next moves one step forward and is disabled on Done; Prev is disabled on Account. Every step is a tab stop, with no arrow keys. */
export const Basic: StoryFn<typeof meta> = () => (
  <StepperRoot data-testid='stepper' count={STEPS.length} className={card}>
    <StepperList asChild className={list}>
      <ol aria-label='Sign-up steps'>{STEPS.map(renderItem)}</ol>
    </StepperList>
    {STEPS.map(renderContent)}
    <div className={footer}>
      <StepperPrevious className={back}>Prev</StepperPrevious>
      <StepperNext className={forward}>Next</StepperNext>
    </div>
  </StepperRoot>
);

/** The page owns the step and marks the steps before it as completed. Click Review: `onStepChange` stores it, Account and Profile show a check, and the text below updates. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [step, setStep] = useState(0);

  const handleStepChange = (next: number) => setStep(next);
  const renderControlledItem = (name: string, index: number) => (
    <StepperItem key={name} index={index} asChild className={item}>
      <li>
        <StepperTrigger index={index} className={trigger}>
          <StepperIndicator index={index} className={index < step ? completedIndicator : indicator}>
            {index < step ? <Check size='sm' /> : index + 1}
          </StepperIndicator>
          <span className={title}>{name}</span>
          {index < step && <span className='sr-only'>, Completed</span>}
        </StepperTrigger>
        <StepperSeparator index={index} className={separator}>
          <span className={separatorLine} />
        </StepperSeparator>
      </li>
    </StepperItem>
  );

  return (
    <div className='flex flex-col gap-12'>
      <StepperRoot
        data-testid='stepper'
        count={STEPS.length}
        step={step}
        onStepChange={handleStepChange}
        className={card}
      >
        <StepperList asChild className={list}>
          <ol aria-label='Sign-up steps'>{STEPS.map(renderControlledItem)}</ol>
        </StepperList>
        {STEPS.map(renderContent)}
        <div className={footer}>
          <StepperPrevious className={back}>Prev</StepperPrevious>
          <StepperNext className={forward}>Next</StepperNext>
        </div>
      </StepperRoot>
      <p data-testid='stepper-value' className={note}>
        Current step: {STEPS[step]}
      </p>
    </div>
  );
};

/** While Unsaved changes is checked, `onStepChange` calls `details.cancel()`: click Profile or Next and Account stays current. Uncheck it, and the step changes. */
export const VetoChange: StoryFn<typeof meta> = () => {
  const [locked, setLocked] = useState(true);

  const handleLockedChange = () => setLocked(current => !current);
  const handleStepChange = (_next: number, details: ChangeDetails) => {
    if (locked) details.cancel();
  };

  return (
    <div className='flex flex-col gap-12'>
      <label className={cn(note, 'flex items-center gap-8')}>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='stepper-locked'
        />
        Unsaved changes (cancel every step change)
      </label>
      <StepperRoot
        data-testid='stepper'
        count={STEPS.length}
        onStepChange={handleStepChange}
        className={card}
      >
        <StepperList asChild className={list}>
          <ol aria-label='Sign-up steps'>{STEPS.map(renderItem)}</ol>
        </StepperList>
        {STEPS.map(renderContent)}
        <div className={footer}>
          <StepperPrevious className={back}>Prev</StepperPrevious>
          <StepperNext className={forward}>Next</StepperNext>
        </div>
      </StepperRoot>
    </div>
  );
};
