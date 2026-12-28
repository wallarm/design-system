import type { RecipeMetadata } from '@wallarm-org/mcp-core';

import { coverage, words } from './search-component';

const IMPORT = '@wallarm-org/design-system/recipes';

const listLine = (r: RecipeMetadata) => `- **${r.name}** (${r.kind}) — ${r.role}`;

/**
 * A variant's value in the sample call: its default, else a boolean variant stays off ('false', or left out
 * when it has no 'false' option), else the first option. Turning a boolean on would change the DS look.
 */
const sampleValue = (options: string[], fallback: string | undefined): string | undefined => {
  if (fallback !== undefined) return fallback;
  if (options.every(o => o === 'true' || o === 'false')) {
    return options.includes('false') ? 'false' : undefined;
  }
  return options[0];
};

/** `get_recipe`: one DS recipe's import, variants and defaults; no name lists every recipe by role. */
export function getRecipeText(recipes: RecipeMetadata[] | undefined, name?: string): string {
  if (!recipes?.length) {
    return 'This @wallarm-org/design-system version ships no recipes (`@wallarm-org/design-system/recipes`). Upgrade the design system.';
  }
  if (!name) {
    return `# DS recipes\n\nClass strings of DS components, without Ark: \`import { … } from '${IMPORT}'\`. A \`recipe\` is a function of its variants, \`classes\` a string.\n\n${recipes.map(listLine).join('\n')}`;
  }
  const key = name.trim().toLowerCase();
  const recipe = recipes.find(r => r.name.toLowerCase() === key);
  if (!recipe) {
    const qw = words(name);
    const close = recipes
      .map(r => ({ r, score: coverage(qw, [...words(r.name), ...words(r.role)]) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(x => listLine(x.r));
    return `Recipe "${name}" not found.${close.length ? `\n\nClose:\n${close.join('\n')}` : ''}`;
  }
  const variants = Object.entries(recipe.variants);
  const defaults = Object.entries(recipe.defaults);
  const call =
    recipe.kind === 'recipe'
      ? `${recipe.name}({ ${variants
          .map(([k, v]) => [k, sampleValue(v, recipe.defaults[k])] as const)
          .filter(([, value]) => value !== undefined)
          .map(([k, value]) => `${k}: '${value}'`)
          .join(', ')} })`
      : recipe.kind === 'classes'
        ? recipe.name
        : `${recipe.name}(…)`;
  return [
    `# ${recipe.name} (${recipe.kind})`,
    recipe.role,
    `\`\`\`ts\nimport { ${recipe.name} } from '${IMPORT}';\n\nclassName={${call}}\n\`\`\``,
    variants.length > 0 &&
      `## Variants\n\n${variants.map(([k, v]) => `- \`${k}\`: ${v.map(o => `\`${o}\``).join(', ')}`).join('\n')}`,
    defaults.length > 0 &&
      `## Defaults\n\n${defaults.map(([k, v]) => `- \`${k}\`: \`${v}\``).join('\n')}`,
    `Source: \`${recipe.source}\` in @wallarm-org/design-system.`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
