import { type FC, type FormEvent, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerFooterControls,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../../../components/Drawer';
import { HStack, VStack } from '../../../components/Stack';
import * as ArkStories from '../../../components/Stepper/Stepper.stories';
import { Text } from '../../../components/Text';
import { Lock } from '../../../icons';
import {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  type StepperItemStatus,
  StepperList,
  StepperNext,
  StepperPrevious,
  type StepperProps,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from './index';

const DESCRIPTION = [
  'The lab Stepper (behaviors `stepper` primitive, Zag `steps` semantics as the DS uses them) above, the DS `Stepper` story (Ark) below, in the same state.',
  'Same markup, classes and ARIA: an `ol` of `li`s, each a native `button` tab stop with `aria-current="step"` on the shown step and a screen-reader-only status suffix; bodies are `role="group"` named by their trigger and `hidden` unless current; Prev/Next are natively disabled at the ends and Next never goes past the last step.',
  'API differences (stepper-api): `onStepChange(step, details)` passes the kernel details (`reason`, `event`, `cancel()`), so `onStepChange={setStep}` works; Prev/Next are `StepperPrevious` / `StepperNext`; no `ids` (the root `id` seeds the part ids), no `useStepper` / `StepperRootProvider` / context hooks. Dropped Zag markup: `data-scope`/`data-part`, `dir`, `data-complete`/`data-current`/`data-incomplete`, the root `--percent` style and Zag ids. Copied quirks: the raw step after a `count` shrink (Q1) and focus dropping to the body when Next/Prev disable under the keyboard (Q3). Not copied: a child `type="submit"` beating `type="button"` (Q2).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Stepper',
  component: Stepper,
  subcomponents: {
    StepperList,
    StepperItem,
    StepperTrigger,
    StepperIndicator,
    StepperTitle,
    StepperDescription,
    StepperSeparator,
    StepperContent,
    StepperPrevious,
    StepperNext,
  },
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    count: { control: { type: 'number', min: 1, max: 6 } },
  },
} satisfies Meta<typeof Stepper>;

export default meta;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<
  Exclude<keyof typeof ArkStories, 'default'>,
  FC<Partial<StepperProps>>
>;

const label = 'text-xs text-text-secondary mb-8';

const POLICY_STEPS = ['General', 'Rules', 'Scope', 'Review'] as const;

const basicTitles = (count: number) =>
  Array.from({ length: count }, (_, i) => POLICY_STEPS[i] ?? `Step ${i + 1}`);

const renderStep = (title: string, index: number) => (
  <StepperItem key={title} index={index}>
    <StepperTrigger>
      <StepperIndicator />
      <StepperTitle>{title}</StepperTitle>
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
);

const bodyPlaceholder = (text: string) => (
  <div className='flex h-200 w-full items-center justify-center rounded-12 bg-bg-surface-5'>
    <Text size='sm' color='secondary'>
      {text}
    </Text>
  </div>
);

export const Basic: StoryFn<StepperProps> = ({ count, ...args }) => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' defaultStep={0} {...args} count={count}>
        <StepperList aria-label='Create policy steps'>
          {basicTitles(count).map(renderStep)}
        </StepperList>
      </Stepper>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic {...args} count={count} />
    </div>
  </VStack>
);
Basic.args = { count: POLICY_STEPS.length };

const TYPED_STEPS: { title: string; status?: StepperItemStatus }[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', status: 'danger' },
  { title: 'Scope', status: 'danger' },
  { title: 'Review', status: 'upcoming' },
];

const STEP_TYPES = [
  { type: 'completed', status: 'completed' },
  { type: 'danger', status: 'danger' },
  { type: 'active', status: undefined },
  { type: 'upcoming', status: 'upcoming' },
] as const;

const renderTypedStep = (
  { title, status }: { title: string; status?: StepperItemStatus },
  index: number,
) => (
  <StepperItem key={title} index={index} status={status}>
    <StepperTrigger>
      <StepperIndicator />
      <StepperTitle>{title}</StepperTitle>
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
);

const renderStepType = ({ type, status }: (typeof STEP_TYPES)[number]) => (
  <VStack key={type} gap={4} align='start'>
    {/* A lone step is always current, so the non-active types sit at index 1 of 2. */}
    <Stepper data-testid={`stepper-type-${type}`} count={type === 'active' ? 1 : 2} step={0}>
      <StepperList className='p-0' aria-label={`${type} step`}>
        <StepperItem index={type === 'active' ? 0 : 1} status={status}>
          <StepperTrigger>
            <StepperIndicator />
            <StepperTitle>Step</StepperTitle>
          </StepperTrigger>
          <StepperSeparator />
        </StepperItem>
      </StepperList>
    </Stepper>
    <span className='sb-annotation'>{type}</span>
  </VStack>
);

export const StepTypes: StoryFn<StepperProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24}>
        <Stepper data-testid='stepper' count={TYPED_STEPS.length} step={2}>
          <StepperList aria-label='Create policy steps'>
            {TYPED_STEPS.map(renderTypedStep)}
          </StepperList>
        </Stepper>
        <HStack gap={32} align='center'>
          {STEP_TYPES.map(renderStepType)}
        </HStack>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.StepTypes />
    </div>
  </VStack>
);

const DESCRIBED_STEPS: { title: string; description?: string; status?: StepperItemStatus }[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', description: 'Request · Lua · HMAC auth' },
  { title: 'Scope', description: 'Optional' },
  { title: 'Review' },
];

const renderDescribedStep = (
  { title, description, status }: (typeof DESCRIBED_STEPS)[number],
  index: number,
) => (
  <StepperItem key={title} index={index} status={status}>
    <StepperTrigger>
      <StepperIndicator />
      <StepperTitle>{title}</StepperTitle>
      {description && <StepperDescription>{description}</StepperDescription>}
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
);

export const WithDescription: StoryFn<StepperProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' count={DESCRIBED_STEPS.length} defaultStep={1}>
        <StepperList aria-label='Create policy steps'>
          {DESCRIBED_STEPS.map(renderDescribedStep)}
        </StepperList>
      </Stepper>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithDescription />
    </div>
  </VStack>
);

/**
 * `fullWidth` stretches the bar to its container: the lines between steps share the free space and
 * the last step keeps its own width. Lab only: the DS Stepper has no full-width mode.
 */
export const FullWidth: StoryFn<StepperProps> = () => (
  <div data-testid='lab' className='w-800'>
    <Stepper data-testid='stepper' count={DESCRIBED_STEPS.length} defaultStep={1} fullWidth>
      <StepperList aria-label='Create policy steps'>
        {DESCRIBED_STEPS.map(renderDescribedStep)}
      </StepperList>
    </Stepper>
  </div>
);

export const Navigation: StoryFn<StepperProps> = () => {
  const [step, setStep] = useState(0);
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16}>
          <Stepper
            data-testid='stepper'
            count={POLICY_STEPS.length}
            step={step}
            onStepChange={setStep}
          >
            <StepperList aria-label='Create policy steps'>
              {POLICY_STEPS.map(renderStep)}
            </StepperList>
          </Stepper>
          <span className='sb-annotation' data-testid='stepper-readout'>
            Current step: {POLICY_STEPS[step]}
          </span>
        </VStack>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Navigation />
      </div>
    </VStack>
  );
};

/** The DS story's flow: the page marks the step being left completed (Rules as danger). */
const usePolicyFlow = () => {
  const [step, setStep] = useState(0);
  const [statuses, setStatuses] = useState<StepperItemStatus[]>(POLICY_STEPS.map(() => 'upcoming'));
  const goTo = (next: number) => {
    setStatuses(prev => prev.map((s, i) => (i === step ? (i === 1 ? 'danger' : 'completed') : s)));
    setStep(next);
  };
  return { step, statuses, goTo };
};

/** The DS story's footer focus recipe: Back hands focus to Next, submit takes it from Next. */
const useFooterFocus = (step: number) => {
  const nextRef = useRef<HTMLButtonElement>(null);
  const focusSubmit = useRef(false);
  const submitRef = (node: HTMLButtonElement | null) => {
    if (node && focusSubmit.current) {
      focusSubmit.current = false;
      node.focus();
    }
  };
  return {
    nextRef,
    submitRef,
    onBackClick: () => {
      if (step === 1) nextRef.current?.focus();
    },
    onNextClick: () => {
      focusSubmit.current = step === POLICY_STEPS.length - 2;
    },
  };
};

export const InDrawer: StoryFn<StepperProps> = () => {
  const { step, statuses, goTo } = usePolicyFlow();
  const { nextRef, submitRef, onBackClick, onNextClick } = useFooterFocus(step);
  const [submitted, setSubmitted] = useState(0);
  const last = step === POLICY_STEPS.length - 1;
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(n => n + 1);
  };
  const renderFlowStep = (title: string, index: number) => (
    <StepperItem key={title} index={index} status={statuses[index]}>
      <StepperTrigger>
        <StepperIndicator />
        <StepperTitle>{title}</StepperTitle>
      </StepperTrigger>
      <StepperSeparator />
    </StepperItem>
  );
  const renderBody = (title: string, index: number) => (
    <StepperContent key={title} index={index} className='py-16'>
      {bodyPlaceholder(`${title} fields`)}
    </StepperContent>
  );
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Drawer data-testid='lab-drawer' width={640}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral' data-testid='lab-drawer-open'>
              Create policy
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Create policy</DrawerTitle>
            </DrawerHeader>
            <form onSubmit={handleSubmit} className='flex min-h-0 flex-1 flex-col'>
              <Stepper
                data-testid='lab-stepper'
                count={POLICY_STEPS.length}
                step={step}
                onStepChange={goTo}
                className='flex min-h-0 flex-1 flex-col'
              >
                <StepperList aria-label='Create policy steps'>
                  {POLICY_STEPS.map(renderFlowStep)}
                </StepperList>
                <DrawerBody>
                  {POLICY_STEPS.map(renderBody)}
                  <span className='sb-annotation' data-testid='lab-stepper-submitted'>
                    Submitted: {submitted}
                  </span>
                </DrawerBody>
                <DrawerFooter>
                  {step > 0 && (
                    <DrawerFooterControls placement='left'>
                      <StepperPrevious asChild onClick={onBackClick}>
                        <Button variant='outline' color='neutral' size='large'>
                          Back
                        </Button>
                      </StepperPrevious>
                    </DrawerFooterControls>
                  )}
                  <DrawerFooterControls placement='right'>
                    {last ? (
                      <Button
                        ref={submitRef}
                        type='submit'
                        variant='primary'
                        color='brand'
                        size='large'
                      >
                        Create policy
                      </Button>
                    ) : (
                      <StepperNext asChild onClick={onNextClick}>
                        <Button ref={nextRef} variant='primary' color='brand' size='large'>
                          Next: {POLICY_STEPS[step + 1]}
                        </Button>
                      </StepperNext>
                    )}
                  </DrawerFooterControls>
                </DrawerFooter>
              </Stepper>
            </form>
          </DrawerContent>
        </Drawer>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.InDrawer />
      </div>
    </VStack>
  );
};

export const LongLabel: StoryFn<StepperProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' count={3} defaultStep={0}>
        <StepperList aria-label='Create policy steps'>
          <StepperItem index={0}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>General</StepperTitle>
            </StepperTrigger>
            <StepperSeparator />
          </StepperItem>
          <StepperItem index={1} data-testid='stepper-long'>
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>
                Rules applied to every request that matches the selected application and path
              </StepperTitle>
              <StepperDescription>
                Request · Lua · HMAC auth · Response headers · Rate limit · Custom blocking page
              </StepperDescription>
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
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.LongLabel />
    </div>
  </VStack>
);

const SIX_STEPS = ['General', 'Conditions', 'Actions', 'Notifications', 'Schedule', 'Review'];

const renderSixStep = (title: string, index: number) => (
  <StepperItem key={title} index={index} status={index < 2 ? 'completed' : 'upcoming'}>
    <StepperTrigger>
      <StepperIndicator />
      <StepperTitle>{title}</StepperTitle>
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
);

const sixSteps = (testId: string) => (
  <Stepper data-testid={testId} count={SIX_STEPS.length} defaultStep={2}>
    <StepperList aria-label='Create trigger steps'>{SIX_STEPS.map(renderSixStep)}</StepperList>
  </Stepper>
);

export const SixSteps: StoryFn<StepperProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24}>
        {sixSteps('stepper')}
        <div className='w-640'>{sixSteps('stepper-narrow')}</div>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.SixSteps />
    </div>
  </VStack>
);

const preventSubmit = (event: FormEvent) => event.preventDefault();

export const WithFooter: StoryFn<StepperProps> = () => {
  const { step, statuses, goTo } = usePolicyFlow();
  const { nextRef, submitRef, onBackClick, onNextClick } = useFooterFocus(step);
  const last = step === POLICY_STEPS.length - 1;
  const renderFlowStep = (title: string, index: number) => (
    <StepperItem key={title} index={index} status={statuses[index]}>
      <StepperTrigger>
        <StepperIndicator />
        <StepperTitle>{title}</StepperTitle>
      </StepperTrigger>
      <StepperSeparator />
    </StepperItem>
  );
  const renderBody = (title: string, index: number) => (
    <StepperContent key={title} index={index} className='px-24 py-16'>
      {bodyPlaceholder(`${title} fields`)}
    </StepperContent>
  );
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <form
          onSubmit={preventSubmit}
          className='flex w-640 flex-col overflow-hidden rounded-12 border-1 border-border-primary-light'
        >
          <Stepper
            data-testid='stepper'
            count={POLICY_STEPS.length}
            step={step}
            onStepChange={goTo}
          >
            <StepperList aria-label='Create policy steps'>
              {POLICY_STEPS.map(renderFlowStep)}
            </StepperList>
            {POLICY_STEPS.map(renderBody)}
            <DrawerFooter>
              {step > 0 && (
                <DrawerFooterControls placement='left'>
                  <StepperPrevious asChild data-testid='stepper-back' onClick={onBackClick}>
                    <Button variant='outline' color='neutral' size='large'>
                      Back
                    </Button>
                  </StepperPrevious>
                </DrawerFooterControls>
              )}
              <DrawerFooterControls placement='right'>
                {last ? (
                  <Button
                    ref={submitRef}
                    type='submit'
                    variant='primary'
                    color='brand'
                    size='large'
                    data-testid='stepper-submit'
                  >
                    Create policy
                  </Button>
                ) : (
                  <StepperNext asChild data-testid='stepper-next' onClick={onNextClick}>
                    <Button ref={nextRef} variant='primary' color='brand' size='large'>
                      Next: {POLICY_STEPS[step + 1]}
                    </Button>
                  </StepperNext>
                )}
              </DrawerFooterControls>
            </DrawerFooter>
          </Stepper>
        </form>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithFooter />
      </div>
    </VStack>
  );
};

const renderLockedStep = (title: string, index: number) => (
  <StepperItem key={title} index={index}>
    <StepperTrigger>
      <StepperIndicator>{index === 2 ? <Lock size='sm' /> : undefined}</StepperIndicator>
      <StepperTitle>{title}</StepperTitle>
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
);

export const CustomIndicator: StoryFn<StepperProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' count={3} defaultStep={0}>
        <StepperList aria-label='Create policy steps'>
          {['General', 'Rules', 'Billing'].map(renderLockedStep)}
        </StepperList>
      </Stepper>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.CustomIndicator />
    </div>
  </VStack>
);

const ANALYTICS_STEPS = POLICY_STEPS.map((title, i) => ({
  title,
  analyticsId: `POLICY_STEP_${title.toUpperCase()}`,
  analyticsProps: JSON.stringify({ flow: 'create-policy', step: i }),
  testId: i === 3 ? 'step-review' : `stepper--item-${i}--trigger`,
}));

const renderAnalyticsStep = (
  { title, analyticsId, analyticsProps, testId }: (typeof ANALYTICS_STEPS)[number],
  index: number,
) => (
  <StepperItem key={title} index={index}>
    <StepperTrigger
      data-analytics-id={analyticsId}
      data-analytics-props={analyticsProps}
      {...(testId === 'step-review' && { 'data-testid': testId })}
    >
      <StepperIndicator />
      <StepperTitle>{title}</StepperTitle>
    </StepperTrigger>
    <StepperSeparator />
  </StepperItem>
);

export const AnalyticsAndTestIds: StoryFn<StepperProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' count={POLICY_STEPS.length} defaultStep={1}>
        <StepperList aria-label='Create policy steps'>
          {ANALYTICS_STEPS.map(renderAnalyticsStep)}
        </StepperList>
        <HStack gap={8} className='px-24 py-16'>
          <StepperPrevious asChild data-analytics-id='POLICY_STEP_BACK'>
            <Button variant='outline' color='neutral'>
              Back
            </Button>
          </StepperPrevious>
          <StepperNext asChild data-analytics-id='POLICY_STEP_NEXT'>
            <Button>Next</Button>
          </StepperNext>
        </HStack>
      </Stepper>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.AnalyticsAndTestIds />
    </div>
  </VStack>
);
