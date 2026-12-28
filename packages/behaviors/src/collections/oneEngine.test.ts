import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from '@rstest/core';

// L1-18: one collection engine. Each list primitive takes its order, steps and typeahead from it.
describe('one engine', () => {
  it('listbox, select, menu and command take their lists from the listbox engine', () => {
    for (const file of [
      'listbox/listboxPrimitive',
      'select/selectPrimitive',
      'menu/menuPrimitive',
      'command/commandPrimitive',
    ]) {
      const text = readFileSync(join(__dirname, '../primitives', `${file}.ts`), 'utf8');
      expect(text, file).toMatch(/from '\.\.\/\.\.\/collections\/listboxEngine'/);
    }
  });
});
