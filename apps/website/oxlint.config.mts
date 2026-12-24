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
    }),
  ],
});
