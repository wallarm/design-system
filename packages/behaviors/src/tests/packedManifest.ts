/** The fields of a packed `package.json` that `check:packed` (X-03) verifies. */
export interface PackedManifest {
  name: string;
  license?: string;
  exports: Record<string, Record<string, string> | string>;
  files?: string[];
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

const LICENSE = 'MIT AND Apache-2.0';
const LEGAL = ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'README.md'];
// What an agent in a consumer app reads first, and the stylesheet `./layer.css` points at.
const REQUIRED = [
  'docs/llms.txt',
  'docs/README.md',
  'skills/wallarm-ui/SKILL.md',
  'dist/layer.css',
];
// A spec only pnpm in this workspace can resolve; it installs in no app.
const WORKSPACE_ONLY = /^(workspace|catalog):/;
const NOT_SHIPPED = /^src\/|\.(test|spec|stories)\.[cm]?[jt]sx?$/;

/**
 * Problems with a packed manifest, given the tarball's file paths (no `package/` prefix):
 * a `development` condition or a target outside `dist` (a consumer bundler that sets
 * `development` would resolve files the tarball lacks), a target missing from the tarball,
 * a missing legal, docs, skill or layer.css file, a wrong license, shipped tests or sources, and
 * a `workspace:` or `catalog:` dependency.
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
  for (const file of [...LEGAL, ...REQUIRED]) {
    if (!shipped.has(file)) problems.push(`missing file: ${file}`);
  }
  if (pkg.license !== LICENSE) {
    problems.push(`license: expected "${LICENSE}", got "${pkg.license}"`);
  }
  for (const file of files) if (NOT_SHIPPED.test(file)) problems.push(`shipped: ${file}`);
  for (const deps of [pkg.dependencies, pkg.peerDependencies]) {
    for (const [name, spec] of Object.entries(deps ?? {})) {
      if (WORKSPACE_ONLY.test(spec)) {
        problems.push(`dependency ${name}: ${spec} is a workspace or catalog spec`);
      }
    }
  }
  return problems;
}
