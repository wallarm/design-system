import { useRef, useState } from 'react';

import type {
  TourActions,
  TourEffectArgs,
  TourOpenChange,
  TourStepConfig,
} from '@wallarm-org/behaviors';
import {
  Portal,
  TourAction,
  TourBackdrop,
  TourClose,
  TourContent,
  TourControl,
  TourDescription,
  TourPositioner,
  TourProgress,
  TourRoot,
  TourSpotlight,
  TourTitle,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Tour',
  component: TourRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TourRoot>;

export default meta;

const COPY: Record<string, [string, string]> = {
  welcome: ['Welcome', 'A short tour of this page.'],
  search: ['Search', 'Find rules by name.'],
  save: ['Save', 'Saves the changes.'],
  done: ['Done', 'That is all.'],
  press: ['Press Search', 'Press the button in the ring to go on.'],
  loading: ['', ''],
  export: ['Export', 'It appeared once the page loaded it.'],
  missing: ['Missing', 'Never shown: its target never appears.'],
  filters: ['Filters', 'No backdrop on this step: the page stays bright.'],
};

/** Shows the step at once, and moves on when the person presses the target. */
function nextOnTargetPress({ show, next, target }: TourEffectArgs) {
  show();
  const el = target?.();
  el?.addEventListener('click', next);
  return () => el?.removeEventListener('click', next);
}

/**
 * Press Start tour: a dialog step opens with focus inside. Press Start or Right Arrow: the ring
 * moves to Search and the card points at it. Escape or a press on the dimmed page closes the tour,
 * and the line under the buttons shows why: `dismissed`, `skipped` or, after Finish, `completed`.
 */
export const Basic: StoryFn<typeof meta> = () => {
  const searchRef = useRef<HTMLButtonElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [closed, setClosed] = useState('');
  const steps: TourStepConfig[] = [
    { id: 'welcome', type: 'dialog' },
    { id: 'search', target: () => searchRef.current },
    { id: 'save', target: () => saveRef.current, positioning: { placement: 'top' } },
    { id: 'done', type: 'dialog' },
  ];
  const index = steps.findIndex(config => config.id === step);
  const [heading, text] = COPY[step ?? ''] ?? ['', ''];

  // A reopen starts over: a null step makes the tour start at the first one.
  const handleStart = () => {
    setStep(null);
    setOpen(true);
    setClosed('');
  };
  const handleOpenChange = (next: boolean, details: TourOpenChange) => {
    setOpen(next);
    if (!next) setClosed(details.status);
  };

  return (
    <>
      <div>
        <button type='button' onClick={handleStart}>
          Start tour
        </button>
        <button type='button' ref={searchRef}>
          Search
        </button>
        <button type='button' ref={saveRef}>
          Save
        </button>
      </div>
      <output data-testid='tour-status'>{closed}</output>
      <TourRoot
        data-testid='tour'
        steps={steps}
        open={open}
        onOpenChange={handleOpenChange}
        step={step}
        onStepChange={setStep}
      >
        <Portal>
          <TourBackdrop />
          <TourSpotlight />
          <TourPositioner>
            <TourContent>
              <TourTitle>{heading}</TourTitle>
              <TourDescription>{text}</TourDescription>
              <TourControl>
                <TourProgress />
                {index === 0 ? (
                  <TourAction action='skip'>Skip</TourAction>
                ) : (
                  <TourAction action='previous'>Back</TourAction>
                )}
                {/* oxlint-disable-next-line react/refs -- `steps` reads the refs only in its `target` callbacks, which the tour calls after render */}
                {index === steps.length - 1 ? (
                  <TourAction action='dismiss'>Finish</TourAction>
                ) : (
                  <TourAction action='next'>{index === 0 ? 'Start' : 'Next'}</TourAction>
                )}
              </TourControl>
              <TourClose>
                <X />
              </TourClose>
            </TourContent>
          </TourPositioner>
        </Portal>
      </TourRoot>
    </>
  );
};

/**
 * Press Start tour, then press Search inside the ring: the click reaches the button through the
 * hole in the backdrop, and the step's effect moves the tour on. That step has no Next button.
 */
export const WaitForPress: StoryFn<typeof meta> = () => {
  const searchRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const steps: TourStepConfig[] = [
    { id: 'press', target: () => searchRef.current, effect: nextOnTargetPress },
    { id: 'done', type: 'dialog' },
  ];
  const index = steps.findIndex(config => config.id === step);
  const [heading, text] = COPY[step ?? ''] ?? ['', ''];

  const handleStart = () => {
    setStep(null);
    setOpen(true);
  };

  return (
    <div>
      <button type='button' onClick={handleStart}>
        Start tour
      </button>
      <button type='button' ref={searchRef}>
        Search
      </button>
      <TourRoot
        data-testid='tour-wait'
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        step={step}
        onStepChange={setStep}
      >
        <Portal>
          <TourBackdrop />
          <TourSpotlight />
          <TourPositioner>
            <TourContent>
              <TourTitle>{heading}</TourTitle>
              <TourDescription>{text}</TourDescription>
              <TourControl>
                <TourProgress />
                {/* oxlint-disable-next-line react/refs -- `steps` reads the refs only in its `target` callbacks, which the tour calls after render */}
                {index === steps.length - 1 && (
                  <>
                    <TourAction action='previous'>Back</TourAction>
                    <TourAction action='dismiss'>Finish</TourAction>
                  </>
                )}
              </TourControl>
              <TourClose>
                <X />
              </TourClose>
            </TourContent>
          </TourPositioner>
        </Portal>
      </TourRoot>
    </div>
  );
};

/** A `wait` step: its effect loads the page for a second, then calls `next()`. */
function loadThenNext({ next }: TourEffectArgs) {
  const timer = setTimeout(next, 1000);
  return () => clearTimeout(timer);
}

/**
 * Press Start tour and Next: the `wait` step shows nothing while its effect loads Export, a second.
 * Then the tour waits for the Export button to appear, rings it and points the card at it. Press
 * Next: the last step's target never appears, so after three seconds the tour closes, and the line
 * reads `not-found`. Progress counts only the steps that show something.
 */
export const WaitAndMissingTarget: StoryFn<typeof meta> = () => {
  const exportRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [closed, setClosed] = useState('');
  const steps: TourStepConfig[] = [
    { id: 'welcome', type: 'dialog' },
    { id: 'loading', type: 'wait', effect: loadThenNext },
    { id: 'export', target: () => exportRef.current },
    { id: 'missing', target: () => null },
  ];
  const [heading, text] = COPY[step ?? ''] ?? ['', ''];

  const handleStart = () => {
    setStep(null);
    setLoaded(false);
    setOpen(true);
    setClosed('');
  };
  const handleOpenChange = (next: boolean, details: TourOpenChange) => {
    setOpen(next);
    if (!next) setClosed(details.status);
  };
  const handleStepChange = (next: string | null) => {
    setStep(next);
    // The page "loads" Export while the wait step runs.
    if (next === 'export') setLoaded(true);
  };

  return (
    <>
      <div>
        <button type='button' onClick={handleStart}>
          Start tour
        </button>
        {loaded && (
          <button type='button' ref={exportRef}>
            Export
          </button>
        )}
      </div>
      <output data-testid='tour-status'>{closed}</output>
      <TourRoot
        data-testid='tour'
        steps={steps}
        open={open}
        onOpenChange={handleOpenChange}
        step={step}
        onStepChange={handleStepChange}
      >
        <Portal>
          <TourBackdrop />
          <TourSpotlight />
          <TourPositioner>
            <TourContent>
              <TourTitle>{heading}</TourTitle>
              <TourDescription>{text}</TourDescription>
              <TourControl>
                <TourProgress />
                <TourAction action='next'>Next</TourAction>
              </TourControl>
              <TourClose>
                <X />
              </TourClose>
            </TourContent>
          </TourPositioner>
        </Portal>
      </TourRoot>
    </>
  );
};

/** A function action: it gets `next`, `previous`, `dismiss`, `skip` and `goto`. */
const backToStart = ({ goto }: TourActions) => goto('welcome');

/**
 * Press Start tour and Next: the Filters step has `backdrop: false`, so the page stays bright and
 * usable. A press on the page doesn't close the tour (`closeOnInteractOutside={false}`), and the
 * arrow keys don't move it (`keyboardNavigation={false}`). Start over is a function action that
 * calls `goto('welcome')`.
 */
export const JumpAndKeepOpen: StoryFn<typeof meta> = () => {
  const filtersRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const steps: TourStepConfig[] = [
    { id: 'welcome', type: 'dialog' },
    {
      id: 'filters',
      target: () => filtersRef.current,
      backdrop: false,
      positioning: { placement: 'right' },
    },
  ];
  const [heading, text] = COPY[step ?? ''] ?? ['', ''];

  const handleStart = () => {
    setStep(null);
    setOpen(true);
  };

  return (
    <div>
      <button type='button' onClick={handleStart}>
        Start tour
      </button>
      <button type='button' ref={filtersRef}>
        Filters
      </button>
      <TourRoot
        data-testid='tour'
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        step={step}
        onStepChange={setStep}
        closeOnInteractOutside={false}
        keyboardNavigation={false}
      >
        <Portal>
          <TourBackdrop />
          <TourSpotlight />
          <TourPositioner>
            <TourContent>
              <TourTitle>{heading}</TourTitle>
              <TourDescription>{text}</TourDescription>
              <TourControl>
                <TourProgress />
                {step === 'filters' ? (
                  <TourAction action={backToStart}>Start over</TourAction>
                ) : (
                  <TourAction action='next'>Next</TourAction>
                )}
              </TourControl>
              <TourClose>
                <X />
              </TourClose>
            </TourContent>
          </TourPositioner>
        </Portal>
      </TourRoot>
    </div>
  );
};
