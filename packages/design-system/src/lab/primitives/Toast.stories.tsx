import { useSyncExternalStore } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createToastStore, type ToastStore } from '@wallarm-org/behaviors';
import {
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastRoot,
  ToastTitle,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Toast',
  component: ToastRegion,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "Unstyled toast region on the behaviors kernel, over a `ToastStore`. The region writes Zag's stack variables (`--y`, `--scale`, `--z-index`, `--height`, `--opacity`, …) on each toast; the styles below read them. Hover or focus expands the stack and pauses every timer, leaving resumes with the time left, and a hidden page pauses too. Alt+T focuses the region, Escape on a toast dismisses it, and only the first 3 toasts show: later ones wait with their timers stopped. The region is a persistent layer, so pressing a toast closes no open popover. Utility classes are only for readability.",
      },
    },
  },
} satisfies Meta<typeof ToastRegion>;

export default meta;

type Content = { title: string; description?: string };

const store = createToastStore<Content>();
let count = 0;

const buttonClass =
  'rounded-8 border border-border-primary px-12 py-6 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const regionClass = 'w-360 p-24';
const toastClass =
  'flex w-full items-start gap-8 rounded-8 border border-border-primary bg-bg-surface-2 p-12 shadow-md [translate:var(--x)_var(--y)] scale-[var(--scale)] z-[var(--z-index)] h-[var(--height)] opacity-[var(--opacity)] [transition-property:translate,scale,opacity,height] duration-300 data-[state=closed]:duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';

const create = (type: string, title: string, description?: string) => {
  count += 1;
  store.create({ type, duration: 5000, content: { title: `${title} ${count}`, description } });
};
const handleSuccess = () => create('success', 'Saved');
const handleError = () => create('error', 'Failed', 'The rule could not be saved. Try again.');
const handleLoading = () => {
  count += 1;
  store.create({ type: 'loading', duration: Infinity, content: { title: `Saving ${count}…` } });
};
const handleDismissAll = () => store.dismiss();

export const Basic: StoryFn<typeof meta> = () => {
  const toasts = useSyncExternalStore(store.subscribe, store.toasts, store.toasts);
  return (
    <div className='flex gap-8'>
      <button type='button' className={buttonClass} onClick={handleSuccess}>
        Success
      </button>
      <button type='button' className={buttonClass} onClick={handleError}>
        Error
      </button>
      <button type='button' className={buttonClass} onClick={handleLoading}>
        Loading
      </button>
      <button type='button' className={buttonClass} onClick={handleDismissAll}>
        Dismiss all
      </button>
      <ToastRegion data-testid='toast-region' store={store as ToastStore} className={regionClass}>
        {toasts.map(toast => (
          <ToastRoot key={toast.id} value={toast.id} data-testid={toast.id} className={toastClass}>
            <div className='flex flex-1 flex-col gap-4'>
              <ToastTitle className='text-sm font-medium'>
                {toast.type}: {toast.content.title}
              </ToastTitle>
              {toast.content.description && (
                <ToastDescription className='text-sm'>{toast.content.description}</ToastDescription>
              )}
            </div>
            <ToastClose className={buttonClass} aria-label='Close'>
              ×
            </ToastClose>
          </ToastRoot>
        ))}
      </ToastRegion>
    </div>
  );
};
