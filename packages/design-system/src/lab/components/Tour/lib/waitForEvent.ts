/**
 * Resolves on the first `event` on the target that passes `predicate` (Ark `waitForEvent`, written
 * fresh). Returns `[promise, cleanup]`; with no target the promise never settles.
 */
export const waitForEvent = <T extends HTMLElement = HTMLElement>(
  target: (() => T | null) | undefined,
  event: string,
  options: { predicate?: (el: T) => boolean } = {},
): [Promise<void>, () => void] => {
  const el = target?.() ?? null;
  if (!el) return [new Promise<void>(() => undefined), () => undefined];
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>(r => {
    resolve = r;
  });
  const handler = () => {
    if (options.predicate && !options.predicate(el)) return;
    cleanup();
    resolve();
  };
  const cleanup = () => el.removeEventListener(event, handler);
  el.addEventListener(event, handler);
  return [promise, cleanup];
};
