import { describe, expect, it } from '@rstest/core';

import { migration } from '../badge-clickable-role';
import { apply } from './harness';

const IMPORT = "import { Badge } from '@wallarm-org/design-system';\n";
const CLICK =
  'Clickable Badge behavior changed: Badge at line 2: now role="button", a tab stop, Enter/Space click it, and the click is no longer stopped: check parents with their own click handler, nested interactive elements and role-based tests';
const CHILD =
  'the child component gets role="button" and tabIndex: if it renders a link or button, move the handler to it or review';

const run = (jsx: string) => apply(migration, `${IMPORT}const example = ${jsx};`);

describe('badge-clickable-role', () => {
  it('reports the changed click behavior without changing source', () => {
    const code = `${IMPORT}const example = <Badge onClick={handleClick}>Active</Badge>;`;
    expect(apply(migration, code)).toEqual({ code, reports: [`1:${CLICK}`] });
  });

  it('reports possible click handlers in spreads', () => {
    expect(run('<Badge {...props} />').reports).toEqual([
      '1:Clickable Badge behavior changed: Badge at line 2: onClick may come from spread props, review manually',
    ]);
  });

  it.each(['<RouterLink />', '<span />', '<a>Link</a>', '{child}'])(
    'flags asChild with %s',
    child => {
      expect(run(`<Badge onClick={handleClick} asChild>${child}</Badge>`).reports).toEqual([
        `1:${CLICK}; ${CHILD}`,
      ]);
    },
  );

  it.each(['<button />', '<input />', '<a href="/">Link</a>'])(
    'recognizes native interactive child %s',
    child => {
      expect(run(`<Badge onClick={handleClick} asChild>${child}</Badge>`).reports).toEqual([
        `1:${CLICK}`,
      ]);
    },
  );

  it('does not treat asChild false as slotting', () => {
    expect(
      run('<Badge onClick={handleClick} asChild={false}><RouterLink /></Badge>').reports,
    ).toEqual([`1:${CLICK}`]);
  });

  it.each([
    '<Badge {...props} onClick={handler} />',
    '<Badge onClick={handler} {...props} />',
    '<Badge onClick={enabled ? handler : undefined} />',
  ])('reports uncertain handler %s', jsx => {
    expect(run(jsx).reports).toEqual([`1:${CLICK}`]);
  });

  it('ignores passive badges and local bindings shadowing imports', () => {
    expect(run('<Badge>Active</Badge>').reports).toEqual([]);
    expect(
      apply(migration, `${IMPORT}const Example = ({ Badge }) => <Badge onClick={handler} />;`)
        .reports,
    ).toEqual([]);
    expect(
      apply(
        migration,
        'const Badge = props => <div />; const example = <Badge onClick={handler} />;',
      ).reports,
    ).toEqual([]);
  });

  it.each([
    ["import { Badge as B } from '@wallarm-org/design-system';", 'B'],
    ["import { Badge } from '@wallarm-org/design-system/Badge';", 'Badge'],
    ["import * as DS from '@wallarm-org/design-system';", 'DS.Badge'],
  ])('follows %s', (source, tag) => {
    expect(
      apply(migration, `${source}\nconst example = <${tag} onClick={handler} />;`).reports,
    ).toEqual([`1:${CLICK.replace('Badge at line', `${tag} at line`)}`]);
  });
});
