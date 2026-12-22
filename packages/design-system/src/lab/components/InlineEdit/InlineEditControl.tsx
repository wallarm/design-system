import type {
  FC,
  FocusEvent,
  HTMLAttributes,
  KeyboardEvent,
  MutableRefObject,
  ReactNode,
  Ref,
} from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { InlineEditActions } from './InlineEditActions';
import {
  type InlineEditContextValue,
  type InlineEditSubmitMode,
  useInlineEdit,
} from './InlineEditContext';

// `:not([tabindex="-1"])` must qualify every clause individually, not just
// the generic `[tabindex]` catch-all — Ark UI's Select renders a hidden,
// `aria-hidden`, `tabindex="-1"` native `<select>` mirror (for native form
// submission) that sits earlier in DOM order than the real trigger button.
// An unqualified bare `select` clause matches it first, silently focusing
// an invisible element instead of the actual editor.
const FOCUSABLE_SELECTOR =
  'input:not([tabindex="-1"]), textarea:not([tabindex="-1"]), select:not([tabindex="-1"]), button:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

// InlineEditSelect opens via `defaultOpen`, which initializes Ark's Select
// machine directly in the `open` state rather than transitioning into it —
// so `setInitialFocus` (a transition action, tied to events like
// TRIGGER.CLICK) never runs, and nothing ever focuses the listbox on its
// own. Left to FOCUSABLE_SELECTOR, focus lands on the trigger button
// instead (earlier in DOM order) — which silently breaks Arrow-key
// navigation, since the trigger's own key handler always sends
// TRIGGER.ARROW_DOWN, and the machine's `open` state has no transition for
// that event, only for CONTENT.ARROW_DOWN (dispatched by the listbox's own
// handler). SelectContent renders through a portal (verified: not a DOM
// descendant of this component at all, floating content typically mounts
// under <body>), so it can't be found by scoping a querySelector to this
// component's own subtree — resolve it via the trigger's `aria-controls`,
// the same id/aria-controls pairing screen readers rely on.
function findOpenListbox(focusable: HTMLElement): HTMLElement | null {
  const controlsId = focusable.getAttribute('aria-controls');
  if (!controlsId) return null;
  const controlled = document.getElementById(controlsId);
  // The lab Select's popup holds its listbox (the kernel's List) beside a header and a footer;
  // on the first render the popup still names itself the listbox.
  const inner = controlled?.querySelector<HTMLElement>('[role=listbox]');
  return inner ?? (controlled?.getAttribute('role') === 'listbox' ? controlled : null);
}

/**
 * Lab only: DS's Ark selectors for the lab markup — the kernel Select's trigger `data-slot` and
 * the lab NumberInput's input (`data-slot=number-input-input`, no Ark `data-scope`).
 */
export const LAB_CONTROL_CLASSES =
  '[&_[data-slot=select-trigger]]:px-6 [&_div[data-slot=select-trigger]:has([data-slot=overflow-list])]:pl-0 [&_[data-slot=number-input-input]]:px-6';

export interface InlineEditControlProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  ref?: Ref<HTMLDivElement>;
  /**
   * Explicit submit mode for this editor session, over the editors' and the root's (the escape
   * hatch for custom editors that cannot call useInlineEditSubmitMode).
   */
  submitMode?: InlineEditSubmitMode;
  /**
   * Show floating action buttons (submit/cancel) below the input.
   * Provides a mouse-clickable alternative to Enter/Escape keyboard shortcuts.
   * @default true
   */
  showActions?: boolean;
  /** Function children receive the inline-edit context (render-prop). */
  children?: ReactNode | ((ctx: InlineEditContextValue) => ReactNode);
}

export const InlineEditControl: FC<InlineEditControlProps> = ({
  showActions = true,
  ref,
  children,
  className,
  onKeyDown,
  onBlur,
  submitMode: submitModeProp,
  ...props
}) => {
  const testId = useTestId('control');
  const ctx = useInlineEdit();
  const { editing, selectOnFocus, submit, cancel, keydown, focusOut } = ctx;
  const divRef = useRef<HTMLDivElement | null>(null);
  const { registerSubmitModeOverride } = ctx;
  useLayoutEffect(
    () => (submitModeProp ? registerSubmitModeOverride(submitModeProp) : undefined),
    [submitModeProp, registerSubmitModeOverride],
  );
  // Capture selectOnFocus in a ref so the mount-only effect reads the value at mount time
  // without needing it in the dependency array.
  const selectOnFocusRef = useRef(selectOnFocus);
  useLayoutEffect(() => {
    selectOnFocusRef.current = selectOnFocus;
  });

  // Focus the first focusable descendant each time editing begins — unless
  // it controls an already-open listbox (see findOpenListbox above), which
  // takes focus instead.
  // Depends on `editing` so it re-runs whenever the user clicks to edit,
  // not just on the initial component mount (when editing may be false).
  useEffect(() => {
    if (!editing) return;
    const node = divRef.current;
    if (!node) return;
    const firstFocusable = node.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    if (!firstFocusable) return;
    const focusable = findOpenListbox(firstFocusable) ?? firstFocusable;
    focusable.focus();
    if (
      selectOnFocusRef.current &&
      (focusable instanceof HTMLInputElement || focusable instanceof HTMLTextAreaElement)
    ) {
      focusable.select();
    }
  }, [editing]);

  const combinedRef = useCallback(
    (node: HTMLDivElement | null) => {
      divRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as MutableRefObject<HTMLDivElement | null>).current = node;
    },
    [ref],
  );

  if (!editing) return null;

  // DS's guards stay here; the keys and the blur policy are the behavior's (`createInlineEdit`).
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    // A popup inside that closed on this Escape already took it: the edit goes on.
    if (event.defaultPrevented) return;
    // Escape on the trigger of a popup that is open (InlineEditDate's Calendar) is the popup's: its
    // layer closes it at the document, after this handler, and the close commits (`onOpenChange`),
    // as DS, where zag's layer preventDefaulted it first. From inside the popup it already is.
    if (event.key === 'Escape' && event.currentTarget.querySelector('[aria-expanded="true"]')) {
      return;
    }
    keydown(event.nativeEvent);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    onBlur?.(event);
    if (event.defaultPrevented) return;
    // Ignore focus moves that stay inside the control.
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    focusOut(event.nativeEvent);
  };

  return (
    <div
      {...props}
      ref={combinedRef}
      data-testid={testId}
      data-slot='inline-edit-control'
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      className={cn(
        'w-full min-w-0 relative',
        // The -7px left offset that matches InlineEditPreview's hit target
        // comes from AttributeValue (InlineEdit is only ever hosted inside
        // it — see AttributeValue's InlineEdit hosting seam), not from this
        // component, so toggling preview <-> edit doesn't shift anything.
        // Horizontal padding matches InlineEditPreview's 6px (px-6) on both
        // sides so toggling between preview and edit mode causes no
        // horizontal text jump. Descendant selectors, not a shared prop:
        // Input is the only one of these that exposes a className merge
        // point all the way down to the padded element — NumberInput/
        // Textarea deliberately omit `className`, and SelectButton/
        // DateInput's own overridable slot sits outside the padded element.
        // Higher specificity than each target's own `px-*` utility wins
        // regardless of class order — same technique InputGroup already
        // uses to override Input's classes (InputGroup.tsx's
        // `**:data-[slot=input]:...`).
        '[&_[data-slot=input]]:px-6', // Input
        '[&_textarea]:px-6', // Textarea
        '[&_[data-scope=number-input][data-part=input]]:px-6', // NumberInput
        // DS's, for an Ark Select trigger (kept: the DS tests read them).
        '[&_[data-scope=select][data-part=trigger]]:px-6',
        '[&_div[data-scope=select][data-part=trigger]:has([data-slot=overflow-list])]:pl-0',
        // The same for a lab Select trigger (SelectButton / SelectButtonTag /
        // SelectInput): the kernel's `data-slot=select-trigger`. SelectInput's
        // tags (`data-slot=overflow-list`) already get 6px from OverflowList's
        // own `pl-6`; the more specific selector wins on the left. And for the
        // lab NumberInput's input.
        LAB_CONTROL_CLASSES,
        '[&_[data-slot=input-group-addon]]:px-6', // DateInput/TimeInput icon addon (when shown)
        // DateInput/TimeInput with `showIcon={false}` (InlineEdit's own
        // usage): no addon renders, and DateInputInternal puts `pl-12`
        // directly on the segment-group wrapper (no data-slot of its own —
        // matched here as the input-group's first child with no data-slot
        // at all, to avoid also matching the addon case above). Segments
        // sit flush left instead of matching InlineEditPreview's 6px.
        '[&_[data-slot=input-group]>div:not([data-slot])]:pl-0',
        className,
      )}
    >
      {typeof children === 'function' ? children(ctx) : children}

      {showActions && <InlineEditActions onSubmit={submit} onCancel={cancel} />}
    </div>
  );
};

InlineEditControl.displayName = 'InlineEditControl';
