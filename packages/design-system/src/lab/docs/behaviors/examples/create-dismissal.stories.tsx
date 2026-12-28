import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createDismissal,
  type DismissAttemptDetails,
  type DismissAttemptReason,
  definePrimitive,
  type LayerDismissReason,
  pushLayer,
  trapFocus,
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
  fieldLabelClasses,
  inputRecipe,
} from '../../../../recipes';

// The primitive of the "createDismissal" page, as the page writes it: a modal dialog whose
// Escape, outside presses and agent closes ask createDismissal first.

type EditDialogReason = LayerDismissReason | 'imperative' | 'trigger-press' | 'close-press';

interface EditDialogOptions {
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<EditDialogReason>) => void;
  dismissible?: boolean;
  onDismissAttempt?: (details: DismissAttemptDetails) => void;
}

const editDialog = definePrimitive({
  name: 'edit-dialog',
  state: (options: EditDialogOptions) => ({ open: options.defaultOpen ?? false }),
  options: { open: 'boolean', dismissible: 'boolean', onDismissAttempt: 'callback' },
  api: ctx => {
    const change = createChange(ctx);
    const dismissal = createDismissal(ctx.options);
    let trigger: HTMLElement | null = null;
    const setOpen = (open: boolean, reason: EditDialogReason = 'imperative', event?: Event) =>
      change('open', open, { reason, event });
    return {
      setOpen,
      // A person's close from code, like an agent's: `dismissible: false` refuses it.
      dismiss: (event?: Event) =>
        (!ctx.store.get().open || dismissal.allows('imperative', event)) && setOpen(false),
      bindTrigger: (el: HTMLElement) => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindContent: (el: HTMLElement) => {
        const layer = pushLayer({
          preset: 'dialog',
          owner: 'edit-dialog',
          element: el,
          modal: () => true,
          inside: () => (trigger ? [trigger] : []),
          onDismiss: (reason, event) => {
            if (dismissal.allows(reason, event)) setOpen(false, reason, event);
          },
        });
        const untrap = trapFocus(() => [el]);
        return () => {
          untrap();
          layer.remove();
          trigger?.focus();
        };
      },
    };
  },
  agent: {
    actions: { setOpen: (api, open: boolean) => (open ? api.setOpen(true) : api.dismiss()) },
  },
  slots: {
    root: {},
    trigger: {
      attrs: state => ({
        type: 'button',
        'aria-haspopup': 'dialog',
        'aria-expanded': state.open,
      }),
      press: (ctx, event) => ctx.api.setOpen(true, 'trigger-press', event),
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    backdrop: { present: state => state.open },
    positioner: { present: state => state.open },
    content: {
      role: 'dialog',
      present: state => state.open,
      attrs: () => ({ 'aria-modal': true, tabIndex: -1 }),
      bind: (el, ctx) => ctx.api.bindContent(el),
    },
    close: {
      attrs: () => ({ type: 'button' }),
      press: (ctx, event) => ctx.api.setOpen(false, 'close-press', event),
    },
  },
});

const EditDialog = createParts(editDialog, {
  root: 'div',
  trigger: 'button',
  backdrop: 'div',
  positioner: 'div',
  content: 'div',
  close: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Popups and layers/createDismissal',
  component: EditDialog.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof EditDialog.Root>;

export default meta;

// The DS Dialog look, as the Dialog primitive's stories build it.
const trigger = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const positioner = cn(drawerPositionerRecipe({ isResizing: false }), dialogPositionerClasses);
const panel = cn(drawerPanelRecipe({ isResizing: false }), dialogPanelClasses, 'w-400');
const header = 'flex flex-col px-24 pt-20 pb-16';
const title = 'font-sans-display text-lg leading-28 font-medium text-text-primary';
const description = 'text-sm text-text-secondary';
const body = 'flex flex-col gap-8 px-24 py-8';
const footer = 'flex items-center justify-end gap-8 px-24 py-16';
const secondary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const primary = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const field = inputRecipe({ error: false, size: 'default' });
const label = cn(fieldLabelClasses, 'w-full flex-col gap-6');
const alert = 'text-sm text-text-danger';

/** Click Edit rule, then click the backdrop: the form is clean, so it closes. Open it again, type in Name, then click the backdrop or press Escape: it stays open and asks you to save or discard. Tab stays inside while it is open. Discard and Save always close it, and focus returns to Edit rule. */
export const DirtyForm: StoryFn<typeof meta> = () => {
  const [dirty, setDirty] = useState(false);
  const [refused, setRefused] = useState<DismissAttemptReason | null>(null);

  const handleInput = () => setDirty(true);
  const handleDismissAttempt = (details: DismissAttemptDetails) => setRefused(details.reason);
  const handleOpenChange = () => {
    setDirty(false);
    setRefused(null);
  };

  return (
    <EditDialog.Root
      data-testid='edit-dialog'
      dismissible={!dirty}
      onDismissAttempt={handleDismissAttempt}
      onOpenChange={handleOpenChange}
    >
      <EditDialog.Trigger className={trigger}>Edit rule</EditDialog.Trigger>
      <Portal>
        <EditDialog.Backdrop className={backdropClasses} />
        <EditDialog.Positioner className={positioner}>
          <EditDialog.Content aria-labelledby='edit-rule-title' className={panel}>
            <div className={header}>
              <h2 id='edit-rule-title' className={title}>
                Edit rule
              </h2>
              <p className={description}>
                {dirty ? 'Unsaved changes: only Save or Discard close it.' : 'No changes yet.'}
              </p>
            </div>
            <div className={body}>
              <label className={label}>
                Name
                <input className={field} defaultValue='Block scanners' onInput={handleInput} />
              </label>
              {refused && (
                <p role='alert' className={alert} data-testid='edit-dialog-refused'>
                  Refused {refused}. Save your changes, or discard them.
                </p>
              )}
            </div>
            <div className={footer}>
              <EditDialog.Close className={secondary}>Discard</EditDialog.Close>
              <EditDialog.Close className={primary}>Save</EditDialog.Close>
            </div>
          </EditDialog.Content>
        </EditDialog.Positioner>
      </Portal>
    </EditDialog.Root>
  );
};
