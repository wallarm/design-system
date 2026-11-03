import { describe, expect, it } from '@rstest/core';

import { migration } from '../simple-charts-split';
import { apply } from './harness';

// Rewrites are covered by __fixtures__/simple-charts-split; these assert reports and edge cases.
describe('simple-charts-split', () => {
  it('reports declarations it cannot split, leaves them as is', () => {
    const cases: [code: string, reason: string][] = [
      ["import * as C from '@wallarm-org/design-system/SimpleCharts';", 'namespace import'],
      ["import C from '@wallarm-org/design-system/SimpleCharts';", 'default import'],
      ["import C, { Chart } from '@wallarm-org/design-system/SimpleCharts';", 'default import'],
      ["import '@wallarm-org/design-system/SimpleCharts';", 'side-effect import'],
      ["import {} from '@wallarm-org/design-system/SimpleCharts';", 'side-effect import'],
      ["export * from '@wallarm-org/design-system/SimpleCharts';", 'export \\* re-export'],
      ["export * as C from '@wallarm-org/design-system/SimpleCharts';", 'export \\* re-export'],
      [
        "import { LineChart, Nope } from '@wallarm-org/design-system/SimpleCharts';",
        'unknown export\\(s\\) Nope,',
      ],
      ["const m = import('@wallarm-org/design-system/SimpleCharts');", 'dynamic import'],
      ["vi.mock('@wallarm-org/design-system/SimpleCharts');", 'dynamic import'],
    ];
    for (const [code, reason] of cases) {
      const r = apply(migration, code);
      expect(r.code).toBe(code);
      expect(r.reports).toHaveLength(1);
      expect(r.reports[0]).toMatch(
        new RegExp(`^1:The SimpleCharts subpath was removed.*: ${reason}`),
      );
    }
  });

  it('maps shared helpers and types to /Chart, keeps no-semicolon style', () => {
    expect(
      apply(
        migration,
        "import { formatChartDate, ChartTimeFormatters, PieChart } from '@wallarm-org/design-system/SimpleCharts'",
      ).code,
    ).toBe(
      "import { formatChartDate, ChartTimeFormatters } from '@wallarm-org/design-system/Chart'\n" +
        "import { PieChart } from '@wallarm-org/design-system/PieChart'",
    );
  });

  it('rewrites deep /SimpleCharts/<Chart> imports, reports other deep paths', () => {
    expect(
      apply(
        migration,
        'import { PieChart, type PieChartDatum } from "@wallarm-org/design-system/SimpleCharts/PieChart";',
      ).code,
    ).toBe('import { PieChart, type PieChartDatum } from "@wallarm-org/design-system/PieChart";');
    const code = "import { useX } from '@wallarm-org/design-system/SimpleCharts/hooks';";
    const r = apply(migration, code);
    expect(r.code).toBe(code);
    expect(r.reports).toHaveLength(1);
    expect(r.reports[0]).toMatch(/deep import hooks/);
  });

  it('ignores other design-system subpaths and local SimpleCharts', () => {
    for (const code of [
      "import { LineChart } from '@wallarm-org/design-system/LineChart';",
      "import { LineChart } from './SimpleCharts';",
    ]) {
      expect(apply(migration, code)).toEqual({ code, reports: [] });
    }
  });
});
