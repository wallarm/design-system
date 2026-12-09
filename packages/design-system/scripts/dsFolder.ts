import { existsSync } from 'node:fs';
import path from 'node:path';

const COMPONENTS = path.resolve(import.meta.dirname, '../src/components');
const RENAMED: Record<string, string> = { RadioGroup: 'Radio', EditableCell: 'Table/EditableCell' };

/** The folder of `src/components` a lab twin answers to, `null` when DS has no such component. */
export function dsFolder(twin: string): string | null {
  const folder = RENAMED[twin] ?? twin;
  return existsSync(path.join(COMPONENTS, folder, 'index.ts')) ? folder : null;
}
