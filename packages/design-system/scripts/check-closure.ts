/**
 * Fails when importing a few lab parts or recipes bundles what they don't use: a component file
 * pinned by a constant another twin takes from it (its module-scope `displayName`), or a recipe
 * that loads other components' classes. React and Floating UI are left out, as in `size:twins`.
 *
 * Usage: pnpm --filter @wallarm-org/behaviors build && pnpm check:closure
 */

import path from 'node:path';

import { pluginReact } from '@rsbuild/plugin-react';

import { bundle } from '../../behaviors/scripts/bundle';

const ROOT = path.resolve(import.meta.dirname, '..');
const LAB = './src/lab/components';

const primitive = (name: string) => new RegExp(`\\bname:\\s*["']${name}["']`);
const component = (name: string) => new RegExp(`\\.displayName\\s*=\\s*["']${name}["']`);

// [names, module, what the bundle must leave out]
const CASES: [string, string, RegExp[]][] = [
  ['contentClassNames', `${LAB}/DropdownMenu/classes`, [primitive('menu')]],
  ['checkboxVariants', `${LAB}/Checkbox/classes`, [primitive('checkbox')]],
  ['alignPanels', `${LAB}/Select/alignPanels`, [component('SelectLevels')]],
  [
    'Select, SelectButton, SelectPositioner, SelectContent, SelectOption',
    `${LAB}/Select`,
    [primitive('menu'), component('DropdownMenuContent'), component('SelectLevelItem')],
  ],
  ['TreeView, TreeViewCheckbox', `${LAB}/TreeView`, [primitive('checkbox'), component('Checkbox')]],
  ['FilterCascadeContent', `${LAB}/FilterCascade`, [component('SelectLevels')]],
  ['HoverCardTrigger', `${LAB}/HoverCard`, [component('TooltipTrigger')]],
  [
    'buttonBasePartRecipe',
    './src/recipes',
    // Table's cell and Slider's root classes.
    [/border-b border-r border-border-primary-light/, /touch-none select-none items-center gap-8/],
  ],
];

const problems: string[] = [];
for (const [names, from, forbidden] of CASES) {
  const page = `import { ${names} } from '${from}';\nglobalThis.all = [${names}];\n`;
  const code = await bundle(ROOT, page, { plugins: [pluginReact({ reactCompiler: true })] });
  for (const re of forbidden) if (re.test(code)) problems.push(`${names} (${from}): bundles ${re}`);
}

if (problems.length > 0) {
  process.stderr.write(`check:closure:\n${problems.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`check:closure: ${CASES.length} imports clean\n`);
