/**
 * Docs generator (R317): writes `docs/llms.txt` (an index of topic parts, `docs/llms/*.md`),
 * `docs/llms-full.txt` (every page in one file, no budget), `docs/README.md`, a page per primitive
 * and per behavior, `reasons.md`, the hand-written `guides/*.md` copied as they are to `docs/guides/`, and
 * `dist/metadata/behaviors.json`, from the docs model (`src/tests/docs`).
 *
 * Usage: tsx scripts/docs.ts [--check]
 * `--check` writes nothing; it exits 1 when TSDoc the docs need is missing (`missingDocs`) or a
 * page is over its budget (the llms.txt index 6 000 bytes, a part of it or a page 15 000 bytes).
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { REASON_EVENTS } from '../src/kernel/reasons';
import { buildMetadata, missingDocs } from '../src/tests/docs/model';
import {
  llmsParts,
  renderBehavior,
  renderLlms,
  renderLlmsFull,
  renderLlmsPart,
  renderPrimitive,
  renderReadme,
  renderReasons,
} from '../src/tests/docs/render';

const ROOT = path.resolve(import.meta.dirname, '..');
const LLMS_BUDGET = 6_000;
const PAGE_BUDGET = 15_000;
const check = process.argv.includes('--check');

const meta = await buildMetadata(ROOT);
const parts = llmsParts(meta);
const pages = new Map<string, string>([
  ['docs/llms.txt', renderLlms(meta)],
  ...parts.map(part => [`docs/llms/${part.slug}.md`, renderLlmsPart(part)] as const),
  ['docs/README.md', renderReadme(meta)],
  ['docs/reasons.md', renderReasons(meta, REASON_EVENTS)],
  ...meta.primitives.map(p => [`docs/primitives/${p.name}.md`, renderPrimitive(p)] as const),
  ...meta.behaviors.map(b => [`docs/behaviors/${b.name}.md`, renderBehavior(b)] as const),
  ...meta.guides.map(
    g =>
      [
        `docs/guides/${g.topic}.md`,
        readFileSync(path.join(ROOT, 'guides', `${g.topic}.md`), 'utf8'),
      ] as const,
  ),
]);

const size = (text: string) => Buffer.byteLength(text);
const problems = missingDocs(ROOT);
// Checked before `llms-full.txt` joins: it has no budget, being every page in one file.
for (const [rel, text] of pages) {
  const budget = rel === 'docs/llms.txt' ? LLMS_BUDGET : PAGE_BUDGET;
  if (size(text) > budget) problems.push(`${rel}: ${size(text)} bytes, over ${budget}`);
}

const full = renderLlmsFull(meta, rel => {
  const text = pages.get(`docs/${rel}`);
  if (text === undefined) throw new Error(`llms-full.txt: no page docs/${rel}`);
  return text;
});
pages.set('docs/llms-full.txt', full);

process.stdout.write(
  `docs: llms.txt ${size(pages.get('docs/llms.txt') ?? '')} bytes, llms-full.txt ${size(full)} bytes, ${pages.size} pages\n${parts
    .map(
      part =>
        `  llms/${part.slug}.md ${size(pages.get(`docs/llms/${part.slug}.md`) ?? '')} bytes, ${part.pages.length} pages\n`,
    )
    .join('')}`,
);
if (problems.length) {
  process.stderr.write(`docs: ${problems.length} problem(s)\n${problems.join('\n')}\n`);
  process.exit(1);
}
if (!check) {
  // `docs/` is generated and gitignored: rebuilt whole, so a removed page doesn't linger.
  rmSync(path.join(ROOT, 'docs'), { recursive: true, force: true });
  for (const [rel, text] of pages) {
    mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true });
    writeFileSync(path.join(ROOT, rel), text);
  }
  mkdirSync(path.join(ROOT, 'dist/metadata'), { recursive: true });
  writeFileSync(
    path.join(ROOT, 'dist/metadata/behaviors.json'),
    `${JSON.stringify(meta, null, 2)}\n`,
  );
}
