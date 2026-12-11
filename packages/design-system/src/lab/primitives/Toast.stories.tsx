import { type ComponentType, useSyncExternalStore } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createToastStore, type ToastStore } from '@wallarm-org/behaviors';
import {
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProgress,
  ToastRegion,
  ToastRoot,
  ToastTitle,
} from '@wallarm-org/behaviors/react';
import {
  CircleCheck,
  Download,
  LoaderCircle,
  OctagonAlert,
  type SvgIconProps,
  Trash,
  X,
} from '../../icons';
import {
  buttonBasePartRecipe,
  buttonBaseRecipe,
  buttonPartRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  toastRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Toast',
  component: ToastRegion,
  // The region is fixed to the bottom of the canvas: room for an expanded stack under the buttons.
  parameters: { layout: 'centered', docs: { story: { height: '420px' } } },
} satisfies Meta<typeof ToastRegion>;

export default meta;

// The DS Toast look: `toastRecipe` is the surface. The region and the stack classes copy DS
// `Toaster`, which has them inline: they read the stack variables the region writes on each toast.
const region = 'flex flex-col gap-12 p-24 max-w-[560px] mx-auto !z-(--toast-z-index)';
const stack = cn(
  '[translate:var(--x)_var(--y)] scale-[var(--scale)] z-[var(--z-index)] h-[var(--height)] opacity-[var(--opacity)] [will-change:translate,opacity,scale]',
  '[transition-property:translate,scale,opacity,height,box-shadow] [transition-timing-function:ease] [transition-duration:300ms]',
  'data-[state=closed]:[transition-property:translate,scale,opacity] data-[state=closed]:[transition-duration:150ms]',
  // The toasts behind the front one are washed out until the stack expands.
  'after:content-[""] after:absolute after:inset-0 after:rounded-[inherit] after:pointer-events-none after:z-[1] after:opacity-0 after:[transition:opacity_300ms_ease]',
  '[&:not([data-first]):not([data-stack])]:after:[background:--alpha(var(--color-white)/50%)] [&:not([data-first]):not([data-stack])]:after:opacity-100',
  '[&:nth-child(2):not([data-stack])]:after:[background:--alpha(var(--color-white)/20%)]',
  focusRingClasses,
);
const toastSimple = cn(toastRecipe({ variant: 'simple' }), stack);
const toastExtended = cn(toastRecipe({ variant: 'extended' }), stack);
const row = 'relative z-10 flex w-full gap-8';
const icon = 'flex shrink-0 py-2';
const title = 'text-sm font-medium text-text-primary-alt';
const description = 'text-sm text-text-secondary-alt line-clamp-4';
const close = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral-alt' }),
);
const trigger = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);

// DS `Toast`'s icon per type, with its token color.
const ICONS: Record<string, { Icon: ComponentType<SvgIconProps>; className: string }> = {
  success: { Icon: CircleCheck, className: 'text-component-toast-ic-success' },
  error: { Icon: OctagonAlert, className: 'text-component-toast-ic-destructive' },
  loading: { Icon: LoaderCircle, className: 'animate-spin text-text-primary-alt' },
};

type Content = { title: string; description?: string };

const store = createToastStore<Content>();
let count = 0;

const handleSuccess = () => {
  count += 1;
  store.create({ type: 'success', duration: 5000, content: { title: `Changes saved #${count}` } });
};
const handleError = () => {
  count += 1;
  store.create({
    type: 'error',
    duration: 10000,
    content: {
      title: `Rule not saved #${count}`,
      description: 'The rule could not be saved. Try again.',
    },
  });
};
const handleLoading = () => {
  count += 1;
  store.create({ type: 'loading', duration: Infinity, content: { title: `Saving #${count}…` } });
};
const handleDismissAll = () => store.dismiss();

/** Click Success four times: three toasts stack, and the fourth waits until one leaves. Hover the stack to spread it out and pause every timer. Loading stays until you close it. Focus Dismiss all and press Tab: the newest toast takes focus, and Escape closes it. */
export const Basic: StoryFn<typeof meta> = () => {
  const toasts = useSyncExternalStore(store.subscribe, store.toasts, store.toasts);
  return (
    <div data-testid='toast-demo' className='flex min-h-320 items-start gap-8'>
      <button type='button' className={trigger} onClick={handleSuccess}>
        <CircleCheck />
        Success
      </button>
      <button type='button' className={trigger} onClick={handleError}>
        <OctagonAlert />
        Error
      </button>
      <button type='button' className={trigger} onClick={handleLoading}>
        <LoaderCircle />
        Loading
      </button>
      <button type='button' className={trigger} onClick={handleDismissAll}>
        Dismiss all
      </button>
      <ToastRegion data-testid='toast-region' store={store as ToastStore} className={region}>
        {toasts.map(toast => {
          const type = ICONS[toast.type];
          const extended = Boolean(toast.content.description);
          return (
            <ToastRoot
              key={toast.id}
              value={toast.id}
              data-testid={toast.id}
              className={extended ? toastExtended : toastSimple}
            >
              <div className={cn(row, extended ? 'items-start' : 'items-center')}>
                {type && (
                  <div className={icon}>
                    <type.Icon size='lg' className={type.className} />
                  </div>
                )}
                <div className='flex flex-1 flex-col py-2'>
                  <ToastTitle className={cn(title, extended ? 'line-clamp-2' : 'line-clamp-1')}>
                    {toast.content.title}
                  </ToastTitle>
                  {extended && (
                    <ToastDescription className={description}>
                      {toast.content.description}
                    </ToastDescription>
                  )}
                </div>
                <ToastClose className={close} aria-label='Close'>
                  <X size='md' />
                </ToastClose>
              </div>
            </ToastRoot>
          );
        })}
      </ToastRegion>
    </div>
  );
};

const exportStore = createToastStore<Content>();

const handleStartExport = () => {
  exportStore.create({
    id: 'export',
    type: 'loading',
    duration: Infinity,
    content: { title: 'Exporting the report…' },
  });
};
const handleFinishExport = () => {
  exportStore.update('export', {
    type: 'success',
    duration: 5000,
    content: { title: 'Report exported' },
  });
};

/** Click Start export: a loading toast shows and stays. Click it again: still one toast, as both calls use the id `export`. Click Finish export: the same toast turns into a success and closes after 5 seconds. */
export const UpdateToast: StoryFn<typeof meta> = () => {
  const toasts = useSyncExternalStore(
    exportStore.subscribe,
    exportStore.toasts,
    exportStore.toasts,
  );
  return (
    <div data-testid='toast-update' className='flex min-h-320 items-start gap-8'>
      <button type='button' className={trigger} onClick={handleStartExport}>
        <Download />
        Start export
      </button>
      <button type='button' className={trigger} onClick={handleFinishExport}>
        Finish export
      </button>
      <ToastRegion
        data-testid='toast-update-region'
        store={exportStore as ToastStore}
        className={region}
      >
        {toasts.map(toast => {
          const type = ICONS[toast.type];
          return (
            <ToastRoot
              key={toast.id}
              value={toast.id}
              data-testid={toast.id}
              className={toastSimple}
            >
              <div className={cn(row, 'items-center')}>
                {type && (
                  <div className={icon}>
                    <type.Icon size='lg' className={type.className} />
                  </div>
                )}
                <ToastTitle className={cn(title, 'line-clamp-1 flex-1 py-2')}>
                  {toast.content.title}
                </ToastTitle>
                <ToastClose className={close} aria-label='Close'>
                  <X size='md' />
                </ToastClose>
              </div>
            </ToastRoot>
          );
        })}
      </ToastRegion>
    </div>
  );
};

const undoStore = createToastStore<Content>();
const rules = ['Block admin panel', 'Rate limit login', 'Mask card numbers'];

// DS `Toast`'s bar: the clipped track, and the bar sliding in over `--toast-duration`, paused on
// `[data-paused]`. The region seeks the animation to the timer.
const track = 'absolute inset-0 overflow-hidden rounded-16 pointer-events-none';
const bar =
  'h-full bg-states-primary-alt-default-alt animate-in slide-in-from-start animation-duration-(--toast-duration) ease-linear fill-mode-forwards data-paused:paused';
// The part recipes: a pending Action has `aria-disabled`, which they draw as disabled.
const undo = cn(
  buttonBasePartRecipe({ size: 'small', fullWidth: false }),
  buttonPartRecipe({ variant: 'secondary', color: 'neutral-alt' }),
);

const handleDelete = () => {
  const name = rules[count % rules.length] ?? '';
  count += 1;
  undoStore.create({ type: 'success', duration: 6000, content: { title: `${name} deleted` } });
};
// Takes a second, as a request would: the button is pending and the toast's timer waits.
const handleUndo = () => new Promise(resolve => setTimeout(resolve, 1000));

/** Click Delete rule: a toast with Undo shows, and its bar runs out with the timer. Hover it: the bar stops. Click Undo: the button is pending for a second, the timer waits, then the toast closes. */
export const UndoAction: StoryFn<typeof meta> = () => {
  const toasts = useSyncExternalStore(undoStore.subscribe, undoStore.toasts, undoStore.toasts);
  return (
    <div data-testid='toast-undo' className='flex min-h-320 items-start gap-8'>
      <button type='button' className={trigger} onClick={handleDelete}>
        <Trash />
        Delete rule
      </button>
      <ToastRegion
        data-testid='toast-undo-region'
        store={undoStore as ToastStore}
        className={region}
      >
        {toasts.map(toast => {
          const type = ICONS[toast.type];
          return (
            <ToastRoot
              key={toast.id}
              value={toast.id}
              data-testid={toast.id}
              className={toastSimple}
            >
              <div className={cn(row, 'items-center')}>
                {type && (
                  <div className={icon}>
                    <type.Icon size='lg' className={type.className} />
                  </div>
                )}
                <ToastTitle className={cn(title, 'line-clamp-1 flex-1 py-2')}>
                  {toast.content.title}
                </ToastTitle>
                <ToastAction className={undo} onAction={handleUndo}>
                  Undo
                </ToastAction>
                <ToastClose className={close} aria-label='Close'>
                  <X size='md' />
                </ToastClose>
              </div>
              <div className={track}>
                <ToastProgress className={bar} />
              </div>
            </ToastRoot>
          );
        })}
      </ToastRegion>
    </div>
  );
};
