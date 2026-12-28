import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';
import { ts } from 'ts-morph';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(__dirname, '../../../src');

/**
 * Story source is what `@wallarm-org/mcp` serves to agents as the usage example
 * (`story-source.ts`). A local component in a story file, a module-level helper that returns JSX
 * or a shared story-only module of JSX hides the real composition behind a name the agent cannot
 * import, so every story writes its composition inline.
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
  'components/AppShell/AppShell.stories.tsx#RemotePage':
    '`useRemoteShellContext` only works inside `RemoteShell`',

  // Lab twins (`lab/`): the same reasons, for the lab half and the DS half the codemod copies.
  'lab/components/AppShell/AppShell.stories.tsx#RouterRootLayout':
    'TanStack `createRoute({ component })` needs a real component',
  'lab/components/AppShell/AppShell.stories.tsx#RouterProductRemote':
    'TanStack `createRoute({ component })` needs a real component',
  'lab/components/AppShell/AppShell.stories.tsx#RouterProductPage':
    'TanStack `createRoute({ component })` needs a real component',
  'lab/components/AppShell/AppShell.stories.tsx#RemotePage':
    '`useRemoteShellContext` only works inside `RemoteShell`',
  'lab/components/AppShell/AppShell.stories.tsx#DsRouterRootLayout':
    'TanStack `createRoute({ component })` needs a real component',
  'lab/components/AppShell/AppShell.stories.tsx#DsRouterProductRemote':
    'TanStack `createRoute({ component })` needs a real component',
  'lab/components/AppShell/AppShell.stories.tsx#DsRouterProductPage':
    'TanStack `createRoute({ component })` needs a real component',
  'lab/components/RemoteShell/RemoteShell.stories.tsx#EdgePage':
    '`useRemoteShellContext` only works inside `RemoteShell`',
  'lab/components/RemoteShell/RemoteShell.stories.tsx#DsEdgePage':
    '`useRemoteShellContext` only works inside `RemoteShell`',
  'lab/components/RemoteShell/RemoteShell.stories.tsx#DsEdgeShell':
    "the DS half reads its own router, nested in the lab story's; the router hooks need a child under it",
  'lab/components/FilterDropdown/FilterDropdown.stories.tsx#Menu':
    '`useFilterDropdown().groups` only works inside `FilterDropdown`',
  'lab/components/FilterDropdown/FilterDropdown.stories.tsx#DsMenu':
    '`useFilterDropdown().groups` only works inside `FilterDropdown`',
  'lab/components/InlineEdit/InlineEdit.stories.tsx#DateInputTrigger':
    '`useInlineEdit()` draft only exists inside `InlineEdit`',
  'lab/components/WallyAssistant/WallyAssistant.stories.tsx#AnalyticsInput':
    '`useWallyComposerContext()` only works inside `WallyAssistant`',
  'lab/components/WallyAssistant/WallyAssistant.stories.tsx#DsAnalyticsInput':
    '`useWallyComposerContext()` only works inside `WallyAssistant`',
  'lab/components/Selection/Selection.stories.tsx#CompoundToolbar':
    '`useSelectionContext()` only works inside `Selection`',
  'lab/components/Selection/Selection.stories.tsx#DsCompoundToolbar':
    '`useSelectionContext()` only works inside `Selection`',
  'lab/components/Dialog/Dialog.stories.tsx#ContentPlaceholder':
    'decorative grey box standing in for consumer body content',
  'lab/components/Drawer/Drawer.stories.tsx#ContentPlaceholder':
    'decorative grey box standing in for consumer body content',
  'lab/docs/behaviors/examples/create-overlays.stories.tsx#ConfirmDialog':
    '`OverlayHost confirm={…}` takes a component type; one in the story would remount every render',
  'lab/docs/behaviors/examples/bind-drag.stories.tsx#DialFace':
    'reads the volume through `VolumeDial.useRoot`, which only works inside its Root',
  'lab/docs/behaviors/examples/bind-drag-preview.stories.tsx#AlbumCount':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/bind-drag-preview.stories.tsx#CartLines':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/bind-drag-preview.stories.tsx#FilingPanes':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/bind-drag-preview.stories.tsx#NoteTags':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/bind-drag.stories.tsx#OpenFolderMessages':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/bind-drag.stories.tsx#OpenFolderName':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-auto-scroll.stories.tsx#DayHours':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-auto-scroll.stories.tsx#UpNextEpisodes':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-auto-scroll.stories.tsx#WeekDays':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#AlbumPhotos':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#BacklogTasks':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#FormFields':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#HomeScreenApps':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#PlaylistTracks':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#QueueSongs':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#RecipeSteps':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#SeasonItems':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-reorder.stories.tsx#TrackRows':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-transfer.stories.tsx#BoardColumns':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-transfer.stories.tsx#ChooserSides':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-transfer.stories.tsx#PackingLists':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-transfer.stories.tsx#PlanDays':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-transfer.stories.tsx#StaffingTeams':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-tree-reorder.stories.tsx#FileTreeFolders':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-tree-reorder.stories.tsx#FileTreePane':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-tree-reorder.stories.tsx#FolderRows':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-tree-reorder.stories.tsx#HandbookSections':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-tree-reorder.stories.tsx#LayerRows':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/behaviors/examples/create-tree-reorder.stories.tsx#PageRows':
    "reads its Root's state through `<Parts>.useRoot`, which only works inside that Root",
  'lab/docs/core/examples/forms.stories.tsx#RatingError':
    '`useFieldState` only works inside `FieldRoot`',
  'lab/docs/tools/examples/testing-checks.stories.tsx#tabsFor':
    "`checkComponent` renders it once per check with that check's props; the factory is the API shown",
};

const LAB_APP_SHELL =
  "temporary: the lab AppShell's own half, pending its inline pass (mirror the DS half); must go";

/**
 * Story-only `.tsx` modules (`story-content/`, `stories/`, `mocks.tsx`) that stories import.
 * Only harnesses, mocks and decoration that are not a component's API may stay shared.
 * Key: `<path under src>`.
 */
const SHARED_ALLOWED: Record<string, string> = {
  'components/AppShell/story-content/_storyRouter.tsx':
    'harness: a TanStack Router on a memory history per story render',
  'components/AppShell/story-content/_storyWallarmLogo.tsx': 'decorative logo, an inline SVG',
  'components/AppShell/story-content/_storyHomeContent.tsx':
    'placeholder page standing in for a product, no design-system components',
  'components/AgentAvatar/stories/FrameMeter.tsx':
    'performance meter beside the story, not part of the example',
  'components/FilterInput/stories/mockFilterInputContext.tsx':
    'mock provider that lets a FilterInput part render on its own',
  'components/Table/mocks.tsx':
    'temporary: Table fixtures with column cells, pending the Table stories inline pass; must go',

  // Lab twins (`lab/`).
  'lab/components/AppShell/stories/_storyRouter.tsx':
    'harness: a TanStack Router on a memory history per story render',
  'lab/components/FilterInput/stories/mockFilterInputContext.tsx':
    'mock provider that lets a FilterInput part render on its own',
  'lab/components/AppShell/stories/_storyAccountDropdown.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyCommand.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyConfigRenderer.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyHeaderActions.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyNavRailFooter.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyNotificationsInbox.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyProductNavItems.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyQuickHelpDropdown.tsx': LAB_APP_SHELL,
  'lab/components/AppShell/stories/_storyRecentDropdown.tsx': LAB_APP_SHELL,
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

const STORY_TYPES = /^(?:StoryFn|StoryObj|Story|Decorator|Meta)\b/;

const hasJsx = (node: ts.Node): boolean =>
  ts.isJsxElement(node) ||
  ts.isJsxSelfClosingElement(node) ||
  ts.isJsxFragment(node) ||
  Boolean(ts.forEachChild(node, hasJsx));

const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node;

/**
 * Module-level JSX that `localComponents` does not name: a helper that returns JSX
 * (`const status = (label) => <Badge>…`, `function renderCell()`) or a JSX constant
 * (`const EMPTY = <Text>—</Text>`). Exports, decorators and story templates are not helpers;
 * callbacks belong in the story body, column cells in the column definition.
 */
export const jsxHelpers = (source: string): string[] => {
  const file = ts.createSourceFile(
    'story.tsx',
    source,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TSX,
  );
  const found: string[] = [];
  for (const statement of file.statements) {
    const exported = ts.canHaveModifiers(statement)
      ? ts.getModifiers(statement)?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)
      : false;
    if (exported) continue;
    if (ts.isFunctionDeclaration(statement) && statement.name && hasJsx(statement)) {
      found.push(statement.name.text);
    }
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
      if (declaration.type && STORY_TYPES.test(declaration.type.getText(file))) continue;
      const value = unwrap(declaration.initializer);
      const isFunction = ts.isArrowFunction(value) || ts.isFunctionExpression(value);
      const isElement =
        ts.isJsxElement(value) || ts.isJsxSelfClosingElement(value) || ts.isJsxFragment(value);
      if ((isFunction && hasJsx(value)) || isElement) found.push(declaration.name.text);
    }
  }
  // PascalCase names are local components, reported by `localComponents`.
  return found.filter(name => !(/^[A-Z]/.test(name) && isPascalCase(name)));
};

/**
 * Every intrinsic element (a lowercase JSX tag: `svg`, `path`, `div`…) in a story file. In a chart
 * story the markup is parts only: the marks, axes, legend and tooltip are parts, so an intrinsic
 * element means a part is missing from the kit.
 */
export const intrinsicElements = (source: string): string[] => {
  const file = ts.createSourceFile(
    'story.tsx',
    source,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TSX,
  );
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(file);
      if (/^[a-z][\w-]*$/.test(tag)) found.push(tag);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
};

/** The chart stories: consumer markup of the chart kits, parts only. */
const CHART_STORIES = /^lab\/AgentBuilt\/(?:DataChart|IncidentLanes)\//;

const collectFiles = (dir: string, match: (file: string) => boolean, found: string[] = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, match, found);
    else if (match(full)) found.push(full);
  }
  return found;
};

const relative = (file: string) => path.relative(SRC, file).split(path.sep).join('/');

// Stories, guides (served on their own) and tests are not shared story modules.
const NOT_MODULE = /\.(?:stories|guide|test|figma)\.tsx$/;
const STORY_ONLY = /(?:^|\/)(?:story-content|stories)\/|(?:^|\/)mocks\.tsx$/;

describe('story components', () => {
  const storyFiles = collectFiles(SRC, file => file.endsWith('.stories.tsx'));
  const found = storyFiles.flatMap(file => {
    const source = fs.readFileSync(file, 'utf8');
    return [...localComponents(source), ...jsxHelpers(source)].map(
      name => `${relative(file)}#${name}`,
    );
  });
  const sharedModules = collectFiles(
    SRC,
    file => file.endsWith('.tsx') && !NOT_MODULE.test(file) && STORY_ONLY.test(relative(file)),
  ).map(relative);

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

  it('detects module-level JSX helpers', () => {
    expect(
      jsxHelpers(
        [
          'const status = (label: string) => <Badge>{label}</Badge>;',
          'function renderCell() { return <td />; }',
          'const EMPTY = (<Text>—</Text>);',
          'const Foo = () => <div />;',
          'const values = (...cells: ReactNode[]) => cells;',
          'const COLUMNS = [{ cell: () => <td /> }];',
          'const withRouter: Decorator = Story => <Router><Story /></Router>;',
          'export const Default = () => <div />;',
        ].join('\n'),
      ),
    ).toEqual(['status', 'renderCell', 'EMPTY']);
  });

  it('detects intrinsic elements', () => {
    expect(
      intrinsicElements(
        'export const A = () => <Chart><svg><path d="" /></svg><Chart.Plot /></Chart>;',
      ),
    ).toEqual(['svg', 'path']);
  });

  it('chart stories write parts only: no intrinsic element', () => {
    const chartStories = storyFiles.filter(file => CHART_STORIES.test(relative(file)));
    expect(chartStories.length).toBeGreaterThan(0);
    const found = chartStories.flatMap(file =>
      intrinsicElements(fs.readFileSync(file, 'utf8')).map(tag => `${relative(file)}: ${tag}`),
    );
    expect(found).toEqual([]);
  });

  it('no story file declares a local component or a JSX helper — write the composition inline', () => {
    expect(found.filter(key => !(key in ALLOWED))).toEqual([]);
  });

  it('every allowlist entry still exists', () => {
    expect(Object.keys(ALLOWED).filter(key => !found.includes(key))).toEqual([]);
  });

  it('no shared story-only module renders design-system compositions', () => {
    expect(sharedModules.filter(file => !(file in SHARED_ALLOWED))).toEqual([]);
    expect(Object.keys(SHARED_ALLOWED).filter(file => !sharedModules.includes(file))).toEqual([]);
  });
});
