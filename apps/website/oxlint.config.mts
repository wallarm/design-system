import { base, paletteColors, tailwind } from '@wallarm-org/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  ignorePatterns: base.ignorePatterns,
  extends: [
    base,
    tailwind({
      cwd: import.meta.dirname,
      entryPoint: 'styles/global.css',
      // Rspress's rp- namespace and the site's own unlayered classes from styles/global.css.
      ignore: [
        '^rp-',
        '^sb-annotation(-alt)?$',
        '^lg-(frame|mesh|blob)$',
        '^landing-',
        '^sk-(anchor|dim|ext|fill|guide|hatch|line|solid)$',
        '^doc-(canvas|story|subheading)$',
        '^site-(tab-(word|label|fx)|footer-card)$',
      ],
      restrict: [
        paletteColors,
        // House style (.claude/rules/website-pages.md): never bold, emphasis is Medium.
        {
          pattern: '^((?:[^:]+:)*)font-(semibold|bold|extrabold|black)$',
          message: 'Never bold on the site: use font-medium.',
          fix: '$1font-medium',
        },
        // Spacing comes from the scale, not an ad-hoc margin for one block.
        {
          pattern: '^(?:[^:]+:)*-?m[trblxyse]?-\\[.+\\]$',
          message: 'No ad-hoc margins: fix the spacing scale in styles/global.css.',
        },
      ],
    }),
  ],
  overrides: [
    // Known exceptions to the class restrictions, kept as they are.
    {
      files: [
        // font-semibold
        'theme/HomeHero.tsx',
        'theme/NavBrand.tsx',
        // mt-[2px]
        'theme/landing/AgentScene.tsx',
        // text-slate-950 on swatch labels
        'theme/components/BrandSwatches.tsx',
        // border-slate-200, text-slate-900, text-slate-500 in the "don't" example
        'theme/components/ColorPairs.tsx',
        // text-neutral-950 on the ticker highlight
        'theme/landing/LandingSections.tsx',
      ],
      rules: { 'better-tailwindcss/no-restricted-classes': 'off' },
    },
  ],
});
