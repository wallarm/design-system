import type { GenUiActionHandler } from '../core/define';
import { warn } from './warn';

/**
 * Calls the app's onAction. A throw or a rejected promise is reported with a warning and goes no
 * further: it never breaks the surface or leaves an unhandled rejection. An async handler's
 * promise is returned (already caught), so a format that awaits it still tracks it.
 */
export const runAction = (
  onAction: GenUiActionHandler,
  name: string,
  params: Record<string, unknown>,
): Promise<void> | undefined => {
  const fail = (error: unknown) => warn(`action "${name}" failed`, error);
  try {
    // Typed void, but an async handler still returns its promise.
    const result: unknown = onAction(name, params);
    if (result instanceof Promise) return result.then(() => undefined, fail);
  } catch (error) {
    fail(error);
  }
  return undefined;
};
