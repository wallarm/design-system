interface MaybeNode {
  process?: { env?: { NODE_ENV?: string } };
}

/**
 * Dev checks run only where `process.env.NODE_ENV` exists and is not `'production'`.
 * Read through `globalThis` so unbundled ESM without `process` (a browser) does not throw;
 * there DEV is false — checks off, the safe default for production.
 */
export function isDev(global: MaybeNode): boolean {
  const env = global.process?.env?.NODE_ENV;
  return env !== undefined && env !== 'production';
}

export const DEV = isDev(globalThis as MaybeNode);
