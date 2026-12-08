import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { DismissAttemptDetails, SnapPoint } from '@wallarm-org/behaviors';
import {
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHandle,
  DrawerPositioner,
  DrawerResizeHandle,
  DrawerRoot,
  DrawerTitle,
  DrawerTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';
import { X } from '../../icons';
import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  drawerPanelRecipe,
  drawerPositionerRecipe,
  fieldLabelClasses,
  focusRingClasses,
  inputRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Drawer',
  component: DrawerRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DrawerRoot>;

export default meta;

// The DS Drawer look from its recipes. The drawer puts the sheet against its edge and slides it
// (its `translate`), so the panel keeps only the recipe's fade, held at its end while the slide
// finishes. A side drawer is `--drawer-size` wide (a resize handle writes it), 400px by default;
// the DS header, body and footer are their token classes, which have no recipe yet.
const trigger = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const positioner = cn(drawerPositionerRecipe({ isResizing: false }), 'p-8');
const panel = cn(
  drawerPanelRecipe({ isResizing: false }),
  'data-[state=closed]:fill-mode-forwards',
);
// No width transition while a resize handle drags (the recipe's `isResizing`).
const sidePanel = cn(
  panel,
  'h-full w-[var(--drawer-size,400px)] max-w-full data-resizing:transition-none',
);
const edgePanel = cn(panel, 'w-full');
const sheetPanel = cn(panel, 'h-[80vh] w-full');
const header = 'flex items-start justify-between gap-12 px-24 pt-20 pb-16';
const heading = 'flex min-w-0 flex-1 flex-col';
const title = 'font-sans-display text-lg leading-28 font-medium text-text-primary';
const description = 'text-sm text-text-secondary';
const body = 'flex flex-1 flex-col gap-8 px-24 py-8 text-sm text-text-primary';
const footer = 'flex items-center justify-end gap-8 px-24 py-16';
const close = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const secondary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const primary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const field = inputRecipe({ error: false, size: 'default' });
const label = cn(fieldLabelClasses, 'flex-col gap-6 w-full');
const alert = 'text-sm text-text-danger';
// The grabber of a bottom sheet: a bar in a button that steps the snap points.
const grabber = cn(
  focusRingClasses,
  'mx-auto mt-8 flex h-20 w-64 shrink-0 cursor-grab items-center justify-center rounded-full',
  'before:block before:h-4 before:w-40 before:rounded-full before:bg-border-primary',
);
// The DS resize handle: a 12px strip on the inner edge with the brand bar on hover, focus or drag.
const resizeHandle = cn(
  focusRingClasses,
  'absolute inset-y-0 start-0 z-1 -ms-6 flex w-12 cursor-col-resize items-center justify-center py-12',
  'before:block before:h-full before:w-3 before:rounded-full before:bg-bg-fill-brand',
  'before:opacity-0 before:transition-opacity before:duration-150',
  'hover:before:opacity-100 focus-visible:before:opacity-100 data-resizing:before:opacity-100',
);
const row = 'flex flex-wrap gap-8';

/** Click Open details: the drawer slides in from the end side over a dimmed page, and focus moves to its close button. Press Escape, click the backdrop or press Done: it slides out and focus goes back to Open details. */
export const Basic: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='end'>
    <DrawerTrigger className={trigger}>Open details</DrawerTrigger>
    <Portal>
      <DrawerBackdrop className={backdropClasses} />
      <DrawerPositioner className={positioner}>
        <DrawerContent className={sidePanel}>
          <div className={header}>
            <div className={heading}>
              <DrawerTitle className={title}>Request details</DrawerTitle>
              <DrawerDescription className={description}>GET /api/v1/search</DrawerDescription>
            </div>
            <DrawerClose aria-label='Close' className={close}>
              <X />
            </DrawerClose>
          </div>
          <div className={body}>Blocked by rule 42 from 203.0.113.7.</div>
          <div className={footer}>
            <DrawerClose className={secondary}>Done</DrawerClose>
          </div>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);

/** Press Top, Bottom, Start or End: a drawer slides in from that edge. Start and End follow the writing direction, so right to left they swap sides. */
export const Sides: StoryFn<typeof meta> = () => (
  <div data-testid='drawer-sides' className={row}>
    <DrawerRoot data-testid='drawer-top' side='top'>
      <DrawerTrigger className={trigger}>Top</DrawerTrigger>
      <Portal>
        <DrawerBackdrop className={backdropClasses} />
        <DrawerPositioner className={positioner}>
          <DrawerContent className={edgePanel}>
            <div className={header}>
              <DrawerTitle className={title}>From the top</DrawerTitle>
              <DrawerClose aria-label='Close' className={close}>
                <X />
              </DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
    <DrawerRoot data-testid='drawer-bottom' side='bottom'>
      <DrawerTrigger className={trigger}>Bottom</DrawerTrigger>
      <Portal>
        <DrawerBackdrop className={backdropClasses} />
        <DrawerPositioner className={positioner}>
          <DrawerContent className={edgePanel}>
            <div className={header}>
              <DrawerTitle className={title}>From the bottom</DrawerTitle>
              <DrawerClose aria-label='Close' className={close}>
                <X />
              </DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
    <DrawerRoot data-testid='drawer-start' side='start'>
      <DrawerTrigger className={trigger}>Start</DrawerTrigger>
      <Portal>
        <DrawerBackdrop className={backdropClasses} />
        <DrawerPositioner className={positioner}>
          <DrawerContent className={sidePanel}>
            <div className={header}>
              <DrawerTitle className={title}>From the start</DrawerTitle>
              <DrawerClose aria-label='Close' className={close}>
                <X />
              </DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
    <DrawerRoot data-testid='drawer-end' side='end'>
      <DrawerTrigger className={trigger}>End</DrawerTrigger>
      <Portal>
        <DrawerBackdrop className={backdropClasses} />
        <DrawerPositioner className={positioner}>
          <DrawerContent className={sidePanel}>
            <div className={header}>
              <DrawerTitle className={title}>From the end</DrawerTitle>
              <DrawerClose aria-label='Close' className={close}>
                <X />
              </DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  </div>
);

/** Click Open panel: the panel opens on the end side with no backdrop, and focus moves to its close button. Press Shift+Tab: focus leaves for Copy link on the page, and the panel closes. */
export const NonModal: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='end' modal={false}>
    <div className={row}>
      <DrawerTrigger className={trigger}>Open panel</DrawerTrigger>
      <button type='button' className={trigger}>
        Copy link
      </button>
    </div>
    <Portal>
      <DrawerPositioner className={positioner}>
        <DrawerContent className={sidePanel}>
          <div className={header}>
            <div className={heading}>
              <DrawerTitle className={title}>Details</DrawerTitle>
              <DrawerDescription className={description}>
                The page stays usable; focus moving out closes it.
              </DrawerDescription>
            </div>
            <DrawerClose aria-label='Close' className={close}>
              <X />
            </DrawerClose>
          </div>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);

/** Open Resizable and drag the strip on its inner edge: the width follows, between 320 and 960 px. Or Tab to it and press Left Arrow (10 px wider; 50 px with Shift), Right Arrow (narrower), Home or End. */
export const Resizable: StoryFn<typeof meta> = () => {
  const [size, setSize] = useState(480);

  const handleSizeChange = (next: number) => setSize(next);

  return (
    <DrawerRoot
      data-testid='drawer'
      side='end'
      size={size}
      onSizeChange={handleSizeChange}
      minSize={320}
      maxSize={960}
    >
      <DrawerTrigger className={trigger}>Resizable</DrawerTrigger>
      <Portal>
        <DrawerBackdrop className={backdropClasses} />
        <DrawerPositioner className={positioner}>
          <DrawerContent className={sidePanel}>
            <DrawerResizeHandle aria-label='Resize' className={resizeHandle} />
            <div className={header}>
              <div className={heading}>
                <DrawerTitle className={title}>Resizable</DrawerTitle>
                <DrawerDescription className={description} data-testid='drawer-size'>
                  {size} px wide
                </DrawerDescription>
              </div>
              <DrawerClose aria-label='Close' className={close}>
                <X />
              </DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  );
};

/** Open Filters and drag the sheet down by its bar, or anywhere but a control with a mouse: let go past half way, or fling it, and it closes; a short drag springs back. */
export const SwipeToDismiss: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='bottom'>
    <DrawerTrigger className={trigger}>Filters</DrawerTrigger>
    <Portal>
      <DrawerBackdrop className={backdropClasses} />
      <DrawerPositioner className={positioner}>
        <DrawerContent className={edgePanel}>
          <DrawerHandle aria-label='Filters size' className={grabber} />
          <div className={header}>
            <DrawerTitle className={title}>Filters</DrawerTitle>
          </div>
          <div className={body}>
            <label className={label}>
              Host
              <input className={field} placeholder='example.com' />
            </label>
          </div>
          <div className={footer}>
            <DrawerClose className={primary}>Apply</DrawerClose>
          </div>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);

const SNAP_POINTS: SnapPoint[] = ['240px', 'content'];

/** Open Activity: the sheet rests 240 px tall. Click its bar, or drag it up, to expand it; drag it down to go back, or further to close it. Focus the bar and press Up or Down Arrow to step, Home or End to jump. */
export const SnapPoints: StoryFn<typeof meta> = () => {
  const [snap, setSnap] = useState<SnapPoint>('240px');

  const handleSnapPointChange = (point: SnapPoint) => setSnap(point);

  return (
    <DrawerRoot
      data-testid='drawer'
      side='bottom'
      snapPoints={SNAP_POINTS}
      snapPoint={snap}
      onSnapPointChange={handleSnapPointChange}
    >
      <DrawerTrigger className={trigger}>Activity</DrawerTrigger>
      <Portal>
        <DrawerBackdrop className={backdropClasses} />
        <DrawerPositioner className={positioner}>
          <DrawerContent className={sheetPanel}>
            <DrawerHandle aria-label='Activity size' className={grabber} />
            <div className={header}>
              <div className={heading}>
                <DrawerTitle className={title}>Activity</DrawerTitle>
                <DrawerDescription className={description} data-testid='drawer-snap'>
                  Resting at {snap === 'content' ? 'full height' : snap}
                </DrawerDescription>
              </div>
            </div>
            <div className={body}>Requests over the last hour.</div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  );
};

/** Open Rule, then press Edit conditions: a second drawer opens above the first. Escape closes the top one only, and focus goes back to Edit conditions; Escape again closes Rule. */
export const Nested: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='end'>
    <DrawerTrigger className={trigger}>Rule</DrawerTrigger>
    <Portal>
      <DrawerBackdrop className={backdropClasses} />
      <DrawerPositioner className={positioner}>
        <DrawerContent className={sidePanel}>
          <div className={header}>
            <DrawerTitle className={title}>Rule</DrawerTitle>
            <DrawerClose aria-label='Close' className={close}>
              <X />
            </DrawerClose>
          </div>
          <div className={body}>
            <DrawerRoot data-testid='drawer-nested' side='end'>
              <DrawerTrigger className={trigger}>Edit conditions</DrawerTrigger>
              <Portal>
                <DrawerBackdrop className={backdropClasses} />
                <DrawerPositioner className={positioner}>
                  <DrawerContent className={cn(sidePanel, 'w-320')}>
                    <div className={header}>
                      <DrawerTitle className={title}>Conditions</DrawerTitle>
                      <DrawerClose aria-label='Close' className={close}>
                        <X />
                      </DrawerClose>
                    </div>
                  </DrawerContent>
                </DrawerPositioner>
              </Portal>
            </DrawerRoot>
          </div>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);

/** Open Edit draft and press Escape, click the backdrop or drag the drawer toward its edge: it stays open and asks you to save or discard. Discard and Save close it. */
export const UnsavedChanges: StoryFn<typeof meta> = () => {
  const [asked, setAsked] = useState<DismissAttemptDetails['reason'] | null>(null);

  const handleDismissAttempt = (details: DismissAttemptDetails) => setAsked(details.reason);
  const handleOpenChange = () => setAsked(null);

  return (
    <DrawerRoot
      data-testid='drawer'
      side='end'
      dismissible={false}
      onDismissAttempt={handleDismissAttempt}
      onOpenChange={handleOpenChange}
    >
      <DrawerTrigger className={trigger}>Edit draft</DrawerTrigger>
      <Portal>
        <DrawerBackdrop className={backdropClasses} />
        <DrawerPositioner className={positioner}>
          <DrawerContent className={sidePanel}>
            <div className={header}>
              <div className={heading}>
                <DrawerTitle className={title}>Edit draft</DrawerTitle>
                <DrawerDescription className={description}>
                  The draft has unsaved changes.
                </DrawerDescription>
              </div>
            </div>
            <div className={body}>
              <label className={label}>
                Name
                <input className={field} defaultValue='Block scanners' />
              </label>
              {asked && (
                <p role='alert' className={alert} data-testid='drawer-asked'>
                  Save your changes, or discard them ({asked}).
                </p>
              )}
            </div>
            <div className={footer}>
              <DrawerClose className={secondary}>Discard</DrawerClose>
              <DrawerClose className={primary}>Save</DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  );
};
