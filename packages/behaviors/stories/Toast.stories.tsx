import { type FC, useSyncExternalStore } from 'react';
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
  type IconProps,
  LoaderCircle,
  OctagonAlert,
  Trash,
  X,
} from './icons';

const meta = {
  title: 'Behaviors/Primitives/Toast',
  component: ToastRegion,
  // The region is fixed to the bottom of the canvas: room for an expanded stack under the buttons.
  parameters: { layout: 'centered', docs: { story: { height: '420px' } } },
} satisfies Meta<typeof ToastRegion>;

export default meta;

// The icon of each type; the theme colors it by the toast's `data-type`.
const ICONS: Record<string, FC<IconProps>> = {
  success: CircleCheck,
  error: OctagonAlert,
  loading: LoaderCircle,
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

/** Click Success four times: three toasts stack, and the fourth waits until one leaves. Hover the stack to spread it out and pause every timer. Error adds a description; Loading stays until you close it. Focus Dismiss all and press Tab: the newest toast takes focus, and Escape closes it. Alt+T moves focus to the region from anywhere. */
export const Basic: StoryFn<typeof meta> = () => {
  const toasts = useSyncExternalStore(store.subscribe, store.toasts, store.toasts);
  return (
    <div data-testid='toast-demo'>
      <button type='button' onClick={handleSuccess}>
        <CircleCheck />
        Success
      </button>
      <button type='button' onClick={handleError}>
        <OctagonAlert />
        Error
      </button>
      <button type='button' onClick={handleLoading}>
        <LoaderCircle />
        Loading
      </button>
      <button type='button' onClick={handleDismissAll}>
        Dismiss all
      </button>
      <ToastRegion data-testid='toast-region' store={store as ToastStore}>
        {toasts.map(toast => {
          const Icon = ICONS[toast.type];
          return (
            <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id}>
              {Icon && <Icon />}
              <ToastTitle>{toast.content.title}</ToastTitle>
              {toast.content.description && (
                <ToastDescription>{toast.content.description}</ToastDescription>
              )}
              <ToastClose aria-label='Close'>
                <X />
              </ToastClose>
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
    <div data-testid='toast-update'>
      <button type='button' onClick={handleStartExport}>
        <Download />
        Start export
      </button>
      <button type='button' onClick={handleFinishExport}>
        Finish export
      </button>
      <ToastRegion
        data-testid='toast-update-region'
        store={exportStore as ToastStore}
        label='Exports'
      >
        {toasts.map(toast => {
          const Icon = ICONS[toast.type];
          return (
            <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id}>
              {Icon && <Icon />}
              <ToastTitle>{toast.content.title}</ToastTitle>
              <ToastClose aria-label='Close'>
                <X />
              </ToastClose>
            </ToastRoot>
          );
        })}
      </ToastRegion>
    </div>
  );
};

const undoStore = createToastStore<Content>();
const rules = ['Block admin panel', 'Rate limit login', 'Mask card numbers'];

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
    <div data-testid='toast-undo'>
      <button type='button' onClick={handleDelete}>
        <Trash />
        Delete rule
      </button>
      <ToastRegion
        data-testid='toast-undo-region'
        store={undoStore as ToastStore}
        label='Deleted rules'
      >
        {toasts.map(toast => (
          <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id}>
            <CircleCheck />
            <ToastTitle>{toast.content.title}</ToastTitle>
            <ToastAction onAction={handleUndo}>Undo</ToastAction>
            <ToastClose aria-label='Close'>
              <X />
            </ToastClose>
            <ToastProgress />
          </ToastRoot>
        ))}
      </ToastRegion>
    </div>
  );
};

const busyStore = createToastStore<Content>();

const handleSync = () => {
  count += 1;
  busyStore.create({
    duration: 4000,
    content: {
      title: `Sync #${count} started`,
      description: 'Escape leaves it; it closes itself.',
    },
  });
};

/** `max={5}` and `gap={4}`: click Sync up to five times and five toasts show at once, 4px apart when the stack spreads out. Each is `closable={false}`: it has no close button, Escape on it does nothing, and it closes when its 4 second timer ends. */
export const NotClosable: StoryFn<typeof meta> = () => {
  const toasts = useSyncExternalStore(busyStore.subscribe, busyStore.toasts, busyStore.toasts);
  return (
    <div data-testid='toast-busy'>
      <button type='button' onClick={handleSync}>
        Sync
      </button>
      <ToastRegion
        data-testid='toast-busy-region'
        store={busyStore as ToastStore}
        max={5}
        gap={4}
        label='Sync status'
      >
        {toasts.map(toast => (
          <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id} closable={false}>
            <ToastTitle>{toast.content.title}</ToastTitle>
            <ToastDescription>{toast.content.description}</ToastDescription>
          </ToastRoot>
        ))}
      </ToastRegion>
    </div>
  );
};

const pauseStore = createToastStore<Content>();

const handleNotify = () => {
  count += 1;
  pauseStore.create({
    type: 'success',
    duration: 3000,
    content: {
      title: `Report #${count} ready`,
      description: 'Hovering keeps it moving; switching windows holds it.',
    },
  });
};

/** `pauseOnHover={false}` and `pauseOnWindowBlur`: click Notify, then hover the toast. The stack spreads out, but the bar keeps running and the toast closes after 3 seconds. Switch to another window instead: the timer waits until you come back. Tab into the toast: keyboard focus still pauses it. */
export const PauseOptions: StoryFn<typeof meta> = () => {
  const toasts = useSyncExternalStore(pauseStore.subscribe, pauseStore.toasts, pauseStore.toasts);
  return (
    <div data-testid='toast-pause'>
      <button type='button' onClick={handleNotify}>
        Notify
      </button>
      <ToastRegion
        data-testid='toast-pause-region'
        store={pauseStore as ToastStore}
        label='Reports'
        pauseOnHover={false}
        pauseOnWindowBlur
      >
        {toasts.map(toast => (
          <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id}>
            <CircleCheck />
            <ToastTitle>{toast.content.title}</ToastTitle>
            <ToastDescription>{toast.content.description}</ToastDescription>
            <ToastClose aria-label='Close'>
              <X />
            </ToastClose>
            <ToastProgress />
          </ToastRoot>
        ))}
      </ToastRegion>
    </div>
  );
};
