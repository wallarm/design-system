import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const COMPONENTS = path.resolve(import.meta.dirname, '../src/components');
const LAB = path.resolve(import.meta.dirname, '../src/lab/components');

/**
 * The folder of `src/components` a lab twin answers to, `null` when DS has no such component. A twin
 * sits at the DS path under `src/lab/components`, so the twin is its folder.
 */
export function dsFolder(twin: string): string | null {
  return existsSync(path.join(COMPONENTS, twin, 'index.ts')) ? twin : null;
}

/**
 * The lab twins: the folders under `src/lab/components` with an `index.ts`, by path
 * (`Radio`, `Table/EditableCell`). A twin's own subfolders are not twins.
 */
export function labTwins(root = LAB, prefix = ''): string[] {
  return readdirSync(path.join(root, prefix), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(entry => {
      const twin = prefix ? `${prefix}/${entry.name}` : entry.name;
      return existsSync(path.join(root, twin, 'index.ts')) ? [twin] : labTwins(root, twin);
    })
    .sort();
}

/** The twin a file under `src/lab/components` belongs to, by its path from there. */
export function twinOfPath(file: string, root = LAB): string | undefined {
  const parts = file.split('/').slice(0, -1);
  for (let i = 1; i <= parts.length; i++) {
    const twin = parts.slice(0, i).join('/');
    if (existsSync(path.join(root, twin, 'index.ts'))) return twin;
  }
  return undefined;
}
