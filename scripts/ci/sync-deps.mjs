import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const manifest = new URL('packages/design-system/package.json', root);

// Read the PR's lockfile even when node_modules still points at the previous branch.
export function lockedVersions() {
  const [tree] = JSON.parse(
    execFileSync(
      'pnpm',
      [
        '--filter',
        '@wallarm-org/design-system',
        'list',
        '--lockfile-only',
        '--json',
        '--depth',
        '1',
        '@zag-js/react',
        '@shikijs/types',
        'storybook',
      ],
      { cwd: root, encoding: 'utf8' },
    ),
  );
  return {
    zag: tree.dependencies['@ark-ui/react'].dependencies['@zag-js/react'].version,
    shikiTypes: tree.dependencies.shiki.dependencies['@shikijs/types'].version,
    storybook: tree.devDependencies.storybook.version,
  };
}

export function alignVersions(pkg, { zag, shikiTypes, storybook }) {
  const next = structuredClone(pkg);
  // All Zag packages share the same release, including utilities Ark uses indirectly.
  for (const name of Object.keys(next.dependencies)) {
    if (name.startsWith('@zag-js/')) next.dependencies[name] = zag;
  }
  const pins = {
    '@shikijs/types': shikiTypes,
    '@storybook/addon-docs': storybook,
    '@storybook/addon-themes': storybook,
  };
  for (const [name, version] of Object.entries(pins)) {
    if (Object.hasOwn(next.devDependencies, name)) next.devDependencies[name] = version;
  }
  return next;
}

export const readManifest = () => JSON.parse(readFileSync(manifest, 'utf8'));

if (import.meta.main) {
  const pkg = readManifest();
  const next = alignVersions(pkg, lockedVersions());
  if (JSON.stringify(pkg) !== JSON.stringify(next)) {
    writeFileSync(manifest, `${JSON.stringify(next, null, 2)}\n`);
  }
}
