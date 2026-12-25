import { defineConfig } from '../configs/publishing/releaserc.mjs';

export default defineConfig({
  tagFormat: 'ui-contract-v${version}',
  pkgRoot: '.',
  changelogFile: 'CHANGELOG.md',
  gitAssets: ['packages/ui-contract/package.json', 'packages/ui-contract/CHANGELOG.md'],
  releaseMessage:
    'chore(release): @wallarm-org/ui-contract@${nextRelease.version} [skip ci]\n\n${nextRelease.notes}',
});
