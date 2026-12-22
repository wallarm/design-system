import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import type { ComponentMetadata, DesignSystemMetadata } from '@wallarm-org/mcp-core';
import { designSystemMetadataSchema } from '@wallarm-org/mcp-core';
import { Project } from 'ts-morph';
import { formatError } from 'zod/v4/core';

import { BadgeColorEnum } from '../../src/components/Badge/constants.js';
import { iconToCategory } from '../../src/icons/module/const.js';
import { collectPublicApi, INTERNAL_COMPONENTS } from './internal.js';
import { parseAttributeCatalog } from './parse-attributes.js';
import { parseCompositions } from './parse-compositions.js';
import { parseComponentDescription } from './parse-description.js';
import { parseComponentDocs } from './parse-docs.js';
import { parseExamples } from './parse-examples.js';
import { parseGuarantees } from './parse-guarantees.js';
import { parseComponentGuide } from './parse-guide.js';
import { parseGuidelines, resolveStoryRefs } from './parse-guidelines.js';
import { parseComponentProps } from './parse-props.js';
import { parseRecipes } from './parse-recipes.js';
import { parseTokens } from './parse-tokens.js';
import { parseVariantsForComponent } from './parse-variants.js';
import { checkPreambles } from './story-preamble.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

const main = () => {
  console.log('Generating design system metadata...');

  const tsconfigPath = path.join(ROOT, 'tsconfig.app.json');
  const project = new Project({ tsConfigFilePath: tsconfigPath });

  // Scan components directory
  const componentsDir = path.join(ROOT, 'src/components');
  const componentDirs = fs
    .readdirSync(componentsDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory() && !INTERNAL_COMPONENTS.has(dirent.name))
    .map(dirent => dirent.name);

  console.log(`Found ${componentDirs.length} component directories`);

  const components: ComponentMetadata[] = [];

  for (const name of componentDirs) {
    const componentDir = path.join(componentsDir, name);
    const importPath = `@wallarm-org/design-system/${name}`;

    // Parse props
    const { mainProps, subComponents } = parseComponentProps(project, componentDir, name);

    // Parse variants
    const variants = parseVariantsForComponent(project, componentDir, name);

    // Parse usage examples from stories
    const examples = parseExamples(project, componentDir, name);

    const description = parseComponentDescription(project, componentDir, name);

    const docs = parseComponentDocs(componentDir);

    const guide = parseComponentGuide(componentDir, name);
    const guarantees = parseGuarantees(name);

    components.push({
      name,
      ...(description && { description }),
      importPath,
      props: mainProps,
      variants,
      subComponents: subComponents.map(sc => ({
        name: sc.name,
        props: sc.props,
      })),
      examples,
      ...(docs.length > 0 && { docs }),
      ...(guide && { guide }),
      ...(guarantees.length > 0 && { guarantees }),
    });
  }

  // Parse CSS tokens
  const themeDir = path.join(ROOT, 'src/theme');
  const tokens = parseTokens({ themeDir });

  // Icons: every named export of src/icons/index.ts (one per file), with its gallery category
  const iconIndex = fs.readFileSync(path.join(ROOT, 'src/icons/index.ts'), 'utf-8');
  const icons = [...iconIndex.matchAll(/^export \{ (\w+)\b[^}]*\} from '\.\/\1';$/gm)].map(
    ([, name]) => {
      const category = iconToCategory.get(name ?? '');
      return { name: name ?? '', ...(category && { category }) };
    },
  );

  // Read version from package.json
  const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
  const version = packageJson.version;

  const metadata: DesignSystemMetadata = {
    version,
    generatedAt: new Date().toISOString(),
    components,
    tokens,
    icons,
    recipes: parseRecipes(path.join(ROOT, 'src/recipes/index.ts')),
    compositions: parseCompositions(path.join(ROOT, 'src')),
  };

  const preambleProblems = checkPreambles(components);
  if (preambleProblems.length > 0) {
    console.error(`Example preamble over budget:\n  ${preambleProblems.join('\n  ')}`);
    process.exit(1);
  }

  // Validate with Zod
  const result = designSystemMetadataSchema.safeParse(metadata);
  if (!result.success) {
    console.error('Metadata validation failed:');
    console.error(formatError(result.error));
    process.exit(1);
  }

  // Write output
  const outDir = path.join(ROOT, 'dist/metadata');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'components.json');
  fs.writeFileSync(outPath, JSON.stringify(metadata, null, 2));

  console.log(`Metadata written to ${outPath}`);
  console.log(
    `  Components: ${components.length} (${components.filter(c => c.guide).length} with a guide)`,
  );
  console.log(`  Token categories: ${tokens.length}`);
  console.log(`  Icons: ${icons.length}`);
  console.log(`  Recipes: ${metadata.recipes?.length ?? 0}`);
  console.log(`  Compositions: ${metadata.compositions?.length ?? 0}`);
  console.log(`  Total tokens: ${tokens.reduce((sum, cat) => sum + cat.tokens.length, 0)}`);

  // Guidelines: validate, emit guidelines.json, and ship the raw markdown
  const guidelinesDir = path.join(ROOT, 'src', 'guidelines');
  // Public API: root exports plus every `@wallarm-org/design-system/<Component>` subpath, minus internals
  const api = collectPublicApi(project, path.join(ROOT, 'src'));
  let guidelines: ReturnType<typeof parseGuidelines>;
  try {
    // The table attribute catalog rides in guidelines.json, beside the patterns that use it.
    const catalog = parseAttributeCatalog({
      file: path.join(guidelinesDir, 'attributes.json'),
      api: {
        names: new Set([...api.names, ...icons.map(icon => icon.name)]),
        internal: api.internal,
      },
      badgeColors: Object.values(BadgeColorEnum),
    });
    guidelines = { ...parseGuidelines({ dir: guidelinesDir, version, api }), ...catalog };
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
  const guidelinesPath = path.join(outDir, 'guidelines.json');
  fs.writeFileSync(guidelinesPath, JSON.stringify(guidelines, null, 2));
  fs.rmSync(path.join(ROOT, 'dist/guidelines'), { recursive: true, force: true });
  // Markdown only: pattern stories, their E2E tests and screenshots stay in the repo.
  fs.cpSync(guidelinesDir, path.join(ROOT, 'dist/guidelines'), {
    recursive: true,
    filter: src =>
      (fs.statSync(src).isDirectory() && !src.endsWith('-snapshots')) || src.endsWith('.md'),
  });
  // ```story refs ship as the story's code, as in guidelines.json.
  for (const g of guidelines.guidelines) {
    if (!g.stories) continue;
    const file = `${g.slug}.md`;
    const source = fs.readFileSync(path.join(guidelinesDir, file), 'utf-8');
    fs.writeFileSync(path.join(ROOT, 'dist/guidelines', file), resolveStoryRefs(source, g.stories));
  }

  console.log(`Guidelines written to ${guidelinesPath}`);
  console.log(
    `  Attributes: ${guidelines.attributes?.length ?? 0}, status words: ${guidelines.statuses?.length ?? 0}`,
  );
  console.log(
    `  Guidelines: ${guidelines.guidelines.length}, pattern stories: ${guidelines.guidelines.reduce((n, g) => n + (g.stories?.length ?? 0), 0)}`,
  );
};

main();
