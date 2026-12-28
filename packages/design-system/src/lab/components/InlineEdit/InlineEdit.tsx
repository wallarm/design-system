import { type ReactElement, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';

import { useInlineEdit as useInlineEditBehavior, useMergedRef } from '@wallarm-org/behaviors/react';

import { useControlled } from '../../../hooks/useControlled';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import {
  type InlineEditActivationMode,
  type InlineEditContextValue,
  InlineEditProvider,
  type InlineEditStatus,
  type InlineEditSubmitMode,
} from './InlineEditContext';

/**
 * The value is what the editor inside writes (a string, a date string, a list of keys), so the
 * root holds it as `unknown`: a handler narrows it to what its editor writes.
 */
export interface InlineEditProps extends TestableProps {
  value?: unknown;
  defaultValue?: unknown;
  onValueChange?: (value: unknown) => void;
  onValueCommit?: (value: unknown) => void | Promise<unknown>;
  onValueRevert?: (value: unknown) => void;
  /**
   * Commit guard, run before `onValueCommit` with the draft and the committed value. Only an
   * explicit `false` (or a Promise of it) keeps editing; a throw or a rejection is an error.
   * While its Promise runs the edit is held: another submit and a blur do nothing, Escape still
   * cancels, and a draft that changed meanwhile declines.
   */
  onBeforeValueCommit?: (
    value: unknown,
    committedValue: unknown,
  ) => boolean | void | Promise<boolean | void>;
  edit?: boolean;
  defaultEdit?: boolean;
  onEditChange?: (editing: boolean) => void;
  activationMode?: InlineEditActivationMode;
  submitMode?: InlineEditSubmitMode;
  selectOnFocus?: boolean;
  status?: InlineEditStatus;
  savedDuration?: number;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

const ID = 'value';
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  (typeof value === 'object' || typeof value === 'function') &&
  value !== null &&
  'then' in value &&
  typeof value.then === 'function';

/**
 * DS `InlineEdit` on the behaviors `createInlineEdit` (`useInlineEdit`): the behavior owns the
 * session (start, keys, blur policy, pending commit, cancel, focus return); this root owns the
 * DS state around it (draft, status, guard, saved timer). The DS's API.
 */
export function InlineEdit({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  onValueRevert,
  onBeforeValueCommit,
  edit,
  defaultEdit = false,
  onEditChange,
  activationMode = 'click',
  submitMode = 'both',
  selectOnFocus = true,
  status,
  savedDuration = 2000,
  disabled = false,
  readOnly = false,
  className,
  children,
  ref,
  'data-testid': testIdProp,
}: InlineEditProps): ReactElement {
  const testId = useTestId(undefined, testIdProp);
  const rootRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRef(ref, rootRef);
  const [committedValue, setCommitted] = useControlled<unknown>({
    controlled: value,
    default: defaultValue,
  });
  const [editing, setEditing] = useControlled<boolean>({
    controlled: edit,
    default: defaultEdit,
  });
  const [draft, setDraft] = useState<unknown>(committedValue);
  // Read by async continuations and the behavior's `draft`, before a re-render.
  const draftBox = useRef<unknown>(committedValue);
  const [autoStatus, setAutoStatus] = useState<InlineEditStatus>('idle');
  const [autoError, setAutoError] = useState<string | undefined>(undefined);
  const [override, setOverride] = useState<{ token: symbol; mode: InlineEditSubmitMode } | null>(
    null,
  );
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The submit under way: a cancel, a new edit or unmounting clears it, so a late answer finds
  // it changed and does nothing.
  const owner = useRef<symbol | null>(null);
  useEffect(
    () =>
      // StrictMode runs this twice: the cleanup must not leave a remount without its owner check.
      () => {
        owner.current = null;
        clearTimeout(savedTimer.current);
      },
    [],
  );

  // Stable, so an editor's layout effect registers once.
  const [registerSubmitModeOverride] = useState(() => (mode: InlineEditSubmitMode) => {
    const entry = { token: Symbol('inline-edit-submit-mode'), mode };
    setOverride(entry);
    return () => setOverride(current => (current?.token === entry.token ? null : current));
  });
  const effectiveSubmitMode = override?.mode ?? submitMode;
  const resolvedStatus = status ?? autoStatus;
  const invalid = resolvedStatus === 'error' || Boolean(autoError);

  const setEditingState = (next: boolean) => {
    setEditing(next);
    onEditChange?.(next);
  };
  const reset = (to: unknown) => {
    draftBox.current = to;
    setDraft(to);
    setAutoStatus('idle');
    setAutoError(undefined);
  };
  const fail = (reason: unknown) => {
    setAutoStatus('error');
    setAutoError(reason instanceof Error ? reason.message : 'Failed to save');
  };

  // The commit tail: a Promise from `onValueCommit` shows `loading`, then `saved` or the error.
  const runCommit = (current: unknown, token: symbol): boolean | Promise<boolean> => {
    const result = onValueCommit?.(current);
    const done = () => {
      setCommitted(current);
      setEditingState(false);
    };
    if (!isThenable(result)) {
      done();
      return true;
    }
    setAutoStatus('loading');
    setAutoError(undefined);
    return Promise.resolve(result).then(
      () => {
        if (owner.current !== token) return false;
        done();
        setAutoStatus('saved');
        clearTimeout(savedTimer.current);
        savedTimer.current = setTimeout(() => setAutoStatus('idle'), savedDuration);
        return true;
      },
      reason => {
        if (owner.current === token) fail(reason);
        return false;
      },
    );
  };

  const { editing: sessionId, edit: session } = useInlineEditBehavior<unknown>({
    value: () => committedValue,
    draft: () => draftBox.current,
    // DS commits an unchanged value too: `onValueCommit` runs and the status shows.
    commitUnchanged: true,
    submitOn: () => effectiveSubmitMode,
    // In a textarea Enter is a new line and Cmd/Ctrl+Enter submits.
    submitKey: event =>
      event.key === 'Enter' &&
      (!(event.target instanceof HTMLTextAreaElement) || event.metaKey || event.ctrlKey),
    // Tab moves focus and the blur decides; Escape keeps going up (a dialog around may close).
    tab: 'native',
    stopEscape: false,
    disabled: () => disabled || readOnly,
    commit: (_id: string, current: unknown) => {
      if (resolvedStatus === 'loading') return false;
      const token = Symbol('inline-edit-submit');
      owner.current = token;
      if (!onBeforeValueCommit) return runCommit(current, token);
      let verdict: ReturnType<typeof onBeforeValueCommit>;
      try {
        verdict = onBeforeValueCommit(current, committedValue);
      } catch (reason) {
        fail(reason);
        return false;
      }
      if (!isThenable(verdict)) return verdict === false ? false : runCommit(current, token);
      return Promise.resolve(verdict).then(
        // Declined, or the draft moved on while it ran: stay in edit mode with the draft.
        resolved =>
          owner.current !== token || resolved === false || draftBox.current !== current
            ? false
            : runCommit(current, token),
        reason => {
          if (owner.current === token) fail(reason);
          return false;
        },
      );
    },
    onCancel: () => {
      owner.current = null;
      reset(committedValue);
      setEditingState(false);
      onValueRevert?.(committedValue);
    },
    // Lab: focus goes back to the preview after Enter or Escape (DS leaves it on the body),
    // except where focusing the preview starts editing again.
    returnFocus: () =>
      activationMode === 'focus'
        ? false
        : rootRef.current?.querySelector<HTMLElement>('[data-slot="inline-edit-preview"]'),
  });

  // A controlled `edit` can open the editor without a start: the session follows it.
  const ensure = () => {
    if (editing && sessionId === null) session.start(ID);
  };

  const context: InlineEditContextValue = {
    editing: Boolean(editing),
    value: draft,
    committedValue,
    status: resolvedStatus,
    invalid,
    errorMessage: autoError,
    disabled,
    readOnly,
    activationMode,
    submitMode: effectiveSubmitMode,
    selectOnFocus,
    isCommitPending: () => session.pending(),
    setValue: next => {
      draftBox.current = next;
      setDraft(next);
      onValueChange?.(next);
    },
    edit: () => {
      if (disabled || readOnly) return;
      owner.current = null;
      reset(committedValue);
      session.start(ID);
      setEditingState(true);
    },
    submit: () => {
      ensure();
      void session.end('imperative');
    },
    cancel: () => {
      ensure();
      session.cancel('imperative');
    },
    registerSubmitModeOverride,
    keydown: event => {
      ensure();
      session.inputKeydown(event);
    },
    focusOut: event => {
      ensure();
      void session.end('focus-out', event);
    },
  };

  return (
    <InlineEditProvider value={context}>
      <TestIdProvider value={testId}>
        <div
          ref={mergedRef}
          data-testid={testId}
          data-slot='inline-edit'
          data-editing={editing ? '' : undefined}
          className={cn('flex w-full min-w-0 flex-col', className)}
        >
          {children}
        </div>
      </TestIdProvider>
    </InlineEditProvider>
  );
}

InlineEdit.displayName = 'InlineEdit';
