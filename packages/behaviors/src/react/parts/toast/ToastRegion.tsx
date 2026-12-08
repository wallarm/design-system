import { createContext, type ReactElement, type ReactNode, useContext } from 'react';
import {
  type ToastActionProps as ToastActionInputs,
  toastRegion,
} from '../../../primitives/toast/toastRegionPrimitive';
import { createParts, type PartProps } from '../../createParts';

const parts = createParts(toastRegion, {
  root: { as: 'div', slot: 'toast-region' },
  toast: { as: 'div', slot: 'toast' },
  title: 'div',
  description: 'div',
  close: 'button',
  action: 'button',
  progress: 'div',
});

// The enclosing toast's id, for its title, description, close, action and progress.
const ToastIdContext = createContext<string | undefined>(undefined);

type Inner = (props: Record<string, unknown>) => ReactElement;
const InnerToast = parts.Toast as unknown as Inner;
const InnerTitle = parts.Title as unknown as Inner;
const InnerDescription = parts.Description as unknown as Inner;
const InnerClose = parts.Close as unknown as Inner;
const InnerAction = parts.Action as unknown as Inner;
const InnerProgress = parts.Progress as unknown as Inner;

/** @experimental */
export type ToastRootProps = PartProps<'div', { value: string; closable?: boolean }>;
/** @experimental */
export type ToastPartProps = PartProps<'div'>;
/** @experimental */
export type ToastCloseProps = PartProps<'button'>;
/** @experimental */
export type ToastActionProps = PartProps<'button', Omit<ToastActionInputs, 'value'>>;

/**
 * One toast (`value` = its id), with Zag's two ghost elements around its children.
 * @stable
 */
export function ToastRoot({ children, ...props }: ToastRootProps) {
  return (
    <ToastIdContext value={props.value}>
      <InnerToast {...props}>
        <div data-ghost='before' />
        {children as ReactNode}
        <div data-ghost='after' />
      </InnerToast>
    </ToastIdContext>
  );
}
ToastRoot.displayName = 'ToastRoot';

/** @stable */
export function ToastTitle(props: ToastPartProps) {
  return <InnerTitle {...props} value={useContext(ToastIdContext)} />;
}
ToastTitle.displayName = 'ToastTitle';

/** @stable */
export function ToastDescription(props: ToastPartProps) {
  return <InnerDescription {...props} value={useContext(ToastIdContext)} />;
}
ToastDescription.displayName = 'ToastDescription';

/** @stable */
export function ToastClose(props: ToastCloseProps) {
  return <InnerClose {...props} value={useContext(ToastIdContext)} />;
}
ToastClose.displayName = 'ToastClose';

/**
 * Unstyled toast region parts on the behaviors kernel; published from `./react`. `ToastRegion`
 * takes the store and renders one `ToastRoot` per toast from `useToastRegionState`.
 * @stable
 */
export const ToastRegion = parts.Root;
/**
 * `select(state, api)` of the enclosing ToastRegion (`toasts`, `expanded`, `paused`).
 * @stable
 */
export const useToastRegionState = parts.useRoot;

/**
 * A button that runs `onAction`, then dismisses its toast (`dismiss={false}` keeps it). While the
 * Promise `onAction` returns runs, it has `data-pending`, `aria-busy` and `aria-disabled`, and its
 * toast's timer waits.
 * @experimental
 */
export function ToastAction(props: ToastActionProps) {
  return <InnerAction {...props} value={useContext(ToastIdContext)} />;
}
ToastAction.displayName = 'ToastAction';

/**
 * A bar that runs out with its toast's timer, rendered only for a toast that closes on its own.
 * Style it with a CSS animation lasting `var(--toast-duration)`, paused on `[data-paused]`: the
 * region seeks the animation to the timer on mount and on each restart. `aria-hidden`.
 * @experimental
 */
export function ToastProgress(props: ToastPartProps) {
  return <InnerProgress {...props} value={useContext(ToastIdContext)} />;
}
ToastProgress.displayName = 'ToastProgress';
