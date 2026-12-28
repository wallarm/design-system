import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

/** What a consumer of the packed package brings itself: the peers and behaviors' one dependency. */
export const PEERS = ['react', 'react-dom', '@types/react', '@types/react-dom', '@floating-ui/dom'];

export const run = (cmd: string, args: string[], cwd: string) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

/** Packs `pkgRoot` the way a publish would (prepare-publish → pnpm pack → restore-package) into `dest`; returns the tarball's path. */
export const pack = (pkgRoot: string, dest: string): string => {
  const before = new Set(readdirSync(dest));
  try {
    run('pnpm', ['exec', 'prepare-publish'], pkgRoot);
    run('pnpm', ['pack', '--pack-destination', dest], pkgRoot);
  } finally {
    run('pnpm', ['exec', 'restore-package'], pkgRoot);
  }
  const tarball = readdirSync(dest).find(file => file.endsWith('.tgz') && !before.has(file));
  if (!tarball) throw new Error(`no tarball packed from ${pkgRoot}`);
  return path.join(dest, tarball);
};
