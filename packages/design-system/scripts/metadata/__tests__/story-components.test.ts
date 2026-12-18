import { describe, expect, it } from '@rstest/core';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(__dirname, '../../../src');

/**
 * Story source is what `@wallarm-org/mcp` serves to agents as the usage example
 * (`story-source.ts`). A local component in a story file hides the real composition behind a
 * name the agent cannot import, so every story writes its composition inline.
 *
 * Kept: a component the story cannot avoid (a hook that only works under the component's own
 * provider, a router `component`) or decoration that is not the component's API.
 * Key: `<path under src>#<Name>`.
 */
const ALLOWED: Record<string, string> = {
  'components/AppShell/AppShell.stories.tsx#RouterRootLayout':
    'TanStack `createRoute({ component })` needs a real component',
  'components/AppShell/AppShell.stories.tsx#RouterProductRemote':
    'TanStack `createRoute({ component })` needs a real component',
  'components/AppShell/AppShell.stories.tsx#RouterProductPage':
    'TanStack `createRoute({ component })` needs a real component',
  'components/RemoteShell/RemoteShell.stories.tsx#EdgePage':
    '`useRemoteShellContext` only works inside `RemoteShell`',
  'components/FilterDropdown/FilterDropdown.stories.tsx#Menu':
    '`useFilterDropdown().groups` only works inside `FilterDropdown`',
  'guidelines/patterns/filtering.stories.tsx#ApplicationMenu':
    '`useFilterDropdown().groups` only works inside `FilterDropdown`',
  'components/InlineEdit/InlineEdit.stories.tsx#DateInputTrigger':
    '`useInlineEdit()` draft only exists inside `InlineEdit`',
  'components/OverflowList/OverflowList.stories.tsx#PluralHeader':
    '`useOverflowListMore()` only works inside `OverflowList`; the hook is the point of the story',
  'components/WallyAssistant/WallyAssistant.stories.tsx#AnalyticsInput':
    '`useWallyComposerContext()` only works inside `WallyAssistant`',
  'components/Selection/Selection.stories.tsx#CompoundToolbar':
    '`useSelectionContext()` only works inside `Selection`',
  'components/Dialog/Dialog.stories.tsx#ContentPlaceholder':
    'decorative grey box standing in for consumer body content',
  'components/Drawer/Drawer.stories.tsx#ContentPlaceholder':
    'decorative grey box standing in for consumer body content',
};

// `const X = (…) =>`, `const X: FC = p =>`, `function X(`, `memo(`/`forwardRef(`, but not
// `const X: StoryFn = …` (a CSF2 template bound with `.bind({})`; the extractor reads its body)
// and not `const Icon = MAP[kind].icon` (an alias of an imported component). No `class`: code
// samples in template strings declare classes.
const DECLARATION =
  /^[ \t]*(?:(?:const|let|var)\s+([A-Z]\w*)\s*(:[^=]+)?=\s*(?:async\s*)?(?:\(|[A-Za-z_]\w*\s*=>|function\b|(?:React\.)?(?:memo|forwardRef)\s*\()|function\s+([A-Z]\w*)\b)/gm;
const STORY_TYPE = /^:\s*(?:StoryFn|StoryObj|Story)\b/;
const isPascalCase = (name: string) => /[a-z]/.test(name);

export const localComponents = (source: string): string[] =>
  [...source.matchAll(DECLARATION)]
    .filter(m => !(m[2] && STORY_TYPE.test(m[2].trim())))
    .map(m => m[1] ?? m[3])
    .filter(isPascalCase);

const collectStoryFiles = (dir: string, found: string[] = []): string[] => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectStoryFiles(full, found);
    else if (entry.name.endsWith('.stories.tsx')) found.push(full);
  }
  return found;
};

describe('story components', () => {
  const found = collectStoryFiles(SRC).flatMap(file =>
    localComponents(fs.readFileSync(file, 'utf8')).map(
      name => `${path.relative(SRC, file).split(path.sep).join('/')}#${name}`,
    ),
  );

  it('detects component declarations', () => {
    expect(
      localComponents(
        [
          'const Foo = () => <div />;',
          '  const Bar: FC<Props> = ({ a }) => a;',
          'function Baz() {}',
          'const Qux = memo(() => null);',
          'const Template: StoryFn = args => <X {...args} />;',
          'const Icon = INDICATOR[kind].icon;',
          'const DESCRIPTION = (x) => x;',
          'export const Default = () => <div />;',
        ].join('\n'),
      ),
    ).toEqual(['Foo', 'Bar', 'Baz', 'Qux']);
  });

  it('no story file declares a local component — write the composition inline', () => {
    expect(found.filter(key => !(key in ALLOWED))).toEqual([]);
  });

  it('every allowlist entry still exists', () => {
    expect(Object.keys(ALLOWED).filter(key => !found.includes(key))).toEqual([]);
  });
});
