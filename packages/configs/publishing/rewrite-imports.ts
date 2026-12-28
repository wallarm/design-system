// Side-effect free: tests import it, unlike prepare-publish.ts, which runs on import.

/**
 * `package.json` `imports` for the published package: every `./src/<x>.ts(x)` target, under any
 * condition, becomes `./dist/<x>.js`. Other targets stay as they are.
 */
export function rewriteImports(imports: Record<string, unknown>): Record<string, unknown> {
  const rewrite = (target: unknown): unknown => {
    if (typeof target === 'string') return target.replace(/^\.\/src\/(.+)\.tsx?$/, './dist/$1.js');
    if (target && typeof target === 'object' && !Array.isArray(target)) {
      return Object.fromEntries(
        Object.entries(target).map(([key, value]) => [key, rewrite(value)]),
      );
    }
    return target;
  };
  return Object.fromEntries(Object.entries(imports).map(([key, value]) => [key, rewrite(value)]));
}
