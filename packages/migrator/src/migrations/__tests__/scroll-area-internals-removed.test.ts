import { readFileSync } from 'node:fs';

import { describe, expect, it } from '@rstest/core';

import { migrateSource } from '../../lib/runner';
import { migration } from '../scroll-area-internals-removed';

const run = (text: string) =>
  migrateSource({ text, fileName: 'consumer.tsx', migrations: [migration] });
describe('scroll-area-internals-removed', () => {
  it('reports the fixture without changing source, including JSX markers', () => {
    const source = readFileSync(
      new URL('../__fixtures__/scroll-area-internals-removed/selectors.input.tsx', import.meta.url),
      'utf8',
    );
    const result = run(source);
    expect(result.code).toBe(source);
    expect(result.manual).toHaveLength(3);
    expect(result.manual.map(item => item.message).join('\n')).toContain('deprecated no-op');
  });
  it('recognizes named aliases, namespaces and family subpaths', () => {
    for (const [declaration, tag] of [
      ["import { CodeSnippetContent as C } from '@wallarm-org/design-system';", 'C'],
      ["import * as DS from '@wallarm-org/design-system';", 'DS.CodeSnippetContent'],
      [
        "import * as Code from '@wallarm-org/design-system/CodeSnippet';",
        'Code.CodeSnippetContent',
      ],
    ]) {
      const code = `${declaration} const view = <${tag} nativeScroll={false} />;`;
      expect(run(code).code).toBe(code);
      expect(run(code).manual).toHaveLength(1);
    }
  });
  it('finds legacy selectors in strings, templates and JSX attributes', () => {
    for (const source of [
      'const selector = `[data-part=viewport]`;',
      'const selector = `${root}--scrollbar--thumb`;',
      'const view = <div data-testid="table--container--row" />;',
      'const selector = "[data-scope=scroll-area]";',
    ]) {
      expect(run(source).code).toBe(source);
      expect(run(source).manual).toHaveLength(1);
    }
  });
  it('ignores native viewport ids, unrelated components and type-only imports', () => {
    for (const source of [
      'const selector = "table--container--viewport";',
      'const selector = "tabs--list-viewport";',
      "import { CodeSnippetContent } from './local'; const view = <CodeSnippetContent nativeScroll />;",
      "import type { CodeSnippetContent } from '@wallarm-org/design-system';",
      "import { CodeSnippetContent } from '@wallarm-org/design-system'; const view = <CodeSnippetContent />;",
    ]) {
      expect(run(source).manual).toHaveLength(0);
    }
  });
  it('reports overlay selectors and native body props without rewriting the fixture', () => {
    const source = readFileSync(
      new URL('../__fixtures__/scroll-area-internals-removed/overlays.input.tsx', import.meta.url),
      'utf8',
    );
    const result = run(source);
    expect(result.code).toBe(source);
    expect(result.manual).toHaveLength(15);
    expect(result.manual.map(item => item.message).join('\n')).toContain('native div');
  });
  it('reports NotificationCenterBody aliases, namespaces and spreads', () => {
    for (const [declaration, tag] of [
      ["import { NotificationCenterBody as Body } from '@wallarm-org/design-system';", 'Body'],
      [
        "import * as DS from '@wallarm-org/design-system/NotificationCenter';",
        'DS.NotificationCenterBody',
      ],
    ]) {
      for (const props of ['ids={{}}', 'asChild', '{...props}']) {
        const source = `${declaration} const view = <${tag} ${props} />;`;
        expect(run(source).code).toBe(source);
        expect(run(source).manual).toHaveLength(1);
      }
    }
    expect(
      run(
        "import { NotificationCenterBody } from './local'; const view = <NotificationCenterBody asChild />;",
      ).manual,
    ).toHaveLength(0);
    expect(
      run(
        "import { NotificationCenterBody } from '@wallarm-org/design-system'; const view = <NotificationCenterBody />;",
      ).manual,
    ).toHaveLength(0);
  });
});
