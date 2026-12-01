import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNextTrigger,
  StepperPrevTrigger,
  StepperRoot,
  StepperSeparator,
  StepperTrigger,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Stepper',
  component: StepperRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Stepper primitive on the behaviors kernel, with Zag `steps` semantics as the DS uses them: native button triggers, each a tab stop, with `aria-current="step"` on the shown step; contents are `role="group"` and `hidden` unless current; Prev/Next are natively disabled at the ends and Next never goes past the last step. There is no keyboard model. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof StepperRoot>;

export default meta;

const STEPS = ['Account', 'Profile', 'Review', 'Done'];

const buttonClass =
  'px-8 py-4 border border-border-primary text-text-secondary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const triggerClass =
  'flex items-center gap-8 px-8 py-4 text-text-secondary aria-[current=step]:text-text-primary aria-[current=step]:font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';

const renderItem = (title: string, index: number) => (
  <StepperItem key={title} index={index} className='flex items-center gap-8'>
    <StepperTrigger index={index} className={triggerClass}>
      <StepperIndicator
        index={index}
        className='size-20 rounded-full border border-border-primary text-center'
      >
        {index + 1}
      </StepperIndicator>
      {title}
    </StepperTrigger>
    <StepperSeparator index={index} className='h-px w-24 bg-border-primary' />
  </StepperItem>
);

const renderContent = (title: string, index: number) => (
  <StepperContent key={title} index={index} className='p-8 text-text-primary'>
    {title} content
  </StepperContent>
);

/** Uncontrolled, 4 steps, with Prev/Next. */
export const Basic: StoryFn<typeof meta> = () => (
  <StepperRoot data-testid='stepper' count={STEPS.length} className='flex flex-col gap-12'>
    <StepperList className='flex items-center gap-8'>{STEPS.map(renderItem)}</StepperList>
    {STEPS.map(renderContent)}
    <div className='flex gap-8'>
      <StepperPrevTrigger className={buttonClass}>Prev</StepperPrevTrigger>
      <StepperNextTrigger className={buttonClass}>Next</StepperNextTrigger>
    </div>
  </StepperRoot>
);
