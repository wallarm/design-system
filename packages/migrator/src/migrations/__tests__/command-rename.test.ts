import { describe, expect, it } from '@rstest/core';

import { migration } from '../command-rename';
import { apply } from './harness';

// Rewrites live in __fixtures__/command-rename; these assert what is only reported.
describe('command-rename', () => {
  it('reports old data-slot selectors', () => {
    const r = apply(
      migration,
      "import { SearchModal } from '@wallarm-org/design-system';\nexport const S = SearchModal;\ndocument.querySelector('[data-slot=\"search-modal-content\"]');",
    );
    expect(r.code).toContain('export const S = Command;');
    expect(r.reports).toEqual([
      "3:SearchModal was renamed to Command: data-slot 'search-modal*' is now 'command*', update this selector",
    ]);
  });

  it('reports the old subpath in dynamic import() and vi.mock()', () => {
    const code =
      "import { Button } from '@wallarm-org/design-system';\nconst m = await import('@wallarm-org/design-system/SearchModal');\nvi.mock(`@wallarm-org/design-system/SearchModal`, () => ({}));";
    const r = apply(migration, code);
    expect(r.code).toBe(code);
    expect(r.reports).toHaveLength(2);
    expect(r.reports.every(x => x.includes("'@wallarm-org/design-system/Command'"))).toBe(true);
  });

  it('migrated code reports nothing', () => {
    const r = apply(
      migration,
      "import { Command } from '@wallarm-org/design-system/Command';\ndocument.querySelector('[data-slot=\"command\"]');",
    );
    expect(r.reports).toEqual([]);
  });
});
