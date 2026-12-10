/**
 * Runs `fn` with `flag.current` set, cleared after it returns or throws: DS's inline
 * `flag = true; try { … } finally { flag = false }` re-entry guards, moved out of the hooks
 * because React Compiler can't lower a `try` without a `catch` (it would skip the whole hook).
 */
export const guarded = <T>(flag: { current: boolean }, fn: () => T): T => {
  flag.current = true;
  try {
    return fn();
  } finally {
    flag.current = false;
  }
};
