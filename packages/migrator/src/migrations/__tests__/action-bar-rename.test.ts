import { describe, expect, it } from '@rstest/core';

import { migration } from '../action-bar-rename';
import { apply } from './harness';

describe('action-bar-rename', () => {
  it('reports Table test IDs and keyboard changes without rewriting props', () => {
    const result = apply(migration, "import { Table } from '@wallarm-org/design-system/Table';");
    expect(result.reports).toHaveLength(1);
    expect(result.reports[0]).toContain('table--action-bar--selection--clear');
    expect(result.reports[0]).toContain('one Tab stop');
  });
  it('reports MessageActions role changes', () => {
    expect(
      apply(migration, "import { MessageActions } from '@wallarm-org/design-system';").reports[0],
    ).toContain('role toolbar');
  });
  it('reports legacy selectors and dynamic subpaths', () => {
    const result = apply(
      migration,
      "const x = import('@wallarm-org/design-system/BulkBar'); const selector = '[data-slot=bulk-bar-summary]';",
    );
    expect(result.reports).toHaveLength(2);
  });
});
