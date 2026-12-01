import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { TourOpenChange, TourStepConfig } from '@wallarm-org/behaviors';
import {
  Portal,
  TourAction,
  TourBackdrop,
  TourClose,
  TourContent,
  TourDescription,
  TourPositioner,
  TourProgress,
  TourRoot,
  TourSpotlight,
  TourTitle,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Tour',
  component: TourRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Tour primitive on the behaviors kernel. A dialog step centers its content; a tooltip step places it next to its target, rings the target with the spotlight and cuts a hole in the backdrop, so presses in the hole reach the target. While a step shows, Tab cycles the content and the target, Escape and a backdrop press close the tour, ArrowRight / ArrowLeft in the content move between steps, and focus returns to what was focused at start. `Root` renders no element; the other parts go in a `Portal`. `onOpenChange(open, details)` reports `details.status`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof TourRoot>;

export default meta;

const buttonClass =
  'rounded-8 border border-border-primary px-12 py-6 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const closeClass =
  'absolute top-8 right-8 rounded-8 px-8 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const backdropClass = 'z-40 bg-component-dialog-overlay';
const spotlightClass = 'z-50 border-2 border-border-strong-brand';
const positionerClass =
  'z-50 data-[type=dialog]:fixed data-[type=dialog]:inset-0 data-[type=dialog]:flex data-[type=dialog]:items-center data-[type=dialog]:justify-center';
const contentClass =
  'relative z-50 flex w-320 flex-col gap-8 rounded-8 border border-border-primary bg-bg-surface-2 p-16 shadow-md focus-visible:outline-none';

const byId = (id: string) => () => document.getElementById(id);

const steps: TourStepConfig[] = [
  { id: 'welcome', type: 'dialog' },
  { id: 'search', target: byId('tour-search') },
  { id: 'save', target: byId('tour-save'), positioning: { placement: 'top' } },
  { id: 'done', type: 'dialog' },
];

const copy: Record<string, [string, string]> = {
  welcome: ['Welcome', 'A short tour of this page.'],
  search: ['Search', 'Find rules by name.'],
  save: ['Save', 'Saves the changes.'],
  done: ['Done', 'That is all.'],
};

export const Basic: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [title, description] = copy[step ?? ''] ?? ['', ''];
  function start() {
    setOpen(true);
  }
  function handleOpenChange(next: boolean, details: TourOpenChange) {
    setOpen(next);
    setStatus(details.status);
  }
  return (
    <div className='flex flex-col items-center gap-16'>
      <div className='flex gap-8'>
        <button type='button' className={buttonClass} onClick={start}>
          Start tour
        </button>
        <button type='button' id='tour-search' className={buttonClass}>
          Search
        </button>
        <button type='button' id='tour-save' className={buttonClass}>
          Save
        </button>
      </div>
      <output data-testid='tour-status'>{status}</output>
      <TourRoot
        data-testid='tour'
        steps={steps}
        open={open}
        onOpenChange={handleOpenChange}
        step={step}
        onStepChange={setStep}
      >
        <Portal>
          <TourBackdrop className={backdropClass} />
          <TourSpotlight className={spotlightClass} />
          <TourPositioner className={positionerClass}>
            <TourContent className={contentClass}>
              <TourTitle>{title}</TourTitle>
              <TourDescription>{description}</TourDescription>
              <div className='flex items-center justify-between gap-8'>
                <TourProgress />
                <div className='flex gap-8'>
                  <TourAction className={buttonClass} action='previous'>
                    Back
                  </TourAction>
                  {step === 'done' ? (
                    <TourAction className={buttonClass} action='dismiss'>
                      Finish
                    </TourAction>
                  ) : (
                    <TourAction className={buttonClass} action='next'>
                      Next
                    </TourAction>
                  )}
                </div>
              </div>
              <TourClose className={closeClass}>×</TourClose>
            </TourContent>
          </TourPositioner>
        </Portal>
      </TourRoot>
    </div>
  );
};
