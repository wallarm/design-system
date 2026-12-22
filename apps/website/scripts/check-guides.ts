/**
 * Checks every component guide (`<Name>.guide.md` + `<Name>.guide.tsx`) against the page standard
 * of the `component-page` skill. Run: `pnpm --filter @wallarm-org/website exec tsx scripts/check-guides.ts [Name…]`.
 * Errors fail the run; warnings are things to look at once.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { guideExports, parseGuide } from './render';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const ds = path.join(root, 'packages/design-system');
const src = path.join(ds, 'src/components');
const metadataPath = path.join(ds, 'dist/metadata/components.json');

interface Example {
  name: string;
  storyFile?: string;
}
interface Component {
  name: string;
  examples: Example[];
}

const ORDER = ['About', 'Anatomy', 'Best practices', 'Content', 'Accessibility', 'Related'];
const REQUIRED = ['About', 'Best practices', 'Accessibility', 'Related'];
const A11Y_PARTS = ['Keyboard', 'Focus', 'Screen readers', 'Your part'];
const MAX_WORDS = 750;
const MAX_PAIRS = 3;

const components: Component[] = JSON.parse(readFileSync(metadataPath, 'utf8')).components;
const pages = new Set(components.filter(c => c.examples.length).map(c => c.name));
const only = new Set(process.argv.slice(2));

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap(entry => {
    const file = path.join(dir, entry);
    if (statSync(file).isDirectory()) return walk(file);
    return entry.endsWith('.guide.md') ? [file] : [];
  });

let errors = 0;
let warnings = 0;
const guided = new Set<string>();

for (const file of walk(src)) {
  const name = path.basename(file, '.guide.md');
  guided.add(name);
  if (only.size && !only.has(name)) continue;
  const problems: string[] = [];
  const notes: string[] = [];
  const text = readFileSync(file, 'utf8');
  const guide = parseGuide(text);
  const titles = guide.sections.map(s => s.title);
  const component = components.find(c => c.name === name);

  if (!component?.examples.length) problems.push('no component page with this name');
  for (const title of titles) {
    if (!ORDER.includes(title)) problems.push(`unknown section "${title}"`);
  }
  for (const title of REQUIRED) {
    if (!titles.includes(title)) problems.push(`missing section "${title}"`);
  }
  const known = titles.filter(t => ORDER.includes(t));
  if (known.join() !== ORDER.filter(t => known.includes(t)).join()) {
    problems.push(`sections out of order: ${known.join(', ')}`);
  }

  if (!guide.examples?.length) problems.push('front matter has no examples');
  const stories = new Set(component?.examples.map(e => e.name));
  for (const example of guide.examples ?? []) {
    if (component && !stories.has(example)) problems.push(`example "${example}" is not a story`);
  }
  if ((guide.examples?.length ?? 0) > 9) notes.push('more than 9 examples');

  const tsx = file.replace(/\.md$/, '.tsx');
  const exported = existsSync(tsx) ? guideExports(readFileSync(tsx, 'utf8')) : {};
  const used = new Set<string>();
  const pairs = [...text.matchAll(/```dodont\n([\s\S]*?)```/g)];
  if (pairs.length > MAX_PAIRS) {
    problems.push(`${pairs.length} Do / Don't pairs, ${MAX_PAIRS} at most`);
  }
  for (const [, body = ''] of pairs) {
    const sides = [...body.matchAll(/^(do|dont): (\w+) \| (.+)$/gm)];
    if (sides.length !== 2 || sides[0]?.[1] !== 'do' || sides[1]?.[1] !== 'dont') {
      problems.push(
        'a dodont block needs one "do:" line, then one "dont:" line, each "Name | caption"',
      );
    }
    for (const [, , id = ''] of sides) {
      used.add(id);
      if (!exported[id]) problems.push(`"${id}" is not exported from ${path.basename(tsx)}`);
    }
  }
  for (const id of Object.keys(exported)) {
    if (!used.has(id)) notes.push(`export "${id}" is not used by the guide`);
  }

  const section = (title: string) => guide.sections.find(s => s.title === title)?.body ?? '';
  const about = section('About');
  if (about && !/^\|/m.test(about)) notes.push('About has no at-a-glance table');
  if (about && about.split(/\n\n/).filter(p => p && !p.startsWith('|')).length > 3) {
    notes.push('About has more than three paragraphs');
  }

  const practices = section('Best practices');
  const dos = [...practices.matchAll(/^- Do: /gm)].length;
  const donts = [...practices.matchAll(/^- Don't: (.+)$/gm)];
  if (practices && (dos < 2 || donts.length < 1)) {
    problems.push('Best practices needs at least two "- Do:" rows and one "- Don\'t:" row');
  }
  if (dos + donts.length > 10) notes.push('Best practices has more than ten rows');

  const a11y = section('Accessibility');
  if (a11y) {
    const parts = [...a11y.matchAll(/^### (.+)$/gm)].map(m => m[1] ?? '');
    for (const part of parts) {
      if (!A11Y_PARTS.includes(part)) problems.push(`unknown Accessibility part "${part}"`);
    }
    if (parts.join() !== A11Y_PARTS.filter(p => parts.includes(p)).join()) {
      problems.push(`Accessibility parts out of order: ${parts.join(', ')}`);
    }
    if (!parts.includes('Screen readers')) {
      problems.push('Accessibility has no "Screen readers" part');
    }
  }

  const related = [...section('Related').matchAll(/^- (.+)$/gm)];
  if (section('Related') && (related.length < 2 || related.length > 4)) {
    problems.push(`Related has ${related.length} items, two to four expected`);
  }
  for (const [, item = ''] of related) {
    if (!/^(`\w+`|\[[^\]]+\]\(\/[^)]+\)): .+/.test(item)) {
      problems.push(
        `Related item must be "\`Name\`: reason" or "[Title](/route): reason": ${item}`,
      );
    }
  }

  for (const [, id = ''] of section('Related').matchAll(/^- `(\w+)`/gm)) {
    if (!pages.has(id)) problems.push(`Related names "${id}", which has no page`);
  }

  if (/\*\*/.test(text)) problems.push('bold text: the site never uses bold');
  if (/\p{Extended_Pictographic}/u.test(text.replace(/[←↑↓→]/g, ''))) {
    problems.push('emoji in the guide');
  }
  if (/\b(colour|grey|behaviour|centre)\b/i.test(text)) problems.push('British spelling');
  if (/figma\.com/.test(text)) problems.push('a Figma URL');
  const words = text
    .replace(/```[\s\S]*?```/g, '')
    .split(/\s+/)
    .filter(Boolean).length;
  if (words > MAX_WORDS) notes.push(`${words} words, aim for ${MAX_WORDS} or fewer`);

  errors += problems.length;
  warnings += notes.length;
  if (problems.length || notes.length) {
    process.stdout.write(`\n${name}\n`);
    for (const p of problems) process.stdout.write(`  error  ${p}\n`);
    for (const n of notes) process.stdout.write(`  warn   ${n}\n`);
  }
}

const missing = [...pages].filter(name => !guided.has(name)).sort();
process.stdout.write(
  `\nguides: ${guided.size} of ${pages.size} pages, ${errors} errors, ${warnings} warnings\n`,
);
if (!only.size && missing.length) process.stdout.write(`without a guide: ${missing.join(', ')}\n`);
process.exit(errors ? 1 : 0);
