import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { DesignSystemMetadata, GuidelinesMetadata } from '@wallarm-org/mcp-core';

import { renderCodePage } from './codePage';
import { writeDocsSidebar } from './docsSidebar';
import { foundationVisuals } from './foundationVisuals';
import { findNewComponents } from './newComponents';
import {
  componentPageResolver,
  type GuideOptions,
  guideExports,
  kebab,
  OVERVIEW,
  parseGuide,
  renderChangelogPage,
  renderComponentPage,
  renderComponentsMeta,
  renderGuidelinePage,
  renderGuidelinesMeta,
  renderPatternsIndex,
  renderSectionIndex,
  renderShowcasePage,
  renderTemplatesIndex,
  renderTokensPage,
  SHOWCASE_PAGES,
} from './render';

const app = path.resolve(import.meta.dirname, '..');
const ds = path.resolve(app, '../../packages/design-system');
const metadataPath = path.join(ds, 'dist/metadata/components.json');
const guidelinesPath = path.join(ds, 'dist/metadata/guidelines.json');
const componentsSrc = path.join(ds, 'src/components');
const docs = path.join(app, 'docs');
const outDir = path.join(docs, 'components');

if (!existsSync(metadataPath) || !existsSync(guidelinesPath)) {
  execSync('pnpm --filter @wallarm-org/design-system generate-metadata', { stdio: 'inherit' });
}

const metadata: DesignSystemMetadata = JSON.parse(readFileSync(metadataPath, 'utf8'));
const storyImportBase = path.relative(outDir, componentsSrc).split(path.sep).join('/');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const pageLink = componentPageResolver(metadata.components);
// A component's guide sits beside its stories: <Name>.guide.md, with the Do / Don't instances in
// <Name>.guide.tsx.
const readGuide = (name: string, storyFile: string | undefined): GuideOptions | undefined => {
  if (!storyFile) return undefined;
  const dir = path.dirname(storyFile);
  const md = path.join(componentsSrc, dir, `${name}.guide.md`);
  if (!existsSync(md)) return undefined;
  const tsx = path.join(componentsSrc, dir, `${name}.guide.tsx`);
  return {
    guide: parseGuide(readFileSync(md, 'utf8')),
    link: pageLink,
    ...(existsSync(tsx) && {
      module: {
        path: `${storyImportBase}/${dir}/${name}.guide.tsx`,
        exports: guideExports(readFileSync(tsx, 'utf8')),
      },
    }),
  };
};

let pages = 0;
// Components whose page has no guide yet: the page keeps the plain layout and wears `wip`.
const drafts = new Set<string>();
for (const c of metadata.components) {
  const storyFile = c.examples[0]?.storyFile;
  const hasSubcomponents =
    !!storyFile &&
    /\bsubcomponents\s*:/.test(readFileSync(path.join(componentsSrc, storyFile), 'utf8'));
  const guide = readGuide(c.name, storyFile);
  const page = renderComponentPage(c, { storyImportBase, hasSubcomponents, guide });
  if (!page) continue;
  if (!guide) drafts.add(c.name);
  writeFileSync(path.join(outDir, `${kebab(c.name)}.mdx`), page);
  pages++;
}
const newComponents = findNewComponents(
  metadata.components.map(c => c.name),
  { repoRoot: path.resolve(app, '../..'), windowDays: 30 },
);
writeFileSync(
  path.join(outDir, '_meta.json'),
  renderComponentsMeta(metadata.components, { newComponents, drafts }),
);
writeFileSync(
  path.join(outDir, 'index.mdx'),
  renderSectionIndex(
    'Components',
    'Every component by category, with live examples, usage and props.',
    { lead: false },
  ),
);

for (const dir of ['foundations', 'get-started', 'public']) {
  mkdirSync(path.join(docs, dir), { recursive: true });
}
writeFileSync(path.join(docs, 'foundations/tokens.mdx'), renderTokensPage(metadata.tokens));
writeFileSync(path.join(docs, 'foundations/code.mdx'), renderCodePage(metadata.tokens));
writeFileSync(
  path.join(docs, 'get-started/changelog.md'),
  renderChangelogPage(readFileSync(path.join(ds, 'CHANGELOG.md'), 'utf8')),
);
const { guidelines }: GuidelinesMetadata = JSON.parse(readFileSync(guidelinesPath, 'utf8'));
const link = componentPageResolver(metadata.components);
const foundations = guidelines.filter(g => g.kind === 'foundation');
// Pattern and template stories live next to their markdown: src/guidelines/<dir>/<slug>.stories.tsx.
const STORY_DIRS = { pattern: 'patterns', template: 'templates' } as const;
/** A page that opens on one of its stories, live, so the reader sees what it is about at once. */
/** The site's own blocks of a pattern page, each in front of the guideline line it names. */
const PAGE_VISUALS: Record<string, { before: string; mdx: string }[] | undefined> = {
  'patterns/attribute-display': [
    { before: '## Examples', mdx: ["## Do and don't", '<AttributePairs />'].join('\n\n') },
  ],
  'patterns/attributes-outside-tables': [
    { before: '## Examples', mdx: ["## Do and don't", '<PlacementPairs />'].join('\n\n') },
  ],
};
/** Pages of the site a pattern is related to, added to its Related section. */
const PAGE_RELATED: Record<string, string[] | undefined> = {
  'patterns/attribute-display': ['- [Writing style](/brand/writing-style): how to name a status.'],
};
const PAGE_HEROES: Record<string, string | undefined> = {
  'patterns/attribute-display': 'Catalog',
  'patterns/attributes-outside-tables': 'Places',
};
const storyBase = (dir: string) =>
  path
    .relative(path.join(docs, dir), path.join(ds, 'src/guidelines', dir))
    .split(path.sep)
    .join('/');
for (const dir of Object.values(STORY_DIRS)) {
  rmSync(path.join(docs, dir), { recursive: true, force: true });
  mkdirSync(path.join(docs, dir), { recursive: true });
}
for (const g of guidelines) {
  writeFileSync(
    path.join(docs, `${g.slug}.mdx`),
    renderGuidelinePage(
      g,
      link,
      g.kind === 'foundation'
        ? { visuals: foundationVisuals(g.slug, metadata.tokens) }
        : {
            storyImportBase: storyBase(STORY_DIRS[g.kind]),
            hero: PAGE_HEROES[g.slug],
            visuals: PAGE_VISUALS[g.slug],
            related: PAGE_RELATED[g.slug],
          },
    ),
  );
}
const patterns = guidelines.filter(g => g.kind === 'pattern');
const templates = guidelines.filter(g => g.kind === 'template');
writeFileSync(path.join(docs, 'patterns/index.mdx'), renderPatternsIndex());
writeFileSync(
  path.join(docs, 'patterns/_meta.json'),
  renderGuidelinesMeta(patterns, { before: [OVERVIEW] }),
);
writeFileSync(path.join(docs, 'templates/index.mdx'), renderTemplatesIndex());
writeFileSync(
  path.join(docs, 'templates/_meta.json'),
  renderGuidelinesMeta(templates, { before: [OVERVIEW] }),
);
writeFileSync(
  path.join(docs, 'foundations/index.mdx'),
  renderSectionIndex(
    'Foundations',
    'What everything else stands on. Brand says how Wallarm looks, sounds and moves. Foundations hold the tokens and rules every component is built from: spacing, color, typography, radius, elevation, layering, focus, motion, code and icons.',
    {
      body: [
        'The base everything else is built on. Read it before you build a component or a screen.',
        [
          '- Brand: how Wallarm looks, sounds and moves.',
          '- Tokens: the named values for color, spacing, type and radius. Use a token, never a raw value.',
          '- Rules: how to space, layer, raise and focus things, so every screen matches the next.',
          '- Icons: one set, drawn on one grid.',
        ].join('\n'),
      ],
    },
  ),
);
writeFileSync(
  path.join(docs, 'foundations/_section.json'),
  renderGuidelinesMeta(foundations, { before: [OVERVIEW, 'tokens'], after: ['code', 'icons'] }),
);
copyFileSync(metadataPath, path.join(docs, 'public/components.json'));
// The agents' showcase pages are standalone HTML kept with Storybook's assets; the site shows the same files.
for (const page of SHOWCASE_PAGES) {
  writeFileSync(path.join(outDir, `${page.slug}.mdx`), renderShowcasePage(page));
  mkdirSync(path.dirname(path.join(docs, 'public', page.file)), { recursive: true });
  copyFileSync(path.join(ds, '.storybook/assets', page.file), path.join(docs, 'public', page.file));
}
// Story source by story name, one file per guideline, fetched by the preview dialog's "Copy code".
const storyCode = path.join(docs, 'public/story-code');
rmSync(storyCode, { recursive: true, force: true });
for (const g of [...patterns, ...templates]) {
  mkdirSync(path.dirname(path.join(storyCode, g.slug)), { recursive: true });
  writeFileSync(
    path.join(storyCode, `${g.slug}.json`),
    JSON.stringify(Object.fromEntries((g.stories ?? []).map(s => [s.name, s.code]))),
  );
}

// Last: it reads the titles of the pages written above.
writeDocsSidebar(docs);

process.stdout.write(
  `docs: generated ${pages} component pages, ${newComponents.size} marked new, ${drafts.size} without a guide (wip), ${guidelines.length} guidelines\n`,
);
