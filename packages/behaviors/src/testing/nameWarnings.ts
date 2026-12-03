// The name check's warnings (`kernel/nameCheck.ts`) and the reason map's (`kernel/reasons.ts`),
// collected so a test setup can fail on them.
const NAME_WARNING = /^\[behaviors\] \S+ (has no accessible name\.|labels nothing: |reported `)/;

let drain: (() => string[]) | undefined;

/**
 * Wraps `console.warn` once, still calling the original, and returns a drain that hands back and
 * clears the name, label and reason-map warnings seen so far. Every call returns the same drain.
 * @experimental
 */
export function collectNameWarnings(): () => string[] {
  if (drain) return drain;
  const seen: string[] = [];
  // biome-ignore lint/suspicious/noConsole: wraps console.warn to collect the name warnings
  const original = console.warn;
  console.warn = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && NAME_WARNING.test(args[0])) seen.push(args[0]);
    original.apply(console, args);
  };
  drain = () => seen.splice(0);
  return drain;
}
