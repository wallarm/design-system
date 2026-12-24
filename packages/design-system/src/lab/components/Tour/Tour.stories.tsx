import { useRef, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { Kbd, KbdGroup } from '../../../components/Kbd';
import { HStack, VStack } from '../../../components/Stack';
import { Info } from '../../../icons';
import * as DS from '../../../index';
import { Checkbox, CheckboxIndicator, CheckboxLabel } from '../Checkbox';
import { Field, FieldLabel, FieldSet } from '../Field';
import { Input } from '../Input';
import {
  beaconStepEffect,
  Tour,
  type TourOpenChangeDetails,
  type TourStep,
  waitForStepEvent,
} from './index';

const DESCRIPTION = [
  'The lab Tour (behaviors `tour` primitive) above, the DS `Tour` story below; the Ark one renders only after “Show the Ark story” is pressed, so the two tours never run on one page.',
  'Look and behavior are meant to be the same: the dialog and tooltip steps, the spotlight and the backdrop hole, progress, the default buttons, ArrowRight / ArrowLeft, Escape, Tab kept in the step and its target, and the beacon and wait-for helpers.',
  'What differs: no `useTour` hook — `<Tour steps open onOpenChange>` with `details.status`, and a `step` / `onStepChange` pair; Skip reports `skipped`, `next()` on the last step completes, one status per close, focus returns to where it was, the buttons are named by their labels, `positioning` / `media` / `spotlight` step keys, and `--layer-index` z.',
  'TallPage, MissingTarget and OutsidePress are lab-only.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Tour',
  component: Tour,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Tour>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
const SHOW_ARK = 'Show the Ark story';

export const Basic: Story = () => {
  const firstRef = useRef<HTMLButtonElement>(null);
  const secondRef = useRef<HTMLButtonElement>(null);
  const thirdRef = useRef<HTMLButtonElement>(null);
  const fourthRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [ark, setArk] = useState(false);

  const steps: TourStep[] = [
    {
      id: 'intro',
      type: 'dialog',
      title: 'Welcome on a board!',
      description: 'Here is the start dialog window',
    },
    {
      id: 'firstStep',
      type: 'tooltip',
      target: () => firstRef.current,
      title: 'Common use case',
      description: 'Tour step with title, descriptions and progress info.',
    },
    {
      id: 'secondStep',
      type: 'tooltip',
      target: () => secondRef.current,
      title: 'Add an image, GIF, or video',
      description:
        'Tour step with an optional media slot displayed above the text content. Media is defined per step via the media field and automatically shows or hides based on the current step.',
      positioning: { placement: 'top' },
      media: { src: './tour-cat.jpg', alt: 'Image alt' },
    },
    {
      id: 'thirdStep',
      type: 'tooltip',
      target: () => thirdRef.current,
      title: 'A variant where the target element is highlighted without overlay',
      description:
        "The rest of the interface remains fully visible and interactive. Best suited for subtle, non-blocking hints that guide without interrupting the user's workflow.",
      backdrop: false,
    },
    {
      id: 'fourthStep',
      type: 'tooltip',
      target: () => fourthRef.current,
      title: 'An alternative spotlight shape',
      description:
        'Ideal for highlighting compact or icon-sized elements where a rectangular highlight would feel oversized.',
      backdrop: false,
      spotlight: 'circle',
    },
    {
      id: 'finish',
      type: 'dialog',
      title: 'Done!',
      description:
        "You've completed the tour and can enjoy that doggo on the final dialog box of the tour!",
      actions: [
        { label: 'Back', action: 'previous' },
        { label: 'Finish', action: 'dismiss' },
      ],
      media: { src: './tour-dog.gif', alt: 'Completion' },
    },
  ];

  function start() {
    setOpen(true);
  }
  function showArk() {
    setArk(true);
  }
  // DS: Basic (from components/Tour/Tour.stories.tsx)
  const dsFirstRef = useRef<HTMLButtonElement>(null);
  const dsSecondRef = useRef<HTMLButtonElement>(null);
  const dsThirdRef = useRef<HTMLButtonElement>(null);
  const dsFourthRef = useRef<HTMLSpanElement>(null);
  const dsSteps: DS.TourStepDetails[] = [
    {
      id: 'intro',
      type: 'dialog',
      title: 'Welcome on a board!',
      description: 'Here is the start dialog window',
    },
    {
      id: 'firstStep',
      type: 'tooltip',
      target: () => dsFirstRef.current,
      title: 'Common use case',
      description: 'Tour step with title, descriptions and progress info.',
    },
    {
      id: 'secondStep',
      type: 'tooltip',
      target: () => dsSecondRef.current,
      title: 'Add an image, GIF, or video',
      description:
        'Tour step with an optional media slot displayed above the text content. Media is defined per step via the meta.mediaSrc field and automatically shows or hides based on the current step.',
      placement: 'top',
      meta: {
        mediaSrc: './tour-cat.jpg',
        mediaAlt: 'Image alt',
      },
    },
    {
      id: 'thirdStep',
      type: 'tooltip',
      target: () => dsThirdRef.current,
      title: 'A variant where the target element is highlighted without overlay',
      description:
        "The rest of the interface remains fully visible and interactive. Best suited for subtle, non-blocking hints that guide without interrupting the user's workflow.",
      backdrop: false,
    },
    {
      id: 'fourthStep',
      type: 'tooltip',
      target: () => dsFourthRef.current,
      title: 'An alternative spotlight shape',
      description:
        'Ideal for highlighting compact or icon-sized elements where a rectangular highlight would feel oversized.',
      backdrop: false,
      meta: { shape: 'circle' },
    },
    {
      id: 'finish',
      type: 'dialog',
      title: 'Done!',
      description:
        "You've completed the tour and can enjoy that doggo on the final dialog box of the tour!",
      actions: [
        { label: 'Back', action: 'prev' },
        { label: 'Finish', action: 'dismiss' },
      ],
      meta: {
        mediaSrc: './tour-dog.gif',
        mediaAlt: 'Completion',
      },
    },
  ];
  const tour = DS.useTour({ closeOnInteractOutside: false, steps: dsSteps });
  const handleDsClick = () => tour.start();

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-600 p-32'>
        <p className={label}>Lab</p>
        <VStack gap={24} align='stretch'>
          <VStack gap={4} align='stretch'>
            <span className='sb-annotation'>keyboard</span>
            <HStack gap={8}>
              <KbdGroup>
                <Kbd>&larr;</Kbd>
                <Kbd>&rarr;</Kbd>
              </KbdGroup>
              <span className='sb-annotation'>move</span>
            </HStack>
            <HStack gap={8}>
              <Kbd>Esc</Kbd>
              <span className='sb-annotation'>dismiss</span>
            </HStack>
            <HStack gap={8}>
              <Kbd>Tab</Kbd>
              <span className='sb-annotation'>focus</span>
            </HStack>
          </VStack>
          <HStack gap={8}>
            <Button ref={firstRef} variant='outline' color='neutral' size='large'>
              First step
            </Button>
            <Button ref={secondRef} variant='outline' color='neutral' size='large'>
              Second step
            </Button>
            <Button ref={thirdRef} variant='outline' color='neutral' size='large'>
              Third step
            </Button>
            <Badge variant='dotted' color='green' size='medium'>
              Last step
            </Badge>
            <span ref={fourthRef} className='inline-flex'>
              <Info />
            </span>
          </HStack>
          <Button
            data-testid='lab-tour-start'
            variant='secondary'
            color='neutral'
            size='large'
            onClick={start}
          >
            Start tour
          </Button>
        </VStack>
        <Tour
          data-testid='tour'
          steps={steps}
          open={open}
          onOpenChange={setOpen}
          closeOnInteractOutside={false}
        />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        {ark ? (
          <div className='w-600 p-32'>
            <DS.VStack gap={24} align='stretch'>
              <DS.VStack gap={4} align='stretch'>
                <span className='sb-annotation'>keyboard</span>
                <DS.HStack gap={8}>
                  <DS.KbdGroup>
                    <DS.Kbd>&larr;</DS.Kbd>
                    <DS.Kbd>&rarr;</DS.Kbd>
                  </DS.KbdGroup>
                  <span className='sb-annotation'>move</span>
                </DS.HStack>
                <DS.HStack gap={8}>
                  <DS.Kbd>Esc</DS.Kbd>
                  <span className='sb-annotation'>dismiss</span>
                </DS.HStack>
                <DS.HStack gap={8}>
                  <DS.Kbd>Tab</DS.Kbd>
                  <span className='sb-annotation'>focus</span>
                </DS.HStack>
              </DS.VStack>
              <DS.HStack gap={8}>
                <DS.Button ref={dsFirstRef} variant='outline' color='neutral' size='large'>
                  First step
                </DS.Button>
                <DS.Button ref={dsSecondRef} variant='outline' color='neutral' size='large'>
                  Second step
                </DS.Button>
                <DS.Button ref={dsThirdRef} variant='outline' color='neutral' size='large'>
                  Third step
                </DS.Button>
                <DS.Badge variant='dotted' color='green' size='medium'>
                  Last step
                </DS.Badge>
                <span ref={dsFourthRef} className='inline-flex'>
                  <Info />
                </span>
              </DS.HStack>
              <DS.Button
                data-testid='tour-start'
                variant='secondary'
                color='neutral'
                size='large'
                onClick={handleDsClick}
              >
                Start tour
              </DS.Button>
            </DS.VStack>
            <DS.Tour tour={tour} />
          </div>
        ) : (
          <DS.Button data-testid='show-ark' variant='ghost' color='neutral' onClick={showArk}>
            {SHOW_ARK}
          </DS.Button>
        )}
      </div>
    </DS.VStack>
  );
};

const PLACEMENTS = [
  'top-start',
  'top',
  'top-end',
  'left-start',
  'left',
  'left-end',
  'right-start',
  'right',
  'right-end',
  'bottom-start',
  'bottom',
  'bottom-end',
] as const;

const placementSteps: TourStep[] = PLACEMENTS.map(placement => ({
  id: placement,
  type: 'tooltip',
  target: () => document.getElementById(`lab-placement-${placement}`),
  title: placement,
  description: `Tooltip placed at "${placement}". Auto-flips when it would overflow the viewport.`,
  positioning: { placement },
}));

export const Placement: Story = () => {
  const [open, setOpen] = useState(false);
  const [ark, setArk] = useState(false);
  function start() {
    setOpen(true);
  }
  function showArk() {
    setArk(true);
  }
  // DS: Placement (from components/Tour/Tour.stories.tsx)
  const topStartRef = useRef<HTMLButtonElement>(null);
  const topRef = useRef<HTMLButtonElement>(null);
  const topEndRef = useRef<HTMLButtonElement>(null);
  const leftStartRef = useRef<HTMLButtonElement>(null);
  const leftRef = useRef<HTMLButtonElement>(null);
  const leftEndRef = useRef<HTMLButtonElement>(null);
  const rightStartRef = useRef<HTMLButtonElement>(null);
  const rightRef = useRef<HTMLButtonElement>(null);
  const rightEndRef = useRef<HTMLButtonElement>(null);
  const bottomStartRef = useRef<HTMLButtonElement>(null);
  const bottomRef = useRef<HTMLButtonElement>(null);
  const bottomEndRef = useRef<HTMLButtonElement>(null);
  const refs: Record<(typeof PLACEMENTS)[number], typeof topRef> = {
    'top-start': topStartRef,
    top: topRef,
    'top-end': topEndRef,
    'left-start': leftStartRef,
    left: leftRef,
    'left-end': leftEndRef,
    'right-start': rightStartRef,
    right: rightRef,
    'right-end': rightEndRef,
    'bottom-start': bottomStartRef,
    bottom: bottomRef,
    'bottom-end': bottomEndRef,
  };
  const steps: DS.TourStepDetails[] = PLACEMENTS.map(p => ({
    id: p,
    type: 'tooltip' as const,
    target: () => refs[p].current,
    title: p,
    description: `Tooltip placed at "${p}". Auto-flips when it would overflow the viewport.`,
    placement: p,
  }));
  const tour = DS.useTour({ closeOnInteractOutside: false, steps });
  const handleDsClick = () => tour.start();
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-600 p-32'>
        <p className={label}>Lab</p>
        <VStack gap={24} align='stretch'>
          <div className='mx-auto grid max-w-[50vw] grid-cols-3 gap-8'>
            {PLACEMENTS.map(placement => (
              <Button
                key={placement}
                id={`lab-placement-${placement}`}
                variant='outline'
                color='neutral'
                size='medium'
              >
                {placement}
              </Button>
            ))}
          </div>
          <Button
            data-testid='lab-tour-start'
            variant='secondary'
            color='neutral'
            size='large'
            onClick={start}
          >
            Explore placement options
          </Button>
        </VStack>
        <Tour
          data-testid='tour'
          steps={placementSteps}
          open={open}
          onOpenChange={setOpen}
          closeOnInteractOutside={false}
        />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        {ark ? (
          <div className='w-600 p-32'>
            <DS.VStack gap={24} align='stretch'>
              <div className='mx-auto grid max-w-[50vw] grid-cols-3 gap-8'>
                {PLACEMENTS.map(p => (
                  <DS.Button key={p} ref={refs[p]} variant='outline' color='neutral' size='medium'>
                    {p}
                  </DS.Button>
                ))}
              </div>
              <DS.Button
                data-testid='tour-start'
                variant='secondary'
                color='neutral'
                size='large'
                onClick={handleDsClick}
              >
                Explore placement options
              </DS.Button>
            </DS.VStack>
            <DS.Tour tour={tour} />
          </div>
        ) : (
          <DS.Button data-testid='show-ark' variant='ghost' color='neutral' onClick={showArk}>
            {SHOW_ARK}
          </DS.Button>
        )}
      </div>
    </DS.VStack>
  );
};

/**
 * Starts on mount (`defaultOpen`): the beacon is the tour's closed state, so this is the one
 * overlay story that is not closed at first (named in API.md).
 */
export const BeaconTriggered: Story = () => {
  const targetRef = useRef<HTMLButtonElement>(null);
  const [ark, setArk] = useState(false);
  const steps: TourStep[] = [
    {
      id: 'beacon',
      type: 'tooltip',
      target: () => targetRef.current,
      title: 'Quick tip',
      description:
        'When there is only one step, the footer shows a single "Got it" dismiss button instead of navigation controls. No progress indicator is displayed.',
      backdrop: false,
      effect: beaconStepEffect(),
    },
  ];
  function showArk() {
    setArk(true);
  }
  // DS: BeaconTriggered (from components/Tour/Tour.stories.tsx)
  const dsTargetRef = useRef<HTMLButtonElement>(null);
  const dsSteps: DS.TourStepDetails[] = [
    {
      id: 'beacon',
      type: 'tooltip',
      target: () => dsTargetRef.current,
      title: 'Quick tip',
      description:
        'When there is only one step, the footer shows a single "Got it" dismiss button instead of navigation controls. No progress indicator is displayed.',
      backdrop: false,
      effect: DS.beaconStepEffect(),
    },
  ];
  const tour = DS.useTour({ closeOnInteractOutside: false, steps: dsSteps, autoStart: true });
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-600 p-32'>
        <p className={label}>Lab</p>
        <HStack gap={8}>
          <Button ref={targetRef} variant='outline' color='neutral' size='large'>
            Quick tip
          </Button>
        </HStack>
        <Tour data-testid='tour' steps={steps} defaultOpen closeOnInteractOutside={false} />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        {ark ? (
          <div className='w-600 p-32'>
            <DS.VStack gap={24} align='stretch'>
              <DS.HStack gap={8}>
                <DS.Button ref={dsTargetRef} variant='outline' color='neutral' size='large'>
                  Quick tip
                </DS.Button>
              </DS.HStack>
            </DS.VStack>
            <DS.Tour tour={tour} />
          </div>
        ) : (
          <DS.Button data-testid='show-ark' variant='ghost' color='neutral' onClick={showArk}>
            {SHOW_ARK}
          </DS.Button>
        )}
      </div>
    </DS.VStack>
  );
};

export const WaitForInteraction: Story = () => {
  const firstRef = useRef<HTMLButtonElement>(null);
  const secondRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [ark, setArk] = useState(false);
  const steps: TourStep[] = [
    {
      id: 'intro',
      type: 'dialog',
      title: 'New feature available!',
      description:
        'This tour will guide you through actions. You must complete each step to proceed.',
      actions: [{ label: 'Start', action: 'next' }],
    },
    {
      id: 'firstButton',
      type: 'tooltip',
      title: 'Click the Add button',
      description: 'Click the "Add Item" button to continue.',
      target: () => firstRef.current,
      effect: args => waitForStepEvent('click', args),
    },
    {
      id: 'secondButton',
      type: 'tooltip',
      title: 'Click the Change button',
      description: 'Click the "Change Item" button to continue.',
      target: () => secondRef.current,
      effect: args => waitForStepEvent('click', args),
    },
    {
      id: 'done',
      type: 'dialog',
      title: 'Great!',
      description: 'Let`s move on',
    },
  ];
  function start() {
    setOpen(true);
  }
  function showArk() {
    setArk(true);
  }
  // DS: WaitForInteraction (from components/Tour/Tour.stories.tsx)
  const dsFirstRef = useRef<HTMLButtonElement>(null);
  const dsSecondRef = useRef<HTMLButtonElement>(null);
  const dsSteps: DS.TourStepDetails[] = [
    {
      id: 'intro',
      type: 'dialog',
      title: 'New feature available!',
      description:
        'This tour will guide you through actions. You must complete each step to proceed.',
      actions: [{ label: 'Start', action: 'next' }],
    },
    {
      id: 'firstButton',
      type: 'tooltip',
      title: 'Click the Add button',
      description: 'Click the "Add Item" button to continue.',
      target: () => dsFirstRef.current,
      effect: args => DS.waitForStepEvent('click', args),
    },
    {
      id: 'secondButton',
      type: 'tooltip',
      title: 'Click the Change button',
      description: 'Click the "Change Item" button to continue.',
      target: () => dsSecondRef.current,
      effect: args => DS.waitForStepEvent('click', args),
    },
    {
      id: 'done',
      type: 'dialog',
      title: 'Great!',
      description: 'Let`s move on',
    },
  ];
  const tour = DS.useTour({ closeOnInteractOutside: false, steps: dsSteps });
  const handleDsClick = () => tour.start();
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-600 p-32'>
        <p className={label}>Lab</p>
        <VStack gap={24} align='stretch'>
          <HStack gap={8}>
            <Button ref={firstRef} variant='outline' color='neutral' size='large'>
              Add Item
            </Button>
            <Button ref={secondRef} variant='outline' color='neutral' size='large'>
              Change Item
            </Button>
          </HStack>
          <Button
            data-testid='lab-tour-start'
            variant='secondary'
            color='neutral'
            size='large'
            onClick={start}
          >
            Interactive tour with buttons
          </Button>
        </VStack>
        <Tour
          data-testid='tour'
          steps={steps}
          open={open}
          onOpenChange={setOpen}
          closeOnInteractOutside={false}
        />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        {ark ? (
          <div className='w-600 p-32'>
            <DS.VStack gap={24} align='stretch'>
              <DS.HStack gap={8}>
                <DS.Button ref={dsFirstRef} variant='outline' color='neutral' size='large'>
                  Add Item
                </DS.Button>
                <DS.Button ref={dsSecondRef} variant='outline' color='neutral' size='large'>
                  Change Item
                </DS.Button>
              </DS.HStack>
              <DS.Button
                data-testid='tour-start'
                variant='secondary'
                color='neutral'
                size='large'
                onClick={handleDsClick}
              >
                Interactive tour with buttons
              </DS.Button>
            </DS.VStack>
            <DS.Tour tour={tour} />
          </div>
        ) : (
          <DS.Button data-testid='show-ark' variant='ghost' color='neutral' onClick={showArk}>
            {SHOW_ARK}
          </DS.Button>
        )}
      </div>
    </DS.VStack>
  );
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const WaitForInput: Story = () => {
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  // The lab Checkbox puts `ref` on its input; the spotlight rings its label, as DS's does.
  const termsRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [ark, setArk] = useState(false);
  const steps: TourStep[] = [
    {
      id: 'enter-name',
      type: 'tooltip',
      title: 'Enter Your Name',
      description: 'Type your name in the input field to continue (at least 2 characters).',
      target: () => nameRef.current,
      positioning: { placement: 'bottom-start' },
      effect: args =>
        waitForStepEvent('input', args, {
          predicate: el => el instanceof HTMLInputElement && el.value.trim().length >= 2,
          delay: 1500,
        }),
    },
    {
      id: 'enter-email',
      type: 'tooltip',
      title: 'Enter Your Email',
      description: 'Now enter a valid email address.',
      target: () => emailRef.current,
      positioning: { placement: 'bottom-start' },
      effect: args =>
        waitForStepEvent('input', args, {
          predicate: el => el instanceof HTMLInputElement && EMAIL_RE.test(el.value),
          delay: 1500,
        }),
    },
    {
      id: 'check-terms',
      type: 'tooltip',
      title: 'Accept Terms',
      description: 'Check the checkbox to accept the terms.',
      target: () => termsRef.current?.closest('label') ?? null,
      positioning: { placement: 'bottom-start' },
      effect: args =>
        waitForStepEvent(
          'change',
          { ...args, target: () => termsRef.current },
          { predicate: el => el.checked },
        ),
    },
    {
      id: 'complete',
      type: 'dialog',
      title: 'Form Complete!',
      description: 'You have successfully filled out the form',
      media: { src: './tour-cat.jpg', alt: 'Completion' },
    },
  ];
  function start() {
    setOpen(true);
  }
  function showArk() {
    setArk(true);
  }
  // DS: WaitForInput (from components/Tour/Tour.stories.tsx)
  const dsNameRef = useRef<HTMLInputElement>(null);
  const dsEmailRef = useRef<HTMLInputElement>(null);
  const dsTermsRef = useRef<HTMLLabelElement>(null);
  const dsSteps: DS.TourStepDetails[] = [
    {
      id: 'enter-name',
      type: 'tooltip',
      title: 'Enter Your Name',
      description: 'Type your name in the input field to continue (at least 2 characters).',
      target: () => dsNameRef.current,
      placement: 'bottom-start',
      effect: args =>
        DS.waitForStepEvent('input', args, {
          predicate: el => el instanceof HTMLInputElement && el.value.trim().length >= 2,
          delay: 1500,
        }),
    },
    {
      id: 'enter-email',
      type: 'tooltip',
      title: 'Enter Your Email',
      description: 'Now enter a valid email address.',
      target: () => dsEmailRef.current,
      placement: 'bottom-start',
      effect: args =>
        DS.waitForStepEvent('input', args, {
          predicate: el => {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return el instanceof HTMLInputElement && emailRegex.test(el.value);
          },
          delay: 1500,
        }),
    },
    {
      id: 'check-terms',
      type: 'tooltip',
      title: 'Accept Terms',
      description: 'Check the checkbox to accept the terms.',
      target: () => dsTermsRef.current,
      placement: 'bottom-start',
      effect: args =>
        DS.waitForStepEvent(
          'change',
          {
            ...args,
            target: () => dsTermsRef.current?.querySelector<HTMLInputElement>('input') ?? null,
          },
          {
            predicate: el => el.checked,
          },
        ),
    },
    {
      id: 'complete',
      type: 'dialog',
      title: 'Form Complete!',
      description: 'You have successfully filled out the form',
      meta: {
        mediaSrc: './tour-cat.jpg',
        mediaAlt: 'Completion',
      },
    },
  ];
  const tour = DS.useTour({ closeOnInteractOutside: false, steps: dsSteps });
  const handleDsClick = () => tour.start();
  return (
    <DS.VStack gap={32}>
      <div data-testid='lab' className='w-600 p-32'>
        <p className={label}>Lab</p>
        <VStack gap={24} align='stretch'>
          <FieldSet>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input ref={nameRef} placeholder='Enter your name' />
            </Field>
            <Field>
              <FieldLabel>Email</FieldLabel>
              <Input ref={emailRef} type='email' placeholder='Enter your email' />
            </Field>
            <Checkbox ref={termsRef}>
              <CheckboxIndicator />
              <CheckboxLabel>I accept the terms and conditions</CheckboxLabel>
            </Checkbox>
          </FieldSet>
          <Button
            data-testid='lab-tour-start'
            variant='secondary'
            color='neutral'
            size='large'
            onClick={start}
          >
            Interactive tour with inputs
          </Button>
        </VStack>
        <Tour
          data-testid='tour'
          steps={steps}
          open={open}
          onOpenChange={setOpen}
          closeOnInteractOutside={false}
        />
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        {ark ? (
          <div className='w-600 p-32'>
            <DS.VStack gap={24} align='stretch'>
              <DS.FieldSet>
                <DS.Field>
                  <DS.FieldLabel>Name</DS.FieldLabel>
                  <DS.Input ref={dsNameRef} placeholder='Enter your name' />
                </DS.Field>
                <DS.Field>
                  <DS.FieldLabel>Email</DS.FieldLabel>
                  <DS.Input ref={dsEmailRef} type='email' placeholder='Enter your email' />
                </DS.Field>
                <DS.Checkbox ref={dsTermsRef}>
                  <DS.CheckboxIndicator />
                  <DS.CheckboxLabel>I accept the terms and conditions</DS.CheckboxLabel>
                </DS.Checkbox>
              </DS.FieldSet>
              <DS.Button
                data-testid='tour-start'
                variant='secondary'
                color='neutral'
                size='large'
                onClick={handleDsClick}
              >
                Interactive tour with inputs
              </DS.Button>
            </DS.VStack>
            <DS.Tour tour={tour} />
          </div>
        ) : (
          <DS.Button data-testid='show-ark' variant='ghost' color='neutral' onClick={showArk}>
            {SHOW_ARK}
          </DS.Button>
        )}
      </div>
    </DS.VStack>
  );
};

/** Lab-only: targets below the first viewport — `scrollIntoView`, and the backdrop on a scrolled page (O5). */
export const TallPage: Story = () => {
  const [open, setOpen] = useState(false);
  const steps: TourStep[] = [
    { id: 'top', type: 'dialog', title: 'A tall page', description: 'The next steps scroll.' },
    {
      id: 'far',
      target: () => document.getElementById('lab-tall-far'),
      title: 'Far below',
      description: 'Scrolled into view; the backdrop still covers the page.',
    },
    {
      id: 'farther',
      target: () => document.getElementById('lab-tall-farther'),
      title: 'Farther still',
      description: 'The hole follows the target.',
    },
  ];
  function start() {
    setOpen(true);
  }
  return (
    <div data-testid='lab' className='w-600 p-32'>
      <Button
        data-testid='lab-tour-start'
        variant='secondary'
        color='neutral'
        size='large'
        onClick={start}
      >
        Start tour
      </Button>
      <div className='h-[150vh]' />
      <Button id='lab-tall-far' variant='outline' color='neutral' size='large'>
        Far target
      </Button>
      <div className='h-[150vh]' />
      <Button id='lab-tall-farther' variant='outline' color='neutral' size='large'>
        Farther target
      </Button>
      <div className='h-[50vh]' />
      <Tour
        data-testid='tour'
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        closeOnInteractOutside={false}
      />
    </div>
  );
};

/** Lab-only: a target that never appears; after 3 s the tour closes with status `not-found`. */
export const MissingTarget: Story = () => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const steps: TourStep[] = [
    { id: 'intro', type: 'dialog', title: 'Next: a missing target' },
    {
      id: 'missing',
      target: () => document.getElementById('lab-missing-target'),
      title: 'Never shown',
    },
  ];
  function start() {
    setStatus('');
    setOpen(true);
  }
  function handleOpenChange(next: boolean, details: TourOpenChangeDetails) {
    setOpen(next);
    setStatus(details.status);
  }
  return (
    <div data-testid='lab' className='w-600 p-32'>
      <VStack gap={16} align='stretch'>
        <Button
          data-testid='lab-tour-start'
          variant='secondary'
          color='neutral'
          size='large'
          onClick={start}
        >
          Start tour
        </Button>
        <output data-testid='lab-tour-status'>{status}</output>
      </VStack>
      <Tour data-testid='tour' steps={steps} open={open} onOpenChange={handleOpenChange} />
    </div>
  );
};

/** Lab-only: `closeOnInteractOutside` true (the default) — a backdrop press closes; the spotlight ring does not. */
export const OutsidePress: Story = () => {
  const targetRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const steps: TourStep[] = [
    {
      id: 'target',
      target: () => targetRef.current,
      title: 'Press outside',
      description: 'A press on the backdrop closes the tour; the target stays pressable.',
    },
    { id: 'after', type: 'dialog', title: 'The second step' },
  ];
  function start() {
    setStatus('');
    setOpen(true);
  }
  function handleOpenChange(next: boolean, details: TourOpenChangeDetails) {
    setOpen(next);
    setStatus(`${details.reason} ${details.status}`);
  }
  return (
    <div data-testid='lab' className='w-600 p-32'>
      <VStack gap={16} align='stretch'>
        <HStack gap={8}>
          <Button ref={targetRef} variant='outline' color='neutral' size='large'>
            Target
          </Button>
        </HStack>
        <Button
          data-testid='lab-tour-start'
          variant='secondary'
          color='neutral'
          size='large'
          onClick={start}
        >
          Start tour
        </Button>
        <output data-testid='lab-tour-status'>{status}</output>
      </VStack>
      <Tour data-testid='tour' steps={steps} open={open} onOpenChange={handleOpenChange} />
    </div>
  );
};
