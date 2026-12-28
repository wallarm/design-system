// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// What every build without the `development` condition gets for `#dev`: the same exports, doing
// nothing, so warnings, the history and the `__WDS__` view cost no bytes. See `dev.ts`.
import type { DevChange } from './dev';
import type { DevCode } from './devCodes';
import type { ChangeSource } from './types';

export type { DevChange, DevCode } from './dev';
export { DEV_CODES } from './devCodes';

export const isDev = (_readEnv: () => string | undefined): boolean => false;

// Typed as boolean so code behind `if (DEV)` type-checks as reachable. Bundlers still inline the
// `false` and drop that code with its arguments.
export const DEV: boolean = false;

export function recordChange(_change: DevChange): void {
  // nothing in production
}

export function devWarn(_code: DevCode, _message: string): void {
  // nothing in production
}

export function exposeShortcuts(_list: () => unknown[]): void {
  // nothing in production
}

export function checkPrevented(
  _name: string,
  _prevented: boolean,
  _details: { event?: Event; canceled: boolean },
  _from: string,
): void {
  // nothing in production
}

export function checkFocus(_focus: unknown, _slot: string, _el: HTMLElement, _from: string): void {
  // nothing in production
}

/** The error a development check throws, without its code. */
export function devError(_code: DevCode, message: string): Error {
  return new Error(message);
}

export function checkBoth(_component: string, _keys: readonly string[], _options: unknown): void {
  // nothing in production
}

export function expectControlled(
  _instance: object,
  _info: { component: string; key: string; value: unknown; reason: string; source: ChangeSource },
  _current: () => unknown,
): void {
  // nothing in production
}

export function heardControlled(_instance: object, _options: unknown): void {
  // nothing in production
}

export function forgetControlled(_instance: object): void {
  // nothing in production
}
