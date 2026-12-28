import {
  definePrimitive,
  inertOutside,
  lockScroll,
  measureScrollerEarly,
} from '@wallarm-org/behaviors';
import { createParts, Portal } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  dialogPanelClasses,
  dialogPositionerClasses,
  drawerPanelRecipe,
  drawerPositionerRecipe,
} from '../../../../recipes';

// The primitive of the "lockScroll" page, as the page writes it: a modal that locks the page's
// scroll and makes the rest of the page inert while it's open.

interface ModalState {
  open: boolean;
}

const modal = definePrimitive({
  name: 'modal',
  state: (): ModalState => ({ open: false }),
  api: ctx => {
    let trigger: HTMLElement | null = null;
    return {
      setOpen(open: boolean) {
        // Read the scrollbar now, while layout is clean. The lock in this task uses the reading.
        if (open) measureScrollerEarly(document);
        ctx.store.set({ open });
      },
      bindTrigger(el: HTMLElement) {
        trigger = el;
        return () => {
          trigger = null;
        };
      },
      bindContent(el: HTMLElement) {
        const unlock = lockScroll(el.ownerDocument, el);
        const inert = inertOutside([el]);
        el.focus();
        return () => {
          inert();
          unlock();
          // Return focus is the caller's job.
          trigger?.focus();
        };
      },
    };
  },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button', 'aria-haspopup': 'dialog' }),
      press: ctx => ctx.api.setOpen(true),
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    backdrop: {
      present: state => state.open,
      attrs: () => ({ 'data-state': 'open' }),
    },
    positioner: { present: state => state.open },
    content: {
      role: 'dialog',
      present: state => state.open,
      attrs: (_state, view) => ({
        tabIndex: -1,
        'aria-modal': true,
        'aria-labelledby': view.id('title'),
      }),
      on: {
        keydown: (event, ctx) => {
          // A nested modal's Escape bubbles here through the portal: take it once.
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          event.preventDefault();
          ctx.api.setOpen(false);
        },
      },
      bind: (el, ctx) => ctx.api.bindContent(el),
    },
    title: { attrs: (_state, view) => ({ id: view.id('title') }) },
    close: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.api.setOpen(false),
    },
  },
});

const Modal = createParts(modal, {
  root: 'div',
  trigger: 'button',
  backdrop: 'div',
  positioner: 'div',
  content: 'div',
  title: 'h2',
  close: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Popups and layers/lockScroll',
  component: Modal.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Modal.Root>;

export default meta;

const button = (variant: 'outline' | 'ghost' | 'primary', color: 'neutral' | 'destructive') =>
  cn(
    buttonBaseRecipe({ size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
    buttonRecipe({ variant, color }),
  );
const outline = button('outline', 'neutral');
const ghost = button('ghost', 'neutral');
const destructive = button('primary', 'destructive');
const row = 'flex items-center gap-8';
const positioner = cn(drawerPositionerRecipe({ isResizing: false }), dialogPositionerClasses);
const panel = cn(drawerPanelRecipe({ isResizing: false }), dialogPanelClasses, 'w-400');
const header = 'px-24 pt-20 pb-16';
const title = 'font-sans-display text-lg leading-28 font-medium text-text-primary';
const body = 'flex max-h-160 flex-col gap-8 overflow-auto px-24 py-8 text-sm text-text-secondary';
const footer = 'flex items-center justify-end gap-8 px-24 py-16';

const endpoints = Array.from({ length: 12 }, (_, i) => `/billing/v1/invoices/${i + 1}`);

/** Press Delete project: the modal opens and focus moves into it. Scroll the page with the wheel: it stays put. With a classic scrollbar, its room is kept, so nothing shifts. Scroll the list of endpoints: it scrolls. Press Tab: focus goes through the list, Cancel and Delete, never to Page action. A press on the backdrop does nothing. Press Escape or Cancel: the modal closes, the page scrolls again and focus goes back to Delete project. */
export const DeleteProject: StoryFn<typeof meta> = () => (
  <Modal.Root className={row} data-testid='modal-delete'>
    <Modal.Trigger className={outline}>Delete project</Modal.Trigger>
    <button type='button' className={ghost}>
      Page action
    </button>
    <Portal>
      <Modal.Backdrop className={backdropClasses} />
      <Modal.Positioner className={positioner}>
        <Modal.Content className={panel}>
          <div className={header}>
            <Modal.Title className={title}>Delete Billing API?</Modal.Title>
          </div>
          <ul className={body}>
            {endpoints.map(endpoint => (
              <li key={endpoint}>{endpoint}</li>
            ))}
          </ul>
          <div className={footer}>
            <Modal.Close className={ghost}>Cancel</Modal.Close>
            <Modal.Close className={destructive}>Delete</Modal.Close>
          </div>
        </Modal.Content>
      </Modal.Positioner>
    </Portal>
  </Modal.Root>
);

/** Press Delete project, then Review endpoints: a second modal opens over the first, and the first goes inert too. Press Escape: the second closes, the first works again, and the page is still locked. Press Escape again: the page scrolls. */
export const StackedModals: StoryFn<typeof meta> = () => (
  <Modal.Root data-testid='modal-stacked'>
    <Modal.Trigger className={outline}>Delete project</Modal.Trigger>
    <Portal>
      <Modal.Backdrop className={backdropClasses} />
      <Modal.Positioner className={positioner}>
        <Modal.Content className={panel}>
          <div className={header}>
            <Modal.Title className={title}>Delete Billing API?</Modal.Title>
          </div>
          <div className={footer}>
            <Modal.Root>
              <Modal.Trigger className={ghost}>Review endpoints</Modal.Trigger>
              <Portal>
                <Modal.Backdrop className={backdropClasses} />
                <Modal.Positioner className={positioner}>
                  <Modal.Content className={panel}>
                    <div className={header}>
                      <Modal.Title className={title}>Endpoints</Modal.Title>
                    </div>
                    <ul className={body}>
                      {endpoints.map(endpoint => (
                        <li key={endpoint}>{endpoint}</li>
                      ))}
                    </ul>
                    <div className={footer}>
                      <Modal.Close className={ghost}>Done</Modal.Close>
                    </div>
                  </Modal.Content>
                </Modal.Positioner>
              </Portal>
            </Modal.Root>
            <Modal.Close className={destructive}>Delete</Modal.Close>
          </div>
        </Modal.Content>
      </Modal.Positioner>
    </Portal>
  </Modal.Root>
);
