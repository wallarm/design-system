import type { ComponentMetadata } from '@wallarm-org/mcp-core';

/**
 * An example served by the MCP carries the module-level declarations its story needs (data,
 * helpers), so it pastes and runs as is. A long preamble buries the composition under a fixture:
 * keep the data a story shows short, or move a production-size fixture to a file of its own.
 */
export const PREAMBLE_LIMIT = 100;

/** Key: `<story file under components>#<story>`. */
export const PREAMBLE_ALLOWED: Record<string, string> = {
  'AppShell/AppShell.stories.tsx#Basic':
    'the whole shell: its search, notifications, account and theme data is what the story shows',
  'AppShell/AppShell.stories.tsx#Loading':
    'the whole shell: its search, notifications, account and theme data is what the story shows',
  'AppShell/AppShell.stories.tsx#RevealFlow':
    'the whole shell: its search, notifications, account and theme data is what the story shows',
  'AppShell/AppShell.stories.tsx#WithAside':
    'the whole shell: its search, notifications, account and theme data is what the story shows',
  'AppShell/AppShell.stories.tsx#WithTanStackRouter':
    'the route components and the router are the wiring the story shows',
  'FilterInput/stories/FilterInput.stories.tsx#NestedValueSubmenu':
    'the nested value tree is the subject of the story and of its screenshot',
};

/**
 * Non-blank lines between the import header and the story itself. A story rebuilt from its args is
 * bare JSX with no `export const`; it follows the last blank line.
 */
export const preambleLines = (code: string, name: string): number => {
  const marker = code.indexOf(`export const ${name} =`);
  const at = marker >= 0 ? marker : code.lastIndexOf('\n\n');
  if (at < 0) return 0;
  return code
    .slice(0, at)
    .split('\n')
    .filter(line => line.trim() && !line.startsWith('import ')).length;
};

/** Problems to fix: an example over the limit, or an allowlist entry that no longer is. */
export const checkPreambles = (
  components: Pick<ComponentMetadata, 'examples'>[],
  allowed: Record<string, string> = PREAMBLE_ALLOWED,
): string[] => {
  const over = new Map<string, number>();
  for (const { examples } of components)
    for (const e of examples) {
      const lines = preambleLines(e.code, e.name);
      if (lines > PREAMBLE_LIMIT) over.set(`${e.storyFile}#${e.name}`, lines);
    }
  return [
    ...[...over]
      .filter(([key]) => !(key in allowed))
      .map(
        ([key, lines]) =>
          `${key}: the example carries ${lines} lines of module-level data (limit ${PREAMBLE_LIMIT}); shorten it or move it to a fixture file`,
      ),
    ...Object.keys(allowed)
      .filter(key => !over.has(key))
      .map(
        key => `${key}: no longer over ${PREAMBLE_LIMIT} lines; remove it from PREAMBLE_ALLOWED`,
      ),
  ];
};
