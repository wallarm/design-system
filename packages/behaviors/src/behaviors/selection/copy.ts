// Copy to the clipboard, with a "copied" state for a moment.
// A copy button's icon turns to a check, a tooltip says "Copied", screen readers hear it, and it
// all goes back after `resetDelay`. Ours: UI SDK has no copy behavior (it only pastes).
import { announce } from '../platform/announce';

/**
 * Writes `text` to the clipboard: the Clipboard API, or a hidden textarea and `execCommand('copy')`
 * where the API is missing or refuses (no permission, an insecure page). Resolves whether it copied.
 * @experimental
 */
export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Refused: try the old way.
    }
  }
  if (typeof document === 'undefined' || !document.body) return false;
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.tabIndex = -1;
  area.setAttribute('aria-hidden', 'true');
  area.style.cssText = 'position:fixed;inset-inline-start:-9999px;top:0';
  const active = document.activeElement;
  document.body.append(area);
  area.select();
  try {
    // oxlint-disable-next-line typescript/no-deprecated -- deliberate legacy fallback for contexts without the async Clipboard API
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
    if (active instanceof HTMLElement && active !== document.body) active.focus();
  }
}

/**
 * How `createCopy` copies and reports it.
 * @experimental
 */
export interface CopyOptions {
  /** How long `copied()` stays true after a copy, in milliseconds. Defaults to 2000. */
  resetDelay?: number;
  /** Runs as a copy starts, with the text, like for a toast. */
  onCopied?: (text: string) => void;
  /** Runs when `copied()` turns true or back to false. */
  onCopiedChange?: (copied: boolean) => void;
  /**
   * What screen readers hear once the clipboard took the text, or `false` for nothing (when the
   * page already says it in a live region of its own). Defaults to `'Copied'`.
   */
  announcement?: string | false;
  /** Writes the text. Defaults to `copyText`; tests and other clipboards replace it. */
  write?: (text: string) => Promise<boolean> | boolean;
}

/**
 * What `createCopy` returns.
 * @experimental
 */
export interface Copy {
  /**
   * Copies `text`, or what the function returns at the press, like an editor's live text.
   * `copied()` turns true at once and back after `resetDelay`; a copy meanwhile restarts the
   * timer. Resolves whether the clipboard took it.
   */
  copy: (text: string | (() => string)) => Promise<boolean>;
  /** Whether a copy happened within the last `resetDelay`. */
  copied(): boolean;
  /** Turns `copied()` back to false now, like when the page closes the "Copied" tooltip early. */
  reset: () => void;
  /** Stops the timer. Call it when the element goes away. */
  destroy: () => void;
}

/**
 * A copy action with a timed `copied` state, an `onCopied` callback and a screen reader
 * announcement. It holds no element: call `copy` from a button's click.
 *
 * ```ts
 * const clipboard = createCopy({ onCopiedChange: copied => icon.toggle(copied) });
 * button.addEventListener('click', () => clipboard.copy(token));
 * ```
 * @experimental
 */
export function createCopy(options: CopyOptions | (() => CopyOptions) = {}): Copy {
  const read = typeof options === 'function' ? options : () => options;
  let copied = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const set = (next: boolean) => {
    if (copied === next) return;
    copied = next;
    read().onCopiedChange?.(next);
  };
  const reset = () => {
    clearTimeout(timer);
    timer = undefined;
    set(false);
  };
  return {
    copy(text) {
      const value = typeof text === 'function' ? text() : text;
      const { resetDelay = 2000, onCopied, announcement = 'Copied', write = copyText } = read();
      clearTimeout(timer);
      set(true);
      timer = setTimeout(reset, resetDelay);
      onCopied?.(value);
      // Said once the clipboard took it: a refused copy isn't announced as done.
      return Promise.resolve(write(value))
        .catch(() => false)
        .then(done => {
          if (done && announcement) announce(announcement);
          return done;
        });
    },
    copied: () => copied,
    reset,
    destroy() {
      clearTimeout(timer);
      timer = undefined;
    },
  };
}
