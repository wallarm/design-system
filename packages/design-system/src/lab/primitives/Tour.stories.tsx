import { useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { TourEffectArgs, TourOpenChange, TourStepConfig } from '@wallarm-org/behaviors';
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
import { X } from '../../icons';
import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  tourBodyRecipe,
  tourContentRecipe,
  tourFooterRecipe,
  tourPositionerRecipe,
  tourProgressRecipe,
  tourSpotlightRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Tour',
  component: TourRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TourRoot>;

export default meta;

// The DS Tour look, from the tour, backdrop and button recipes. The tooltip body keeps its own
// classes: the DS one uses physical `pl`/`pr`, and these are logical sides. A dialog step is a 400px surface card; a tooltip step is the dark tooltip
// surface with small `neutral-alt` buttons, as in the DS.
// The DS z-50 as the overlay layer formula, so the tour sits above the backdrop and a lab drawer.
const layer =
  'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]';
const spotlight = cn(tourSpotlightRecipe(), 'motion-reduce:animate-none', layer);
const target = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const status = 'min-h-20 text-sm text-text-secondary';
const title = 'font-sans-display text-lg font-medium';
const description = 'font-sans-display text-sm';

const look = {
  dialog: {
    positioner: cn(tourPositionerRecipe({ type: 'dialog' }), layer),
    content: cn(tourContentRecipe({ type: 'dialog' }), layer),
    body: tourBodyRecipe({ type: 'dialog' }),
    footer: tourFooterRecipe({ type: 'dialog', alignment: 'between' }),
    progress: tourProgressRecipe({ type: 'dialog' }),
    close: cn(
      buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
      buttonRecipe({ variant: 'ghost', color: 'neutral' }),
      'absolute end-16 top-14',
    ),
    secondary: cn(
      buttonBaseRecipe({ size: 'large', fullWidth: false }),
      buttonRecipe({ variant: 'ghost', color: 'neutral' }),
    ),
    primary: cn(
      buttonBaseRecipe({ size: 'large', fullWidth: false }),
      buttonRecipe({ variant: 'primary', color: 'brand' }),
    ),
  },
  tooltip: {
    positioner: cn(tourPositionerRecipe({ type: 'tooltip' }), layer),
    content: cn(tourContentRecipe({ type: 'tooltip' }), layer),
    body: 'flex flex-col gap-2 py-12 ps-16 pe-48 outline-none',
    footer: cn(tourFooterRecipe({ type: 'tooltip', alignment: 'between' }), 'gap-16'),
    progress: tourProgressRecipe({ type: 'tooltip' }),
    close: cn(
      buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
      buttonRecipe({ variant: 'ghost', color: 'neutral-alt' }),
      'absolute end-16 top-14',
    ),
    secondary: cn(
      buttonBaseRecipe({ size: 'small', fullWidth: false }),
      buttonRecipe({ variant: 'ghost', color: 'neutral-alt' }),
    ),
    primary: cn(
      buttonBaseRecipe({ size: 'small', fullWidth: false }),
      buttonRecipe({ variant: 'primary', color: 'brand' }),
    ),
  },
};

const copy: Record<string, [string, string]> = {
  welcome: ['Welcome', 'A short tour of this page.'],
  search: ['Search', 'Find rules by name.'],
  save: ['Save', 'Saves the changes.'],
  done: ['Done', 'That is all.'],
  press: ['Press Search', 'Press the button in the ring to go on.'],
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
  const ui = look[steps[index]?.target ? 'tooltip' : 'dialog'];
  const [heading, text] = copy[step ?? ''] ?? ['', ''];
  // A reopen starts over: a null step makes the tour start at the first one.
  function start() {
    setStep(null);
    setOpen(true);
    setClosed('');
  }
  function handleOpenChange(next: boolean, details: TourOpenChange) {
    setOpen(next);
    if (!next) setClosed(details.status);
  }
  return (
    <div className='flex flex-col items-center gap-16'>
      <div className='flex gap-8'>
        <button type='button' className={target} onClick={start}>
          Start tour
        </button>
        <button type='button' ref={searchRef} className={target}>
          Search
        </button>
        <button type='button' ref={saveRef} className={target}>
          Save
        </button>
      </div>
      <output data-testid='tour-status' className={status}>
        {closed}
      </output>
      <TourRoot
        data-testid='tour'
        steps={steps}
        open={open}
        onOpenChange={handleOpenChange}
        step={step}
        onStepChange={setStep}
      >
        <Portal>
          <TourBackdrop className={backdropClasses} />
          <TourSpotlight className={spotlight} />
          <TourPositioner className={ui.positioner}>
            <TourContent className={ui.content}>
              <div className={ui.body}>
                <TourTitle className={title}>{heading}</TourTitle>
                <TourDescription className={description}>{text}</TourDescription>
              </div>
              <div className={ui.footer}>
                <TourProgress className={ui.progress} />
                <div className='flex items-center gap-8'>
                  {index === 0 ? (
                    <TourAction action='skip' className={ui.secondary}>
                      Skip
                    </TourAction>
                  ) : (
                    <TourAction action='previous' className={ui.secondary}>
                      Back
                    </TourAction>
                  )}
                  {index === steps.length - 1 ? (
                    <TourAction action='dismiss' className={ui.primary}>
                      Finish
                    </TourAction>
                  ) : (
                    <TourAction action='next' className={ui.primary}>
                      {index === 0 ? 'Start' : 'Next'}
                    </TourAction>
                  )}
                </div>
              </div>
              <TourClose className={ui.close}>
                <X />
              </TourClose>
            </TourContent>
          </TourPositioner>
        </Portal>
      </TourRoot>
    </div>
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
  const ui = look[steps[index]?.target ? 'tooltip' : 'dialog'];
  const [heading, text] = copy[step ?? ''] ?? ['', ''];
  function start() {
    setStep(null);
    setOpen(true);
  }
  return (
    <div className='flex gap-8'>
      <button type='button' className={target} onClick={start}>
        Start tour
      </button>
      <button type='button' ref={searchRef} className={target}>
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
          <TourBackdrop className={backdropClasses} />
          <TourSpotlight className={spotlight} />
          <TourPositioner className={ui.positioner}>
            <TourContent className={ui.content}>
              <div className={ui.body}>
                <TourTitle className={title}>{heading}</TourTitle>
                <TourDescription className={description}>{text}</TourDescription>
              </div>
              <div className={ui.footer}>
                <TourProgress className={ui.progress} />
                {index === steps.length - 1 && (
                  <div className='flex items-center gap-8'>
                    <TourAction action='previous' className={ui.secondary}>
                      Back
                    </TourAction>
                    <TourAction action='dismiss' className={ui.primary}>
                      Finish
                    </TourAction>
                  </div>
                )}
              </div>
              <TourClose className={ui.close}>
                <X />
              </TourClose>
            </TourContent>
          </TourPositioner>
        </Portal>
      </TourRoot>
    </div>
  );
};
