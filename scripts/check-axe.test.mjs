import assert from 'node:assert/strict';
import { test } from 'node:test';

import { storiesUnder } from './check-axe.mjs';

const story = (id, importPath, type = 'story') => [id, { id, importPath, type }];
const index = {
  entries: Object.fromEntries([
    story('lab-popover--overview', './src/lab/components/Popover/Popover.stories.tsx', 'docs'),
    story('lab-popover--basic', './src/lab/components/Popover/Popover.stories.tsx'),
    story('lab-popover-menu--basic', './src/lab/components/PopoverMenu/PopoverMenu.stories.tsx'),
    story('popover--basic', './src/components/Popover/Popover.stories.tsx'),
  ]),
};
const idsUnder = path => storiesUnder(index, path).map(({ id }) => id);

test('storiesUnder picks stories by importPath and leaves out docs entries', () => {
  assert.deepEqual(idsUnder('packages/design-system/src/lab/components/Popover'), [
    'lab-popover--basic',
  ]);
  assert.deepEqual(
    idsUnder('packages/design-system/src/lab/components/Popover/Popover.stories.tsx'),
    ['lab-popover--basic'],
  );
  assert.deepEqual(idsUnder('packages/behaviors/src/lab/Popover'), []);
});
