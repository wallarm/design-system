// Do / Don't instances for the docs site (Stepper.guide.md). Not stories and not published.
import { Stepper } from './Stepper';
import { StepperIndicator } from './StepperIndicator';
import { StepperItem } from './StepperItem';
import { StepperList } from './StepperList';
import { StepperSeparator } from './StepperSeparator';
import { StepperTitle } from './StepperTitle';
import { StepperTrigger } from './StepperTrigger';

export const NamedSteps = () => (
  <Stepper count={3} defaultStep={1}>
    <StepperList aria-label='Create policy steps'>
      <StepperItem index={0} status='completed'>
        <StepperTrigger>
          <StepperIndicator />
          <StepperTitle>General</StepperTitle>
        </StepperTrigger>
        <StepperSeparator />
      </StepperItem>
      <StepperItem index={1}>
        <StepperTrigger>
          <StepperIndicator />
          <StepperTitle>Rules</StepperTitle>
        </StepperTrigger>
        <StepperSeparator />
      </StepperItem>
      <StepperItem index={2}>
        <StepperTrigger>
          <StepperIndicator />
          <StepperTitle>Review</StepperTitle>
        </StepperTrigger>
        <StepperSeparator />
      </StepperItem>
    </StepperList>
  </Stepper>
);

export const NumberedSteps = () => (
  <Stepper count={3} defaultStep={1}>
    <StepperList aria-label='Create policy steps'>
      <StepperItem index={0} status='completed'>
        <StepperTrigger>
          <StepperIndicator />
          <StepperTitle>Step 1</StepperTitle>
        </StepperTrigger>
        <StepperSeparator />
      </StepperItem>
      <StepperItem index={1}>
        <StepperTrigger>
          <StepperIndicator />
          <StepperTitle>Step 2</StepperTitle>
        </StepperTrigger>
        <StepperSeparator />
      </StepperItem>
      <StepperItem index={2}>
        <StepperTrigger>
          <StepperIndicator />
          <StepperTitle>Step 3</StepperTitle>
        </StepperTrigger>
        <StepperSeparator />
      </StepperItem>
    </StepperList>
  </Stepper>
);
