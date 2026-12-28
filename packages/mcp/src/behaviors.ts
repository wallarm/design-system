import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { type BehaviorsMetadata, behaviorsMetadataSchema } from '@wallarm-org/mcp-core';

import {
  findMetadataInNodeModules,
  findMetadataInWorkspaces,
  type MetadataSource,
  parsePathArg,
} from './metadata';

/**
 * Resolve and load `@wallarm-org/behaviors` metadata (`behaviors.json`) and its `wallarm-ui` skill.
 *
 * Resolution order, like the design-system metadata: `--behaviors-path`, `import.meta.resolve`,
 * a node_modules walk up from cwd, `<cwd>/apps/*` and `<cwd>/packages/*`, then the snapshot
 * bundled into this package's dist/metadata. A file that fails the schema is skipped with a
 * warning and the next candidate is tried; nothing found returns null (the DS tools still work).
 */

const BEHAVIORS_METADATA = path.join(
  '@wallarm-org',
  'behaviors',
  'dist',
  'metadata',
  'behaviors.json',
);

/** One page of the `wallarm-ui` skill: `skill` (SKILL.md) or `skill/<reference>`. */
export interface SkillPage {
  topic: string;
  title: string;
  text: string;
}

export interface LoadedBehaviors {
  metadata: BehaviorsMetadata;
  source: MetadataSource;
  skill: SkillPage[];
}

export const describeBehaviorsSource = (source: MetadataSource, version: string): string =>
  source.kind === 'installed'
    ? `Source: installed @wallarm-org/behaviors v${version}`
    : `Source: bundled @wallarm-org/behaviors snapshot v${version} — may differ from your installed version (install @wallarm-org/behaviors or pass --behaviors-path)`;

const defaultBundledPath = () =>
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'metadata', 'behaviors.json');

/** The installed package's `dist/metadata/behaviors.json`, found from its resolved entry. */
async function resolveViaImportMeta(): Promise<string | undefined> {
  try {
    const resolved = import.meta.resolve('@wallarm-org/behaviors');
    let dir = path.dirname(resolved.startsWith('file://') ? fileURLToPath(resolved) : resolved);
    while (!fs.existsSync(path.join(dir, 'package.json')) && dir !== path.dirname(dir)) {
      dir = path.dirname(dir);
    }
    const candidate = path.join(dir, 'dist', 'metadata', 'behaviors.json');
    if (fs.existsSync(candidate)) return candidate;
  } catch {
    // Not installed — expected in every consumer today.
  }
  return undefined;
}

const PORT_COMMENT = /^<!-- \/\/ Ported from [^\n]*-->\n/m;

/** The skill next to `behaviors.json`: bundled at `<dir>/skills`, installed at `<pkg>/skills`. */
function readSkill(metadataPath: string): SkillPage[] {
  const dir = path.dirname(metadataPath);
  const skillDir = [
    path.join(dir, 'skills', 'wallarm-ui'),
    path.join(dir, '..', '..', 'skills', 'wallarm-ui'),
  ].find(d => fs.existsSync(path.join(d, 'SKILL.md')));
  if (!skillDir) return [];
  const page = (topic: string, file: string): SkillPage => {
    const body = fs
      .readFileSync(file, 'utf-8')
      .replace(/^---\n[\s\S]*?\n---\n/, '')
      .replace(PORT_COMMENT, '')
      .trim();
    const title = body.match(/^# (.+)$/m)?.[1] ?? topic;
    return { topic, title, text: body.replace(/^# .+\n+/, '') };
  };
  const refs = path.join(skillDir, 'references');
  return [
    page('skill', path.join(skillDir, 'SKILL.md')),
    ...(fs.existsSync(refs) ? fs.readdirSync(refs) : [])
      .filter(f => f.endsWith('.md'))
      .sort()
      .map(f => page(`skill/${f.slice(0, -3)}`, path.join(refs, f))),
  ];
}

export async function loadBehaviors(
  args: string[] = process.argv,
  {
    cwd = process.cwd(),
    bundledPath = defaultBundledPath(),
    resolveInstalled = resolveViaImportMeta,
    warn = (_message: string) => undefined,
  }: {
    cwd?: string;
    bundledPath?: string;
    resolveInstalled?: () => Promise<string | undefined>;
    warn?: (message: string) => void;
  } = {},
): Promise<LoadedBehaviors | null> {
  const arg = parsePathArg(args, '--behaviors-path');
  const candidates: [MetadataSource['kind'], string | undefined][] = [
    ['installed', arg && path.resolve(arg)],
    ['installed', await resolveInstalled()],
    ['installed', findMetadataInNodeModules(cwd, BEHAVIORS_METADATA)],
    ['installed', findMetadataInWorkspaces(cwd, BEHAVIORS_METADATA)],
    ['bundled', bundledPath],
  ];
  for (const [kind, file] of candidates) {
    if (!file || !fs.existsSync(file)) continue;
    try {
      const result = behaviorsMetadataSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf-8')));
      if (!result.success) throw new Error(result.error.message);
      return { metadata: result.data, source: { kind, path: file }, skill: readSkill(file) };
    } catch (err) {
      warn(
        `Ignoring ${file} (behaviors metadata): ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
  return null;
}

/** `ds://behaviors`: primitive names with summaries, behavior names, guide topics and the two data schemas. */
export function behaviorsIndex({ metadata, skill }: Pick<LoadedBehaviors, 'metadata' | 'skill'>) {
  return [
    `# @wallarm-org/behaviors v${metadata.version}`,
    '## Primitives',
    ...metadata.primitives.map(p => `- \`${p.name}\` — ${p.summary}`),
    '## Behaviors (get_behavior)',
    metadata.behaviors.map(b => `\`${b.name}\``).join(', '),
    '## Guides (get_behaviors_guide)',
    ...[...metadata.guides, ...skill].map(g => `- \`${g.topic}\` — ${g.title}`),
    '## Data schemas (get_primitive with section "schema")',
    '- `list-data` — JSON Schema of `ListData`, the items of a listbox, select or combobox',
    '- `menu-data` — JSON Schema of `MenuData`, the items of a menu',
  ].join('\n');
}
