import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  type DesignSystemMetadata,
  designSystemMetadataSchema,
  type GuidelinesMetadata,
  guidelineKindSchema,
  guidelinesMetadataSchema,
} from '@wallarm-org/mcp-core';

/**
 * Resolve and load design system metadata.
 *
 * Resolution order:
 * 1. --metadata-path CLI argument (explicit path)
 * 2. import.meta.resolve('@wallarm-org/design-system/metadata')
 * 3. Walk up from cwd looking for node_modules/@wallarm-org/design-system/dist/metadata/components.json
 * 4. <cwd>/apps/* and <cwd>/packages/* node_modules (monorepos that install DS in one app only)
 * 5. The snapshot bundled into this package's dist/metadata at build time
 */

const DS_METADATA = path.join(
  '@wallarm-org',
  'design-system',
  'dist',
  'metadata',
  'components.json',
);

export interface MetadataSource {
  kind: 'installed' | 'bundled';
  path: string;
}

/** One line naming where the metadata came from, for instructions and response footers. */
export const describeSource = (source: MetadataSource, version: string): string =>
  source.kind === 'installed'
    ? `Source: installed @wallarm-org/design-system v${version}`
    : `Source: bundled snapshot v${version} — may differ from your installed version (install @wallarm-org/design-system or pass --metadata-path)`;

export function parsePathArg(args: string[], flag = '--metadata-path'): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return undefined;
}

export function findMetadataInNodeModules(startDir: string, rel = DS_METADATA): string | undefined {
  let dir = startDir;
  const root = path.parse(dir).root;

  while (dir !== root) {
    const candidate = path.join(dir, 'node_modules', rel);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    dir = path.dirname(dir);
  }

  return undefined;
}

export function findMetadataInWorkspaces(cwd: string, rel = DS_METADATA): string | undefined {
  for (const group of ['apps', 'packages']) {
    const groupDir = path.join(cwd, group);
    if (!fs.existsSync(groupDir)) continue;
    for (const entry of fs.readdirSync(groupDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(groupDir, entry.name, 'node_modules', rel);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

const defaultBundledPath = () =>
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'metadata', 'components.json');

async function resolveViaImportMeta(): Promise<string | undefined> {
  try {
    const resolved = import.meta.resolve('@wallarm-org/design-system/metadata');
    const filePath = resolved.startsWith('file://') ? new URL(resolved).pathname : resolved;
    if (fs.existsSync(filePath)) {
      return filePath;
    }
  } catch {
    // Package not resolvable — expected when DS is not installed
  }
  return undefined;
}

export async function loadMetadata(
  args: string[] = process.argv,
  {
    cwd = process.cwd(),
    bundledPath = defaultBundledPath(),
    resolveInstalled = resolveViaImportMeta,
  } = {},
): Promise<{ metadata: DesignSystemMetadata; metadataPath: string; source: MetadataSource }> {
  let metadataPath: string | undefined;
  let kind: MetadataSource['kind'] = 'installed';

  // 1. Check CLI arg
  metadataPath = parsePathArg(args);
  if (metadataPath) {
    metadataPath = path.resolve(metadataPath);
  }

  // 2. Try import.meta.resolve
  if (!metadataPath) {
    metadataPath = await resolveInstalled();
  }

  // 3. Walk up from cwd, 4. apps/* and packages/*
  if (!metadataPath) {
    metadataPath = findMetadataInNodeModules(cwd) ?? findMetadataInWorkspaces(cwd);
  }

  // 5. Bundled snapshot
  if (!metadataPath && fs.existsSync(bundledPath)) {
    metadataPath = bundledPath;
    kind = 'bundled';
  }

  if (!metadataPath) {
    throw new Error(
      'Could not find Wallarm Design System metadata.\n\n' +
        'Make sure @wallarm-org/design-system is installed and built, or provide the path explicitly:\n' +
        '  wallarm-ds-mcp --metadata-path ./path/to/components.json\n',
    );
  }

  if (!fs.existsSync(metadataPath)) {
    throw new Error(`Metadata file not found at: ${metadataPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
  const result = designSystemMetadataSchema.safeParse(raw);

  if (!result.success) {
    throw new Error(
      `Invalid metadata format in ${metadataPath}:\n${result.error.message}\n\n` +
        'This might mean the design system version is incompatible with this MCP server version.',
    );
  }

  return { metadata: result.data, metadataPath, source: { kind, path: metadataPath } };
}

/**
 * Load `guidelines.json` from the directory of the resolved `components.json`.
 * Best-effort: design-system versions before guidelines shipped lack the file, and a malformed
 * or incompatible file must not take the component and token tools down — it is reported to
 * stderr and treated as absent. Guidelines of a kind this server does not know (added by a newer
 * design system) are dropped instead of failing the whole file.
 */
export function loadGuidelines(
  metadataPath: string,
  // biome-ignore lint/suspicious/noConsole: stderr is the server's log channel; stdout is the protocol
  warn: (message: string) => void = message => console.error('[wallarm-ds-mcp]', message),
): GuidelinesMetadata | undefined {
  const guidelinesPath = path.join(path.dirname(metadataPath), 'guidelines.json');
  if (!fs.existsSync(guidelinesPath)) return undefined;

  try {
    const raw = JSON.parse(fs.readFileSync(guidelinesPath, 'utf-8'));
    if (raw && Array.isArray(raw.guidelines)) {
      raw.guidelines = raw.guidelines.filter(
        (g: { kind?: unknown }) => guidelineKindSchema.safeParse(g?.kind).success,
      );
    }
    const result = guidelinesMetadataSchema.safeParse(raw);
    if (!result.success) throw new Error(result.error.message);
    return result.data;
  } catch (err) {
    warn(
      `Ignoring ${guidelinesPath} (guidelines unavailable): ${err instanceof Error ? err.message : String(err)}`,
    );
    return undefined;
  }
}

/** `guidelines.json` bundled into this package's dist at build time (fallback for older design systems). */
export const loadBundledGuidelines = (bundledPath = defaultBundledPath()) =>
  loadGuidelines(bundledPath);
