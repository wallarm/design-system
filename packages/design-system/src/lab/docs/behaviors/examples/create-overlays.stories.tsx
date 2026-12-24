import { useState, useSyncExternalStore } from 'react';

import {
  confirm,
  confirmQuestion,
  defaultToastDuration,
  type HostedConfirm,
  overlays,
  sharedToastStore,
} from '@wallarm-org/behaviors';
import {
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
  OverlayHost,
  Portal,
  ToastClose,
  ToastRegion,
  ToastRoot,
  ToastTitle,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { X } from '../../../../icons';
import {
  backdropClasses,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  dialogPanelClasses,
  dialogPositionerClasses,
  drawerPanelRecipe,
  drawerPositionerRecipe,
  focusRingClasses,
  toastRecipe,
} from '../../../../recipes';

// The examples of the "createOverlays" page: `confirm()` and the shared toast store, both opened
// from plain code into the shared `overlays` registry, rendered by `OverlayHost` and `ToastRegion`.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Popups and layers/createOverlays',
  component: OverlayHost,
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'centered', docs: { story: { height: '360px' } } },
} satisfies Meta<typeof OverlayHost>;

export default meta;

const large = { size: 'large', fullWidth: false } as const;
const trigger = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const cancel = cn(buttonBaseRecipe(large), buttonRecipe({ variant: 'ghost', color: 'neutral' }));
const agree = {
  default: cn(buttonBaseRecipe(large), buttonRecipe({ variant: 'primary', color: 'brand' })),
  destructive: cn(
    buttonBaseRecipe(large),
    buttonRecipe({ variant: 'primary', color: 'destructive' }),
  ),
};
// The DS Dialog look, as on the Dialog page.
const positioner = cn(drawerPositionerRecipe({ isResizing: false }), dialogPositionerClasses);
const panel = cn(drawerPanelRecipe({ isResizing: false }), dialogPanelClasses, 'w-400');
const header = 'flex flex-col px-24 pt-20 pb-16';
const title = 'font-sans-display text-lg leading-28 font-medium text-text-primary';
const description = 'text-sm text-text-secondary';
const footer = 'flex items-center justify-end gap-8 px-24 py-16';
// The DS Toast look, as on the Toast page: `toastRecipe` and the DS Toaster's stack classes.
const region = 'flex flex-col gap-12 p-24 max-w-[560px] mx-auto !z-(--toast-z-index)';
const toast = cn(
  toastRecipe({ variant: 'simple' }),
  'z-[var(--z-index)] h-[var(--height)] [translate:var(--x)_var(--y)] scale-[var(--scale)] opacity-[var(--opacity)] [will-change:translate,opacity,scale]',
  '[transition-property:translate,scale,opacity,height,box-shadow] [transition-duration:300ms] [transition-timing-function:ease]',
  'data-[state=closed]:[transition-property:translate,scale,opacity] data-[state=closed]:[transition-duration:150ms]',
  focusRingClasses,
);
const toastTitle = 'flex-1 text-sm font-medium text-text-primary-alt line-clamp-1';
const toastClose = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral-alt' }),
);
// Wide enough for the toast: in the docs, the fixed region is laid out inside the story's box.
const stage = 'flex min-h-200 w-[560px] max-w-full flex-col items-center gap-16';
const readout = 'flex flex-col items-center gap-4 text-sm text-text-primary';
const label = 'text-xs text-text-secondary';

const readEntries = () =>
  overlays
    .entries()
    .map(entry => entry.id)
    .join(', ') || 'none';

/**
 * How `OverlayHost` renders each `confirm()` question: an alert dialog on `entry.controller`,
 * styled with the DS recipes. The agreeing Close has `value="confirm"` and carries
 * `requiresHuman` as `data-agent-human`.
 */
function ConfirmDialog({ entry }: { entry: HostedConfirm }) {
  const question = confirmQuestion(entry.payload);
  const agreeClass = agree[question.tone ?? 'default'];
  const handleOpenChangeComplete = (open: boolean) => {
    if (!open) entry.done();
  };
  return (
    <DialogRoot
      controller={entry.controller}
      role='alertdialog'
      onOpenChangeComplete={handleOpenChangeComplete}
    >
      <Portal>
        <DialogBackdrop className={backdropClasses} />
        <DialogPositioner className={positioner}>
          <DialogContent className={panel} data-testid='create-overlays-question'>
            <div className={header}>
              <DialogTitle className={title}>{question.title}</DialogTitle>
              {question.description && (
                <DialogDescription className={description}>
                  {question.description}
                </DialogDescription>
              )}
            </div>
            <div className={footer}>
              <DialogClose className={cancel}>{question.cancelLabel ?? 'Cancel'}</DialogClose>
              <DialogClose
                value='confirm'
                className={agreeClass}
                data-agent-human={question.requiresHuman ? question.title : undefined}
              >
                {question.confirmLabel ?? 'Continue'}
              </DialogClose>
            </div>
          </DialogContent>
        </DialogPositioner>
      </Portal>
    </DialogRoot>
  );
}

/** Press Delete rule: an alert dialog asks, and the registry lists `confirm-…`. Press Delete: the answer reads Deleted. Press it again and press Escape or Cancel: the answer reads Kept. A click on the backdrop answers nothing. */
export const Confirm: StoryFn<typeof meta> = () => {
  const [answer, setAnswer] = useState('none yet');
  const entries = useSyncExternalStore(overlays.subscribe, readEntries, readEntries);
  const handleDelete = async () => {
    setAnswer('waiting…');
    const yes = await confirm({
      title: 'Delete rule?',
      description: "Requests it blocked will pass. This can't be undone.",
      confirmLabel: 'Delete',
      tone: 'destructive',
    });
    setAnswer(yes ? 'Deleted' : 'Kept');
  };
  return (
    <div className={stage} data-testid='create-overlays-confirm'>
      <button type='button' className={trigger} onClick={handleDelete}>
        Delete rule
      </button>
      <div className={readout} aria-live='polite'>
        <span className={label}>await confirm()</span>
        <span>{answer}</span>
        <span className={label}>overlays.entries()</span>
        <span>{entries}</span>
      </div>
      <OverlayHost confirm={ConfirmDialog} />
    </div>
  );
};

const toasts = sharedToastStore();
// Any copy of the package writes to the shared store, so a toast's content is read with a check.
const titleOf = (content: unknown) =>
  typeof content === 'object' &&
  content !== null &&
  'title' in content &&
  typeof content.title === 'string'
    ? content.title
    : '';
let published = 0;

// Plain code: no React. It shows a loading toast, then turns it into a success.
async function publishRules() {
  published += 1;
  const id = toasts.create({
    type: 'loading',
    duration: Infinity,
    content: { title: `Publishing rules #${published}…` },
  });
  await new Promise(resolve => setTimeout(resolve, 1500));
  toasts.update(id, {
    type: 'success',
    duration: defaultToastDuration('success'),
    content: { title: `Rules #${published} published` },
  });
}

/** Press Publish: a Publishing toast appears, and the registry lists `toaster-…`. After 1.5 seconds the same toast reads Published, then leaves 2 seconds later. Press Publish twice: two toasts stack. */
export const ToastFromCode: StoryFn<typeof meta> = () => {
  const list = useSyncExternalStore(toasts.subscribe, toasts.toasts, toasts.toasts);
  const entries = useSyncExternalStore(overlays.subscribe, readEntries, readEntries);
  const handlePublish = () => {
    void publishRules();
  };
  return (
    <div className={stage} data-testid='create-overlays-toast'>
      <button type='button' className={trigger} onClick={handlePublish}>
        Publish
      </button>
      <div className={readout} aria-live='polite'>
        <span className={label}>overlays.entries()</span>
        <span>{entries}</span>
      </div>
      <ToastRegion store={toasts} className={region}>
        {list.map(item => (
          <ToastRoot key={item.id} value={item.id} className={toast}>
            <ToastTitle className={toastTitle}>{titleOf(item.content)}</ToastTitle>
            <ToastClose className={toastClose} aria-label='Close'>
              <X size='md' />
            </ToastClose>
          </ToastRoot>
        ))}
      </ToastRegion>
    </div>
  );
};
