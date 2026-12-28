import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { pluginReact } from '@rsbuild/plugin-react';
import type { StorybookConfig } from 'storybook-react-rsbuild';

// The primitives' own Storybook: plain parts on a docs-only theme (`theme/index.css`), no design
// system. `blocks.tsx` reads `dist/metadata/behaviors.json`, so build the package first.
const config: StorybookConfig = {
  framework: getAbsolutePath('storybook-react-rsbuild'),
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.tsx'],
  addons: [getAbsolutePath('@storybook/addon-docs')],
  docs: { defaultName: 'Overview' },
  // The stories have no args and log nothing: the addon panel opens on Code (`manager.ts`).
  features: { controls: false, actions: false, interactions: false },
  rsbuildFinal: (config, { configType }) => {
    if (configType === 'PRODUCTION' && config.output) {
      config.output.assetPrefix = '/design-system/behaviors/';
    }
    // There is no rsbuild.config here: React Compiler as in the package build.
    config.plugins = [...(config.plugins ?? []), pluginReact({ reactCompiler: true })];
    // The stories run against `src` (and its dev checks), as the tests do, in every build.
    const existing = config.tools?.rspack;
    config.tools = {
      ...config.tools,
      rspack: [
        ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
        rspackConfig => {
          rspackConfig.resolve = {
            ...rspackConfig.resolve,
            conditionNames: ['development', '...'],
          };
          // Each story's code as written (`storySource.cjs`), for "Show code" and the Code panel.
          rspackConfig.module = {
            ...rspackConfig.module,
            rules: [
              ...(rspackConfig.module?.rules ?? []),
              {
                test: /[\\/]stories[\\/][^\\/]+\.stories\.tsx$/,
                enforce: 'pre',
                loader: fileURLToPath(new URL('./storySource.cjs', import.meta.url)),
              },
            ],
          };
        },
      ],
    };
    return config;
  },
};

export default config;

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
