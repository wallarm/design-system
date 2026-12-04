import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Dialog',
  component: DialogRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Dialog primitive on the behaviors kernel. Modal (the default): one frame after open focus moves to the first tabbable element, Tab wraps, the page is inert and its scroll locked; Escape, an outside press and the close button close it, and focus goes back to the trigger. Non-modal (`modal={false}`): no trap, no lock; focus moving out closes it, and focus returns to the page element that opened it unless the user pressed the page. `Root` renders no element; `Backdrop` and `Positioner` go in a `Portal`. `onOpenChange(open, details)` can veto with `details.cancel()`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof DialogRoot>;

export default meta;

const buttonClass =
  'rounded-8 border border-border-primary px-12 py-6 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const backdropClass = 'fixed inset-0 bg-component-dialog-overlay';
const positionerClass = 'fixed inset-0 flex items-center justify-center';
const contentClass =
  'flex w-360 flex-col gap-8 rounded-8 border border-border-primary bg-bg-surface-2 p-16 shadow-md focus-visible:outline-none';

export const Modal: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog'>
    <DialogTrigger className={buttonClass}>Open dialog</DialogTrigger>
    <Portal>
      <DialogBackdrop className={backdropClass} />
      <DialogPositioner className={positionerClass}>
        <DialogContent className={contentClass}>
          <DialogTitle>Rename rule</DialogTitle>
          <DialogDescription>The page behind is inert until this closes.</DialogDescription>
          <input aria-label='Name' className={buttonClass} placeholder='Rule name…' />
          <DialogClose className={buttonClass}>Close</DialogClose>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

const save = () =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 2000);
  });

/** The dialog stays open while Save runs, then closes. */
export const AsyncAction: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog'>
    <DialogTrigger className={buttonClass}>Edit rule</DialogTrigger>
    <Portal>
      <DialogBackdrop className={backdropClass} />
      <DialogPositioner className={positionerClass}>
        <DialogContent className={contentClass}>
          <DialogTitle>Edit rule</DialogTitle>
          <DialogDescription>Saving takes two seconds; Escape waits for it.</DialogDescription>
          <input aria-label='Name' className={buttonClass} placeholder='Rule name…' />
          <DialogClose action={save} className={`${buttonClass} data-pending:opacity-50`}>
            Save
          </DialogClose>
          <DialogClose className={buttonClass}>Cancel</DialogClose>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);

export const NonModal: StoryFn<typeof meta> = () => (
  <DialogRoot data-testid='dialog' modal={false}>
    <DialogTrigger className={buttonClass}>Open panel</DialogTrigger>
    <Portal>
      <DialogPositioner className='fixed inset-y-0 right-0 flex items-center p-16'>
        <DialogContent className={contentClass}>
          <DialogTitle>Details</DialogTitle>
          <DialogDescription>Tab leaves; focus moving out closes it.</DialogDescription>
          <DialogClose className={buttonClass}>Close</DialogClose>
        </DialogContent>
      </DialogPositioner>
    </Portal>
  </DialogRoot>
);
