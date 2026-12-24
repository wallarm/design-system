import { type FormEvent, useCallback, useRef, useState } from 'react';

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
import { Text } from '../../../components/Text';
import { Lock } from '../../../icons';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

const POLICY_STEPS = ['General', 'Rules', 'Scope', 'Review'] as const;

const basicTitles = (count: number) =>
  Array.from({ length: count }, (_, i) => POLICY_STEPS[i] ?? `Step ${i + 1}`);

// `onStepChange` is the lab's alone: the DS one takes `(details)`, not `(step, details)`.
export const Basic: StoryFn<StepperProps> = ({ count, onStepChange, ...args }) => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper
        data-testid='stepper'
        defaultStep={0}
        {...args}
        onStepChange={onStepChange}
        count={count}
      >
        <StepperList aria-label='Create policy steps'>
          {basicTitles(count).map((title, i) => (
            <StepperItem key={title} index={i}>
              <StepperTrigger>
                <StepperIndicator />
                <StepperTitle>{title}</StepperTitle>
              </StepperTrigger>
              <StepperSeparator />
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>
    </div>
    {/* DS: Basic (from components/Stepper/Stepper.stories.tsx) with {...args} count={count} */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Stepper data-testid='stepper' defaultStep={0} {...args} count={count}>
        <DS.StepperList aria-label='Create policy steps'>
          {basicTitles(count).map((title, i) => (
            <DS.StepperItem key={title} index={i}>
              <DS.StepperTrigger>
                <DS.StepperIndicator />
                <DS.StepperTitle>{title}</DS.StepperTitle>
              </DS.StepperTrigger>
              <DS.StepperSeparator />
            </DS.StepperItem>
          ))}
        </DS.StepperList>
      </DS.Stepper>
    </div>
  </DS.VStack>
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

const DS_TYPED_STEPS: { title: string; status?: DS.StepperItemStatus }[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', status: 'danger' },
  { title: 'Scope', status: 'danger' },
  { title: 'Review', status: 'upcoming' },
];

const SINGLE_STEP_CLASSES = 'p-0';

export const StepTypes: StoryFn<StepperProps> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24}>
        <Stepper data-testid='stepper' count={TYPED_STEPS.length} step={2}>
          <StepperList aria-label='Create policy steps'>
            {TYPED_STEPS.map(({ title, status }, i) => (
              <StepperItem key={title} index={i} status={status}>
                <StepperTrigger>
                  <StepperIndicator />
                  <StepperTitle>{title}</StepperTitle>
                </StepperTrigger>
                <StepperSeparator />
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
        <HStack gap={32} align='center'>
          {STEP_TYPES.map(({ type, status }) => (
            <VStack key={type} gap={4} align='start'>
              {/* A lone step is always current, so the non-active types sit at index 1 of 2. */}
              <Stepper
                data-testid={`stepper-type-${type}`}
                count={type === 'active' ? 1 : 2}
                step={0}
              >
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
          ))}
        </HStack>
      </VStack>
    </div>
    {/* DS: StepTypes (from components/Stepper/Stepper.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={24}>
        <DS.Stepper data-testid='stepper' count={DS_TYPED_STEPS.length} step={2}>
          <DS.StepperList aria-label='Create policy steps'>
            {DS_TYPED_STEPS.map(({ title, status }, i) => (
              <DS.StepperItem key={title} index={i} status={status}>
                <DS.StepperTrigger>
                  <DS.StepperIndicator />
                  <DS.StepperTitle>{title}</DS.StepperTitle>
                </DS.StepperTrigger>
                <DS.StepperSeparator />
              </DS.StepperItem>
            ))}
          </DS.StepperList>
        </DS.Stepper>
        <DS.HStack gap={32} align='center'>
          {STEP_TYPES.map(({ type, status }) => (
            <DS.VStack key={type} gap={4} align='start'>
              {/* A lone step is always current, so the non-active types sit at index 1 of 2. */}
              <DS.Stepper
                data-testid={`stepper-type-${type}`}
                count={type === 'active' ? 1 : 2}
                step={0}
              >
                <DS.StepperList className={SINGLE_STEP_CLASSES} aria-label={`${type} step`}>
                  <DS.StepperItem index={type === 'active' ? 0 : 1} status={status}>
                    <DS.StepperTrigger>
                      <DS.StepperIndicator />
                      <DS.StepperTitle>Step</DS.StepperTitle>
                    </DS.StepperTrigger>
                    <DS.StepperSeparator />
                  </DS.StepperItem>
                </DS.StepperList>
              </DS.Stepper>
              <span className='sb-annotation'>{type}</span>
            </DS.VStack>
          ))}
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

const DESCRIBED_STEPS: { title: string; description?: string; status?: StepperItemStatus }[] = [
  { title: 'General', status: 'completed' },
  { title: 'Rules', description: 'Request · Lua · HMAC auth' },
  { title: 'Scope', description: 'Optional' },
  { title: 'Review' },
];

const DS_DESCRIBED_STEPS: { title: string; description?: string; status?: DS.StepperItemStatus }[] =
  [
    { title: 'General', status: 'completed' },
    { title: 'Rules', description: 'Request · Lua · HMAC auth' },
    { title: 'Scope', description: 'Optional' },
    { title: 'Review' },
  ];

export const WithDescription: StoryFn<StepperProps> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' count={DESCRIBED_STEPS.length} defaultStep={1}>
        <StepperList aria-label='Create policy steps'>
          {DESCRIBED_STEPS.map(({ title, description, status }, i) => (
            <StepperItem key={title} index={i} status={status}>
              <StepperTrigger>
                <StepperIndicator />
                <StepperTitle>{title}</StepperTitle>
                {description && <StepperDescription>{description}</StepperDescription>}
              </StepperTrigger>
              <StepperSeparator />
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>
    </div>
    {/* DS: WithDescription (from components/Stepper/Stepper.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Stepper data-testid='stepper' count={DS_DESCRIBED_STEPS.length} defaultStep={1}>
        <DS.StepperList aria-label='Create policy steps'>
          {DS_DESCRIBED_STEPS.map(({ title, description, status }, i) => (
            <DS.StepperItem key={title} index={i} status={status}>
              <DS.StepperTrigger>
                <DS.StepperIndicator />
                <DS.StepperTitle>{title}</DS.StepperTitle>
                {description && <DS.StepperDescription>{description}</DS.StepperDescription>}
              </DS.StepperTrigger>
              <DS.StepperSeparator />
            </DS.StepperItem>
          ))}
        </DS.StepperList>
      </DS.Stepper>
    </div>
  </DS.VStack>
);

/**
 * `fullWidth` stretches the bar to its container: the lines between steps share the free space and
 * the last step keeps its own width. Lab only: the DS Stepper has no full-width mode.
 */
export const FullWidth: StoryFn<StepperProps> = () => (
  <div data-testid='lab' className='w-800'>
    <Stepper data-testid='stepper' count={DESCRIBED_STEPS.length} defaultStep={1} fullWidth>
      <StepperList aria-label='Create policy steps'>
        {DESCRIBED_STEPS.map(({ title, description, status }, i) => (
          <StepperItem key={title} index={i} status={status}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>{title}</StepperTitle>
              {description && <StepperDescription>{description}</StepperDescription>}
            </StepperTrigger>
            <StepperSeparator />
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  </div>
);

export const Navigation: StoryFn<StepperProps> = () => {
  const [step, setStep] = useState(0);
  // DS: Navigation (from components/Stepper/Stepper.stories.tsx)
  const [dsStep, setDsStep] = useState(0);
  return (
    <DS.VStack gap={32}>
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
              {POLICY_STEPS.map((title, i) => (
                <StepperItem key={title} index={i}>
                  <StepperTrigger>
                    <StepperIndicator />
                    <StepperTitle>{title}</StepperTitle>
                  </StepperTrigger>
                  <StepperSeparator />
                </StepperItem>
              ))}
            </StepperList>
          </Stepper>
          <span className='sb-annotation' data-testid='stepper-readout'>
            Current step: {POLICY_STEPS[step]}
          </span>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.Stepper
            data-testid='stepper'
            count={POLICY_STEPS.length}
            step={dsStep}
            onStepChange={details => setDsStep(details.step)}
          >
            <DS.StepperList aria-label='Create policy steps'>
              {POLICY_STEPS.map((title, i) => (
                <DS.StepperItem key={title} index={i}>
                  <DS.StepperTrigger>
                    <DS.StepperIndicator />
                    <DS.StepperTitle>{title}</DS.StepperTitle>
                  </DS.StepperTrigger>
                  <DS.StepperSeparator />
                </DS.StepperItem>
              ))}
            </DS.StepperList>
          </DS.Stepper>
          <span className='sb-annotation' data-testid='stepper-readout'>
            Current step: {POLICY_STEPS[dsStep]}
          </span>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const InDrawer: StoryFn<StepperProps> = () => {
  const [step, setStep] = useState(0);
  const [statuses, setStatuses] = useState<StepperItemStatus[]>(POLICY_STEPS.map(() => 'upcoming'));
  // The page owns the status: mark the step being left, here as completed (Rules as danger).
  const onStepChange = (next: number) => {
    setStatuses(prev => prev.map((s, i) => (i === step ? (i === 1 ? 'danger' : 'completed') : s)));
    setStep(next);
  };
  // Back hands focus to Next before it unmounts, and the submit button takes it when it replaces Next.
  const nextRef = useRef<HTMLButtonElement>(null);
  const focusSubmit = useRef(false);
  const submitRef = (node: HTMLButtonElement | null) => {
    if (node && focusSubmit.current) {
      focusSubmit.current = false;
      node.focus();
    }
  };
  const onBackClick = () => {
    if (step === 1) nextRef.current?.focus();
  };
  const onNextClick = () => {
    focusSubmit.current = step === POLICY_STEPS.length - 2;
  };
  const [submitted, setSubmitted] = useState(0);
  const last = step === POLICY_STEPS.length - 1;
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(n => n + 1);
  };
  // DS: InDrawer (from components/Stepper/Stepper.stories.tsx)
  const [dsStep, setDsStep] = useState(0);
  const [dsStatuses, setDsStatuses] = useState<DS.StepperItemStatus[]>(
    POLICY_STEPS.map(() => 'upcoming'),
  );
  const dsOnStepChange = (details: { step: number }) => {
    setDsStatuses(prev =>
      prev.map((s, i) => (i === dsStep ? (i === 1 ? 'danger' : 'completed') : s)),
    );
    setDsStep(details.step);
  };
  const dsNextRef = useRef<HTMLButtonElement>(null);
  const dsFocusSubmit = useRef(false);
  const dsSubmitRef = useCallback((node: HTMLButtonElement | null) => {
    if (node && dsFocusSubmit.current) {
      dsFocusSubmit.current = false;
      node.focus();
    }
  }, []);
  const dsOnBackClick = () => {
    if (dsStep === 1) dsNextRef.current?.focus();
  };
  const dsOnNextClick = () => {
    dsFocusSubmit.current = dsStep === POLICY_STEPS.length - 2;
  };
  const [dsSubmitted, setDsSubmitted] = useState(0);
  const dsLast = dsStep === POLICY_STEPS.length - 1;
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setDsSubmitted(n => n + 1);
  };
  return (
    <DS.VStack gap={32}>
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
                onStepChange={onStepChange}
                className='flex min-h-0 flex-1 flex-col'
              >
                <StepperList aria-label='Create policy steps'>
                  {POLICY_STEPS.map((title, i) => (
                    <StepperItem key={title} index={i} status={statuses[i]}>
                      <StepperTrigger>
                        <StepperIndicator />
                        <StepperTitle>{title}</StepperTitle>
                      </StepperTrigger>
                      <StepperSeparator />
                    </StepperItem>
                  ))}
                </StepperList>
                <DrawerBody>
                  {POLICY_STEPS.map((title, i) => (
                    <StepperContent key={title} index={i} className='py-16'>
                      <div className='flex h-200 w-full items-center justify-center rounded-12 bg-bg-surface-5'>
                        <Text size='sm' color='secondary'>
                          {`${title} fields`}
                        </Text>
                      </div>
                    </StepperContent>
                  ))}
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Drawer data-testid='drawer' width={640}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral' data-testid='drawer-open'>
              Create policy
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>Create policy</DS.DrawerTitle>
            </DS.DrawerHeader>
            <form onSubmit={onSubmit} className='flex min-h-0 flex-1 flex-col'>
              <DS.Stepper
                data-testid='stepper'
                count={POLICY_STEPS.length}
                step={dsStep}
                onStepChange={dsOnStepChange}
                className='flex min-h-0 flex-1 flex-col'
              >
                <DS.StepperList aria-label='Create policy steps'>
                  {POLICY_STEPS.map((title, i) => (
                    <DS.StepperItem key={title} index={i} status={dsStatuses[i]}>
                      <DS.StepperTrigger>
                        <DS.StepperIndicator />
                        <DS.StepperTitle>{title}</DS.StepperTitle>
                      </DS.StepperTrigger>
                      <DS.StepperSeparator />
                    </DS.StepperItem>
                  ))}
                </DS.StepperList>
                <DS.DrawerBody>
                  {POLICY_STEPS.map((title, i) => (
                    <DS.StepperContent key={title} index={i} className='py-16'>
                      <div className='flex h-200 w-full items-center justify-center rounded-12 bg-bg-surface-5'>
                        <DS.Text size='sm' color='secondary'>
                          {`${title} fields`}
                        </DS.Text>
                      </div>
                    </DS.StepperContent>
                  ))}
                  <span className='sb-annotation' data-testid='stepper-submitted'>
                    Submitted: {dsSubmitted}
                  </span>
                </DS.DrawerBody>
                <DS.DrawerFooter>
                  {dsStep > 0 && (
                    <DS.DrawerFooterControls placement='left'>
                      <DS.StepperPrevTrigger asChild onClick={dsOnBackClick}>
                        <DS.Button variant='outline' color='neutral' size='large'>
                          Back
                        </DS.Button>
                      </DS.StepperPrevTrigger>
                    </DS.DrawerFooterControls>
                  )}
                  <DS.DrawerFooterControls placement='right'>
                    {dsLast ? (
                      <DS.Button
                        ref={dsSubmitRef}
                        type='submit'
                        variant='primary'
                        color='brand'
                        size='large'
                      >
                        Create policy
                      </DS.Button>
                    ) : (
                      <DS.StepperNextTrigger asChild onClick={dsOnNextClick}>
                        <DS.Button ref={dsNextRef} variant='primary' color='brand' size='large'>
                          Next: {POLICY_STEPS[dsStep + 1]}
                        </DS.Button>
                      </DS.StepperNextTrigger>
                    )}
                  </DS.DrawerFooterControls>
                </DS.DrawerFooter>
              </DS.Stepper>
            </form>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};

export const LongLabel: StoryFn<StepperProps> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: LongLabel (from components/Stepper/Stepper.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Stepper data-testid='stepper' count={3} defaultStep={0}>
        <DS.StepperList aria-label='Create policy steps'>
          <DS.StepperItem index={0}>
            <DS.StepperTrigger>
              <DS.StepperIndicator />
              <DS.StepperTitle>General</DS.StepperTitle>
            </DS.StepperTrigger>
            <DS.StepperSeparator />
          </DS.StepperItem>
          <DS.StepperItem index={1} data-testid='stepper-long'>
            <DS.StepperTrigger>
              <DS.StepperIndicator />
              <DS.StepperTitle>
                Rules applied to every request that matches the selected application and path
              </DS.StepperTitle>
              <DS.StepperDescription>
                Request · Lua · HMAC auth · Response headers · Rate limit · Custom blocking page
              </DS.StepperDescription>
            </DS.StepperTrigger>
            <DS.StepperSeparator />
          </DS.StepperItem>
          <DS.StepperItem index={2}>
            <DS.StepperTrigger>
              <DS.StepperIndicator />
              <DS.StepperTitle>Review</DS.StepperTitle>
            </DS.StepperTrigger>
            <DS.StepperSeparator />
          </DS.StepperItem>
        </DS.StepperList>
      </DS.Stepper>
    </div>
  </DS.VStack>
);

const SIX_STEPS = ['General', 'Conditions', 'Actions', 'Notifications', 'Schedule', 'Review'];

export const SixSteps: StoryFn<StepperProps> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24}>
        <Stepper data-testid='stepper' count={SIX_STEPS.length} defaultStep={2}>
          <StepperList aria-label='Create trigger steps'>
            {SIX_STEPS.map((title, i) => (
              <StepperItem key={title} index={i} status={i < 2 ? 'completed' : 'upcoming'}>
                <StepperTrigger>
                  <StepperIndicator />
                  <StepperTitle>{title}</StepperTitle>
                </StepperTrigger>
                <StepperSeparator />
              </StepperItem>
            ))}
          </StepperList>
        </Stepper>
        <div className='w-640'>
          <Stepper data-testid='stepper-narrow' count={SIX_STEPS.length} defaultStep={2}>
            <StepperList aria-label='Create trigger steps'>
              {SIX_STEPS.map((title, i) => (
                <StepperItem key={title} index={i} status={i < 2 ? 'completed' : 'upcoming'}>
                  <StepperTrigger>
                    <StepperIndicator />
                    <StepperTitle>{title}</StepperTitle>
                  </StepperTrigger>
                  <StepperSeparator />
                </StepperItem>
              ))}
            </StepperList>
          </Stepper>
        </div>
      </VStack>
    </div>
    {/* DS: SixSteps (from components/Stepper/Stepper.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={24}>
        <DS.Stepper data-testid='stepper' count={SIX_STEPS.length} defaultStep={2}>
          <DS.StepperList aria-label='Create trigger steps'>
            {SIX_STEPS.map((title, i) => (
              <DS.StepperItem key={title} index={i} status={i < 2 ? 'completed' : 'upcoming'}>
                <DS.StepperTrigger>
                  <DS.StepperIndicator />
                  <DS.StepperTitle>{title}</DS.StepperTitle>
                </DS.StepperTrigger>
                <DS.StepperSeparator />
              </DS.StepperItem>
            ))}
          </DS.StepperList>
        </DS.Stepper>
        <div className='w-640'>
          <DS.Stepper data-testid='stepper-narrow' count={SIX_STEPS.length} defaultStep={2}>
            <DS.StepperList aria-label='Create trigger steps'>
              {SIX_STEPS.map((title, i) => (
                <DS.StepperItem key={title} index={i} status={i < 2 ? 'completed' : 'upcoming'}>
                  <DS.StepperTrigger>
                    <DS.StepperIndicator />
                    <DS.StepperTitle>{title}</DS.StepperTitle>
                  </DS.StepperTrigger>
                  <DS.StepperSeparator />
                </DS.StepperItem>
              ))}
            </DS.StepperList>
          </DS.Stepper>
        </div>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const WithFooter: StoryFn<StepperProps> = () => {
  const [step, setStep] = useState(0);
  const [statuses, setStatuses] = useState<StepperItemStatus[]>(POLICY_STEPS.map(() => 'upcoming'));
  // The page owns the status: mark the step being left, here as completed (Rules as danger).
  const onStepChange = (next: number) => {
    setStatuses(prev => prev.map((s, i) => (i === step ? (i === 1 ? 'danger' : 'completed') : s)));
    setStep(next);
  };
  // Back hands focus to Next before it unmounts, and the submit button takes it when it replaces Next.
  const nextRef = useRef<HTMLButtonElement>(null);
  const focusSubmit = useRef(false);
  const submitRef = (node: HTMLButtonElement | null) => {
    if (node && focusSubmit.current) {
      focusSubmit.current = false;
      node.focus();
    }
  };
  const onBackClick = () => {
    if (step === 1) nextRef.current?.focus();
  };
  const onNextClick = () => {
    focusSubmit.current = step === POLICY_STEPS.length - 2;
  };
  const last = step === POLICY_STEPS.length - 1;
  // DS: WithFooter (from components/Stepper/Stepper.stories.tsx)
  const [dsStep, setDsStep] = useState(0);
  const [dsStatuses, setDsStatuses] = useState<DS.StepperItemStatus[]>(
    POLICY_STEPS.map(() => 'upcoming'),
  );
  const dsOnStepChange = (details: { step: number }) => {
    setDsStatuses(prev =>
      prev.map((s, i) => (i === dsStep ? (i === 1 ? 'danger' : 'completed') : s)),
    );
    setDsStep(details.step);
  };
  const dsNextRef = useRef<HTMLButtonElement>(null);
  const dsFocusSubmit = useRef(false);
  const dsSubmitRef = useCallback((node: HTMLButtonElement | null) => {
    if (node && dsFocusSubmit.current) {
      dsFocusSubmit.current = false;
      node.focus();
    }
  }, []);
  const dsOnBackClick = () => {
    if (dsStep === 1) dsNextRef.current?.focus();
  };
  const dsOnNextClick = () => {
    dsFocusSubmit.current = dsStep === POLICY_STEPS.length - 2;
  };
  const dsLast = dsStep === POLICY_STEPS.length - 1;
  const onSubmit = (event: FormEvent) => event.preventDefault();
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <form
          onSubmit={onSubmit}
          className='flex w-640 flex-col overflow-hidden rounded-12 border-1 border-border-primary-light'
        >
          <Stepper
            data-testid='stepper'
            count={POLICY_STEPS.length}
            step={step}
            onStepChange={onStepChange}
          >
            <StepperList aria-label='Create policy steps'>
              {POLICY_STEPS.map((title, i) => (
                <StepperItem key={title} index={i} status={statuses[i]}>
                  <StepperTrigger>
                    <StepperIndicator />
                    <StepperTitle>{title}</StepperTitle>
                  </StepperTrigger>
                  <StepperSeparator />
                </StepperItem>
              ))}
            </StepperList>
            {POLICY_STEPS.map((title, i) => (
              <StepperContent key={title} index={i} className='px-24 py-16'>
                <div className='flex h-200 w-full items-center justify-center rounded-12 bg-bg-surface-5'>
                  <Text size='sm' color='secondary'>
                    {`${title} fields`}
                  </Text>
                </div>
              </StepperContent>
            ))}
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <form
          onSubmit={onSubmit}
          className='flex w-640 flex-col overflow-hidden rounded-12 border-1 border-border-primary-light'
        >
          <DS.Stepper
            data-testid='stepper'
            count={POLICY_STEPS.length}
            step={dsStep}
            onStepChange={dsOnStepChange}
          >
            <DS.StepperList aria-label='Create policy steps'>
              {POLICY_STEPS.map((title, i) => (
                <DS.StepperItem key={title} index={i} status={dsStatuses[i]}>
                  <DS.StepperTrigger>
                    <DS.StepperIndicator />
                    <DS.StepperTitle>{title}</DS.StepperTitle>
                  </DS.StepperTrigger>
                  <DS.StepperSeparator />
                </DS.StepperItem>
              ))}
            </DS.StepperList>
            {POLICY_STEPS.map((title, i) => (
              <DS.StepperContent key={title} index={i} className='px-24 py-16'>
                <div className='flex h-200 w-full items-center justify-center rounded-12 bg-bg-surface-5'>
                  <DS.Text size='sm' color='secondary'>
                    {`${title} fields`}
                  </DS.Text>
                </div>
              </DS.StepperContent>
            ))}
            <DS.DrawerFooter>
              {dsStep > 0 && (
                <DS.DrawerFooterControls placement='left'>
                  <DS.StepperPrevTrigger asChild data-testid='stepper-back' onClick={dsOnBackClick}>
                    <DS.Button variant='outline' color='neutral' size='large'>
                      Back
                    </DS.Button>
                  </DS.StepperPrevTrigger>
                </DS.DrawerFooterControls>
              )}
              <DS.DrawerFooterControls placement='right'>
                {dsLast ? (
                  <DS.Button
                    ref={dsSubmitRef}
                    type='submit'
                    variant='primary'
                    color='brand'
                    size='large'
                    data-testid='stepper-submit'
                  >
                    Create policy
                  </DS.Button>
                ) : (
                  <DS.StepperNextTrigger asChild data-testid='stepper-next' onClick={dsOnNextClick}>
                    <DS.Button ref={dsNextRef} variant='primary' color='brand' size='large'>
                      Next: {POLICY_STEPS[dsStep + 1]}
                    </DS.Button>
                  </DS.StepperNextTrigger>
                )}
              </DS.DrawerFooterControls>
            </DS.DrawerFooter>
          </DS.Stepper>
        </form>
      </div>
    </DS.VStack>
  );
};

export const CustomIndicator: StoryFn<StepperProps> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' count={3} defaultStep={0}>
        <StepperList aria-label='Create policy steps'>
          {['General', 'Rules', 'Billing'].map((title, i) => (
            <StepperItem key={title} index={i}>
              <StepperTrigger>
                <StepperIndicator>{i === 2 ? <Lock size='sm' /> : undefined}</StepperIndicator>
                <StepperTitle>{title}</StepperTitle>
              </StepperTrigger>
              <StepperSeparator />
            </StepperItem>
          ))}
        </StepperList>
      </Stepper>
    </div>
    {/* DS: CustomIndicator (from components/Stepper/Stepper.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Stepper data-testid='stepper' count={3} defaultStep={0}>
        <DS.StepperList aria-label='Create policy steps'>
          {['General', 'Rules', 'Billing'].map((title, i) => (
            <DS.StepperItem key={title} index={i}>
              <DS.StepperTrigger>
                <DS.StepperIndicator>
                  {i === 2 ? <Lock size='sm' /> : undefined}
                </DS.StepperIndicator>
                <DS.StepperTitle>{title}</DS.StepperTitle>
              </DS.StepperTrigger>
              <DS.StepperSeparator />
            </DS.StepperItem>
          ))}
        </DS.StepperList>
      </DS.Stepper>
    </div>
  </DS.VStack>
);

const ANALYTICS_STEPS = POLICY_STEPS.map((title, i) => ({
  title,
  analyticsId: `POLICY_STEP_${title.toUpperCase()}`,
  analyticsProps: JSON.stringify({ flow: 'create-policy', step: i }),
  testId: i === 3 ? 'step-review' : `stepper--item-${i}--trigger`,
}));

export const AnalyticsAndTestIds: StoryFn<StepperProps> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Stepper data-testid='stepper' count={POLICY_STEPS.length} defaultStep={1}>
        <StepperList aria-label='Create policy steps'>
          {ANALYTICS_STEPS.map(({ title, analyticsId, analyticsProps, testId }, i) => (
            <StepperItem key={title} index={i}>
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
          ))}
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
    {/* DS: AnalyticsAndTestIds (from components/Stepper/Stepper.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16}>
        <DS.Stepper data-testid='stepper' count={POLICY_STEPS.length} defaultStep={1}>
          <DS.StepperList aria-label='Create policy steps'>
            {ANALYTICS_STEPS.map(({ title, analyticsId, analyticsProps, testId }, i) => (
              <DS.StepperItem key={title} index={i}>
                <DS.StepperTrigger
                  data-analytics-id={analyticsId}
                  data-analytics-props={analyticsProps}
                  {...(testId === 'step-review' && { 'data-testid': testId })}
                >
                  <DS.StepperIndicator />
                  <DS.StepperTitle>{title}</DS.StepperTitle>
                </DS.StepperTrigger>
                <DS.StepperSeparator />
              </DS.StepperItem>
            ))}
          </DS.StepperList>
          <DS.HStack gap={8} className='px-24 py-16'>
            <DS.StepperPrevTrigger asChild data-analytics-id='POLICY_STEP_BACK'>
              <DS.Button variant='outline' color='neutral'>
                Back
              </DS.Button>
            </DS.StepperPrevTrigger>
            <DS.StepperNextTrigger asChild data-analytics-id='POLICY_STEP_NEXT'>
              <DS.Button>Next</DS.Button>
            </DS.StepperNextTrigger>
          </DS.HStack>
        </DS.Stepper>
        <DS.VStack gap={4} align='start'>
          <span className='sb-annotation'>
            {'<div> data-testid="stepper" · <ol> data-testid="stepper--list"'}
          </span>
          {ANALYTICS_STEPS.map(({ title, analyticsId, analyticsProps, testId }) => (
            <span key={title} className='sb-annotation'>
              {`<button> data-testid="${testId}" data-analytics-id="${analyticsId}" data-analytics-props='${analyticsProps}'`}
            </span>
          ))}
          <span className='sb-annotation'>
            {
              '<button> data-testid="stepper--prev-trigger" data-analytics-id="POLICY_STEP_BACK" · <button> data-testid="stepper--next-trigger" data-analytics-id="POLICY_STEP_NEXT"'
            }
          </span>
        </DS.VStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);
