import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type {
  ChangeDetails,
  DismissAttemptDetails,
  DrawerReason,
  SnapPoint,
} from '@wallarm-org/behaviors';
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
import { X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Drawer',
  component: DrawerRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof DrawerRoot>;

export default meta;

/** Click Open details: the drawer slides in from the end side over a dimmed page, and focus moves to its close button. Press Escape, click the backdrop or press Done: it slides out and focus goes back to Open details. */
export const Basic: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='end'>
    <DrawerTrigger>Open details</DrawerTrigger>
    <Portal>
      <DrawerBackdrop />
      <DrawerPositioner>
        <DrawerContent>
          <DrawerTitle>Request details</DrawerTitle>
          <DrawerDescription>GET /api/v1/search</DrawerDescription>
          <DrawerClose aria-label='Close'>
            <X />
          </DrawerClose>
          <p>Blocked by rule 42 from 203.0.113.7.</p>
          <div>
            <DrawerClose>Done</DrawerClose>
          </div>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);

/** Press Top, Bottom, Start or End: a drawer slides in from that edge. Start and End follow the writing direction, so right to left they swap sides. */
export const Sides: StoryFn<typeof meta> = () => (
  <div data-testid='drawer-sides'>
    <DrawerRoot data-testid='drawer-top' side='top'>
      <DrawerTrigger>Top</DrawerTrigger>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerTitle>From the top</DrawerTitle>
            <DrawerClose aria-label='Close'>
              <X />
            </DrawerClose>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
    <DrawerRoot data-testid='drawer-bottom' side='bottom'>
      <DrawerTrigger>Bottom</DrawerTrigger>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerTitle>From the bottom</DrawerTitle>
            <DrawerClose aria-label='Close'>
              <X />
            </DrawerClose>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
    <DrawerRoot data-testid='drawer-start' side='start'>
      <DrawerTrigger>Start</DrawerTrigger>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerTitle>From the start</DrawerTitle>
            <DrawerClose aria-label='Close'>
              <X />
            </DrawerClose>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
    <DrawerRoot data-testid='drawer-end' side='end'>
      <DrawerTrigger>End</DrawerTrigger>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerTitle>From the end</DrawerTitle>
            <DrawerClose aria-label='Close'>
              <X />
            </DrawerClose>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  </div>
);

/** Click Open panel: the panel opens on the end side with no backdrop, and focus moves to its close button. Press Shift+Tab: focus leaves for Copy link on the page, and the panel closes. */
export const NonModal: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='end' modal={false}>
    <div>
      <DrawerTrigger>Open panel</DrawerTrigger>
      <button type='button'>Copy link</button>
    </div>
    <Portal>
      <DrawerPositioner>
        <DrawerContent>
          <DrawerTitle>Details</DrawerTitle>
          <DrawerDescription>The page stays usable; focus moving out closes it.</DrawerDescription>
          <DrawerClose aria-label='Close'>
            <X />
          </DrawerClose>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);

/** Open Resizable and drag the strip on its inner edge: the width follows, between 320 and 960 px, and the line under the title shows the size the last drag ended at. Or Tab to the strip and press Left Arrow (10 px wider; 50 px with Shift), Right Arrow (narrower), Home or End. */
export const Resizable: StoryFn<typeof meta> = () => {
  const [size, setSize] = useState(480);
  const [committed, setCommitted] = useState(480);

  const handleSizeChange = (next: number) => setSize(next);
  const handleSizeCommit = (next: number) => setCommitted(next);

  return (
    <DrawerRoot
      data-testid='drawer'
      side='end'
      size={size}
      onSizeChange={handleSizeChange}
      onSizeCommit={handleSizeCommit}
      minSize={320}
      maxSize={960}
    >
      <DrawerTrigger>Resizable</DrawerTrigger>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerResizeHandle aria-label='Resize' />
            <DrawerTitle>Resizable</DrawerTitle>
            <DrawerDescription data-testid='drawer-size'>
              {size} px wide, last drag ended at {committed} px
            </DrawerDescription>
            <DrawerClose aria-label='Close'>
              <X />
            </DrawerClose>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  );
};

/** Open Filters and drag the sheet down by its bar, or anywhere but a control with a mouse: let go past half way, or fling it, and it closes; a short drag springs back. */
export const SwipeToDismiss: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='bottom'>
    <DrawerTrigger>Filters</DrawerTrigger>
    <Portal>
      <DrawerBackdrop />
      <DrawerPositioner>
        <DrawerContent>
          <DrawerHandle aria-label='Filters size' />
          <DrawerTitle>Filters</DrawerTitle>
          <label>
            Host
            <input placeholder='example.com' />
          </label>
          <div>
            <DrawerClose>Apply</DrawerClose>
          </div>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);

const SNAP_POINTS: SnapPoint[] = ['240px', 'content'];
const ACTIVITY = [
  'GET /api/v1/search blocked',
  'POST /login rate limited',
  'GET /admin blocked',
  'GET /api/v1/users passed',
  'PUT /api/v1/rules/42 passed',
  'GET /.env blocked',
];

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
      <DrawerTrigger>Activity</DrawerTrigger>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerHandle aria-label='Activity size' />
            <DrawerTitle>Activity</DrawerTitle>
            <DrawerDescription data-testid='drawer-snap'>
              Resting at {snap === 'content' ? 'full height' : snap}
            </DrawerDescription>
            <ul>
              {ACTIVITY.map(line => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  );
};

/** Open Rule, then press Edit conditions: a second drawer opens above the first. Escape closes the top one only, and focus goes back to Edit conditions; Escape again closes Rule. */
export const Nested: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='end'>
    <DrawerTrigger>Rule</DrawerTrigger>
    <Portal>
      <DrawerBackdrop />
      <DrawerPositioner>
        <DrawerContent>
          <DrawerTitle>Rule</DrawerTitle>
          <DrawerClose aria-label='Close'>
            <X />
          </DrawerClose>
          <DrawerRoot data-testid='drawer-nested' side='end' defaultSize={320}>
            <div>
              <DrawerTrigger>Edit conditions</DrawerTrigger>
            </div>
            <Portal>
              <DrawerBackdrop />
              <DrawerPositioner>
                <DrawerContent>
                  <DrawerTitle>Conditions</DrawerTitle>
                  <DrawerClose aria-label='Close'>
                    <X />
                  </DrawerClose>
                </DrawerContent>
              </DrawerPositioner>
            </Portal>
          </DrawerRoot>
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
      <DrawerTrigger>Edit draft</DrawerTrigger>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerTitle>Edit draft</DrawerTitle>
            <DrawerDescription>The draft has unsaved changes.</DrawerDescription>
            <label>
              Name
              <input defaultValue='Block scanners' />
            </label>
            {asked && (
              <p role='alert' data-testid='drawer-asked'>
                Save your changes, or discard them ({asked}).
              </p>
            )}
            <div>
              <DrawerClose>Discard</DrawerClose>
              <DrawerClose>Save</DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  );
};

const save = () =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 2000);
  });

/** The page owns `open` and prints the last change's reason. Open the panel with its trigger or with Open from the page, then close it with Escape, the backdrop, a swipe toward the edge or Save: Save waits two seconds for its `action`, with every Close part disabled meanwhile. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<DrawerReason | null>(null);

  const handleOpenChange = (next: boolean, details: ChangeDetails<DrawerReason>) => {
    setOpen(next);
    setReason(details.reason);
  };
  const handleOpenFromPage = () => setOpen(true);

  return (
    <DrawerRoot data-testid='drawer' side='end' open={open} onOpenChange={handleOpenChange}>
      <div>
        <DrawerTrigger>Rule settings</DrawerTrigger>
        <button type='button' onClick={handleOpenFromPage}>
          Open from the page
        </button>
      </div>
      <span data-testid='drawer-reason'>Last change: {reason ?? '—'}</span>
      <Portal>
        <DrawerBackdrop />
        <DrawerPositioner>
          <DrawerContent>
            <DrawerTitle>Rule settings</DrawerTitle>
            <DrawerDescription>Saving takes two seconds.</DrawerDescription>
            <DrawerClose aria-label='Close'>
              <X />
            </DrawerClose>
            <label>
              Name
              <input defaultValue='Block scanners' />
            </label>
            <div>
              <DrawerClose>Cancel</DrawerClose>
              <DrawerClose action={save}>Save</DrawerClose>
            </div>
          </DrawerContent>
        </DrawerPositioner>
      </Portal>
    </DrawerRoot>
  );
};

/** `motion='css'`: open Details, and the page's CSS slides it in on `data-state="open"` and out on `"closed"`, as a dialog animates. The drawer writes no `translate` and the sheet can't be dragged; it leaves the page once the exit animation ends. */
export const CssMotion: StoryFn<typeof meta> = () => (
  <DrawerRoot data-testid='drawer' side='end' motion='css'>
    <DrawerTrigger>Details</DrawerTrigger>
    <Portal>
      <DrawerBackdrop />
      <DrawerPositioner>
        <DrawerContent>
          <DrawerTitle>Details</DrawerTitle>
          <DrawerDescription>Animated by CSS alone.</DrawerDescription>
          <DrawerClose aria-label='Close'>
            <X />
          </DrawerClose>
        </DrawerContent>
      </DrawerPositioner>
    </Portal>
  </DrawerRoot>
);
