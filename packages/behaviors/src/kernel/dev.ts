/**
 * Dev checks run only where `process.env.NODE_ENV` exists and is not `'production'`.
 * `readEnv` throws a ReferenceError in unbundled ESM without `process` (a browser); there DEV
 * is false — checks off, the safe default for production.
 */
export function isDev(readEnv: () => string | undefined): boolean {
  try {
    const env = readEnv();
    return env !== undefined && env !== 'production';
  } catch {
    return false;
  }
}

// Keep the literal `process.env.NODE_ENV`: bundlers (Rsbuild, Vite, webpack) replace only that
// expression, so a browser dev build gets DEV on and a production build a constant false.
export const DEV = isDev(() => process.env.NODE_ENV);
