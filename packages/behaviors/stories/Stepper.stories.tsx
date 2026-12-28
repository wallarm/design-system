import { useState } from 'react';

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
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Stepper',
  component: StepperRoot,
} satisfies Meta<typeof StepperRoot>;

export default meta;

const STEPS = ['Account', 'Profile', 'Review', 'Done'];

/** Click Review: it becomes current and its content shows. Next moves one step forward and is disabled on Done; Previous is disabled on Account. Every step is a tab stop, with no arrow keys. */
export const Basic: StoryFn<typeof meta> = () => (
  <StepperRoot data-testid='stepper' count={STEPS.length}>
    <StepperList asChild>
      <ol aria-label='Sign-up steps'>
        {STEPS.map((name, index) => (
          <StepperItem key={name} index={index} asChild>
            <li>
              <StepperTrigger index={index}>
                <StepperIndicator index={index}>{index + 1}</StepperIndicator>
                {name}
              </StepperTrigger>
              <StepperSeparator index={index} />
            </li>
          </StepperItem>
        ))}
      </ol>
    </StepperList>
    {STEPS.map((name, index) => (
      <StepperContent key={name} index={index}>
        {name} content
      </StepperContent>
    ))}
    <StepperPrevious>Previous</StepperPrevious>
    <StepperNext>Next</StepperNext>
  </StepperRoot>
);

/** The page owns the step and marks the steps before it as completed. Click Review: `onStepChange` stores it, Account and Profile show a check and are named "…, completed", and the text below updates. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [step, setStep] = useState(0);

  const handleStepChange = (next: number) => setStep(next);
  const renderControlledItem = (name: string, index: number) => (
    <StepperItem key={name} index={index} asChild>
      <li>
        <StepperTrigger index={index} aria-label={index < step ? `${name}, completed` : undefined}>
          <StepperIndicator index={index}>{index < step ? <Check /> : index + 1}</StepperIndicator>
          {name}
        </StepperTrigger>
        <StepperSeparator index={index} />
      </li>
    </StepperItem>
  );

  return (
    <>
      <StepperRoot
        data-testid='stepper'
        count={STEPS.length}
        step={step}
        onStepChange={handleStepChange}
      >
        <StepperList asChild>
          <ol aria-label='Sign-up steps'>{STEPS.map(renderControlledItem)}</ol>
        </StepperList>
        {STEPS.map((name, index) => (
          <StepperContent key={name} index={index}>
            {name} content
          </StepperContent>
        ))}
        <StepperPrevious>Previous</StepperPrevious>
        <StepperNext>Next</StepperNext>
      </StepperRoot>
      <p data-testid='stepper-value'>Current step: {STEPS[step]}</p>
    </>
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
    <>
      <label>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='stepper-locked'
        />
        Unsaved changes (cancel every step change)
      </label>
      <StepperRoot data-testid='stepper' count={STEPS.length} onStepChange={handleStepChange}>
        <StepperList asChild>
          <ol aria-label='Sign-up steps'>
            {STEPS.map((name, index) => (
              <StepperItem key={name} index={index} asChild>
                <li>
                  <StepperTrigger index={index}>
                    <StepperIndicator index={index}>{index + 1}</StepperIndicator>
                    {name}
                  </StepperTrigger>
                  <StepperSeparator index={index} />
                </li>
              </StepperItem>
            ))}
          </ol>
        </StepperList>
        {STEPS.map((name, index) => (
          <StepperContent key={name} index={index}>
            {name} content
          </StepperContent>
        ))}
        <StepperPrevious>Previous</StepperPrevious>
        <StepperNext>Next</StepperNext>
      </StepperRoot>
    </>
  );
};

/** It starts on Done (`defaultStep={3}`), where Next is disabled. Press Remove Done: `count` drops to 3, and Review, now the last step, shows as current. Next stays disabled on every step until Terms accepted is checked: a `disabled` you pass stands where the bounds don't. */
export const Bounds: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(STEPS.length);
  const [accepted, setAccepted] = useState(false);

  const handleCountChange = () => setCount(current => (current === 4 ? 3 : 4));
  const handleAcceptedChange = () => setAccepted(current => !current);
  const steps = STEPS.slice(0, count);

  return (
    <>
      <div>
        <button type='button' onClick={handleCountChange} data-testid='stepper-count'>
          {count === 4 ? 'Remove Done' : 'Add Done back'}
        </button>
        <label>
          <input type='checkbox' checked={accepted} onChange={handleAcceptedChange} />
          Terms accepted
        </label>
      </div>
      <StepperRoot data-testid='stepper' count={count} defaultStep={3}>
        <StepperList asChild>
          <ol aria-label='Sign-up steps'>
            {steps.map((name, index) => (
              <StepperItem key={name} index={index} asChild>
                <li>
                  <StepperTrigger index={index}>
                    <StepperIndicator index={index}>{index + 1}</StepperIndicator>
                    {name}
                  </StepperTrigger>
                  <StepperSeparator index={index} />
                </li>
              </StepperItem>
            ))}
          </ol>
        </StepperList>
        {steps.map((name, index) => (
          <StepperContent key={name} index={index}>
            {name} content
          </StepperContent>
        ))}
        <StepperPrevious>Previous</StepperPrevious>
        <StepperNext disabled={!accepted}>Next</StepperNext>
      </StepperRoot>
    </>
  );
};
