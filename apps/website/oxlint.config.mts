import { base, tailwind } from '@wallarm-org/oxlint-config';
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
    // Known exceptions to the class restrictions, kept as they are: font-semibold.
    {
      files: ['theme/HomeHero.tsx', 'theme/NavBrand.tsx'],
      rules: { 'better-tailwindcss/no-restricted-classes': 'off' },
    },
  ],
});
