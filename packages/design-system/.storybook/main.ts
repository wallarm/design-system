import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from 'storybook-react-rsbuild';

const config: StorybookConfig = {
  framework: getAbsolutePath('storybook-react-rsbuild'),
  // The Behaviors Lab (src/lab) loads only under `storybook:lab` (STORYBOOK_LAB=1), so the
  // deployed Storybook, the e2e build and the Claude Design export never see it.
  stories: [
    '../src/!(lab)/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../src/!(lab)/**/*.mdx',
    ...(process.env.STORYBOOK_LAB === '1'
      ? ['../src/lab/**/*.stories.@(js|jsx|mjs|ts|tsx)', '../src/lab/**/*.mdx']
      : []),
  ],
  addons: [getAbsolutePath('@storybook/addon-docs'), getAbsolutePath('@storybook/addon-themes')],
  // The primitive pages live in the behaviors Storybook (`pnpm --filter @wallarm-org/behaviors
  // storybook`, port 6008). The lab composes it, so its links name a page as
  // `?path=/docs/primitives_<story id>`: Storybook prefixes a ref's ids with `<ref>_`. Start
  // it first: Storybook checks a ref once, as it starts.
  ...(process.env.STORYBOOK_LAB === '1'
    ? {
        refs: {
          primitives: {
            title: 'Behaviors primitives',
            url: process.env.BEHAVIORS_STORYBOOK_URL ?? 'http://localhost:6008',
          },
        },
      }
    : {}),
  docs: {
    // The sidebar entry reads "Overview" instead of Storybook's default "Docs".
    defaultName: 'Overview',
  },
  staticDirs: ['./assets'],
  // Storybook hard-caps the sidebar brand image at 150px wide, which renders our
  // lockup too small to read. Size it by height instead: 24px, with the width
  // left to follow the lockup's 226:28 ratio, so it lands at ~194px and sits
  // inside the brand slot rather than overflowing it the way a width-driven rule
  // had to. `max-width` keeps that true if the sidebar is dragged narrow —
  // `contain` scales the lockup down whole instead of letting it spill or squash.
  managerHead: head => `${head}
    <style>
      #storybook-sidebar-region img {
        height: 24px !important;
        width: auto !important;
        max-width: 100% !important;
        object-fit: contain;
        object-position: left center;
      }
    </style>
  `,
  rsbuildFinal: async (config, { configType }) => {
    if (configType === 'PRODUCTION' && config.output) {
      config.output.assetPrefix = '/storybook/';
    }

    // The lab's DS halves import the whole DS through `import * as DS from '…/index'`. Once React
    // Compiler memoizes a story on that namespace, Rspack builds every module the barrel
    // re-exports, and the cycle check reports the library's own cycles (Table, FilterInput) that
    // the per-component imports of the DS stories never reach. Like a consumer's dist, the library
    // is not the lab's to check: the lab build leaves src/components out of the cycle check.
    if (process.env.STORYBOOK_LAB === '1') {
      const existing = config.tools?.rspack;
      config.tools = {
        ...config.tools,
        rspack: [
          ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
          (rspackConfig, { rspack }) => {
            rspackConfig.plugins = rspackConfig.plugins?.map(plugin =>
              // `instanceof` would miss it: the shared config holds its own copy of @rspack/core.
              // oxlint-disable-next-line typescript/no-deprecated -- finds the plugin the shared rsbuild config adds, which stays on it
              plugin?.constructor.name === rspack.CircularDependencyRspackPlugin.name
                ? // oxlint-disable-next-line typescript/no-deprecated -- the same detector as the shared config, with the lab's `exclude`
                  new rspack.CircularDependencyRspackPlugin({
                    failOnError: true,
                    exclude: /node_modules|packages\/design-system\/(dist|src\/components)\//,
                  })
                : plugin,
            );
          },
        ],
      };
    }

    return config;
  },
};

export default config;

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
