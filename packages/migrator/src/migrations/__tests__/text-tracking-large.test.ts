import { describe, expect, it } from '@rstest/core';

import { migration } from '../text-tracking-large';
import { apply } from './harness';

const IMPORT = "import { Text } from '@wallarm-org/design-system';\n";
const HINT =
  'Large text utilities text-xl through text-7xl now include size-specific tracking: review heading widths and wrapping; use tracking-normal per element or set --tracking-xl through --tracking-7xl to 0 in your app theme to preserve the previous spacing';

describe('text-tracking-large', () => {
  it('reports once per file on the import and leaves the source unchanged', () => {
    const code = `${IMPORT}const a = 'text-xl text-2xl'; const b = <Text className="text-7xl" />;`;
    expect(apply(migration, code)).toEqual({ code, reports: [`1:${HINT}`] });
  });

  it.each(['xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl'])(
    'detects responsive and important text-%s',
    size => {
      expect(apply(migration, `${IMPORT}const cls = 'md:text-${size}!';`).reports).toEqual([
        `1:${HINT}`,
      ]);
    },
  );

  it.each([
    '`text-xl ${value}`',
    '`${value} text-2xl ${other}`',
    '`${value} text-7xl`',
    '`text-3xl`',
  ])('scans template chunk %s', template => {
    expect(apply(migration, `${IMPORT}const cls = ${template};`).reports).toEqual([`1:${HINT}`]);
  });

  it('does not report unrelated sizes, comments, or files without a DS import', () => {
    expect(
      apply(migration, `${IMPORT}// text-xl\nconst cls = 'text-xs text-lg text-8xl text-2xlarge';`)
        .reports,
    ).toEqual([]);
    expect(apply(migration, "const cls = 'text-xl';").reports).toEqual([]);
  });

  it('covers native markup in a file importing a DS subpath', () => {
    expect(
      apply(
        migration,
        "import '@wallarm-org/design-system/theme';\nconst example = <h1 className='text-xl' />;",
      ).reports,
    ).toEqual([`1:${HINT}`]);
  });
});
