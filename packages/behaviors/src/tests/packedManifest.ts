/** The fields of a packed `package.json` that `check:packed` (X-03) verifies. */
export interface PackedManifest {
  name: string;
  license?: string;
  exports: Record<string, Record<string, string> | string>;
  files?: string[];
}

const LICENSE = 'MIT AND Apache-2.0';
const LEGAL = ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md'];
const NOT_SHIPPED = /^src\/|\.(test|spec|stories)\.[cm]?[jt]sx?$/;

/**
 * Problems with a packed manifest, given the tarball's file paths (no `package/` prefix):
 * a `development` condition or a target outside `dist` (a consumer bundler that sets
 * `development` would resolve files the tarball lacks), a target missing from the tarball,
 * a missing legal file, a wrong license, and shipped tests or sources.
 */
export function manifestProblems(pkg: PackedManifest, files: readonly string[]): string[] {
  const shipped = new Set(files);
  const problems: string[] = [];
  for (const [key, value] of Object.entries(pkg.exports)) {
    const targets = typeof value === 'string' ? { default: value } : value;
    for (const [condition, target] of Object.entries(targets)) {
      const at = `${key} ${condition}`;
      if (condition === 'development') problems.push(`${at}: condition must not ship`);
      if (!target.startsWith('./dist/')) problems.push(`${at}: ${target} is outside dist`);
      else if (!shipped.has(target.slice(2))) problems.push(`${at}: ${target} missing`);
    }
  }
  for (const file of LEGAL) if (!shipped.has(file)) problems.push(`missing file: ${file}`);
  if (pkg.license !== LICENSE) {
    problems.push(`license: expected "${LICENSE}", got "${pkg.license}"`);
  }
  for (const file of files) if (NOT_SHIPPED.test(file)) problems.push(`shipped: ${file}`);
  return problems;
}
