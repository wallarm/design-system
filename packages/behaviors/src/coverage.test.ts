// The coverage matrix (X-02, R309): every primitive `.` exports has a
// checkPattern test, a fixture, horizontal keys or a reason it has none, and
// an agent surface, unless `coverageExemptions.ts` excuses it; and every
// exemption is still needed (shrink-only).

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from '@rstest/core';

import * as root from './index';
import { isRecord, prop } from './kernel/narrow';
import { exempt, PRIMITIVE_EXEMPTIONS } from './tests/coverageExemptions';
import { FIXTURES } from './tests/fixtures';

afterEach(() => {
  document.body.replaceChildren();
});

type AnyPrimitive = { config: { agent?: unknown }; create: unknown };
const isPrimitive = (value: unknown): value is AnyPrimitive =>
  isRecord(prop(value, 'config')) && typeof prop(value, 'create') === 'function';

const PRIMITIVES = Object.entries<unknown>(root).filter((entry): entry is [string, AnyPrimitive] =>
  isPrimitive(entry[1]),
);

// A parts folder's export names (`createParts(<name>,` or `createPartSet(<name>,` in its non-test
// `.tsx`), when one of its tests runs checkPattern.
const PARTS = join(__dirname, 'react/parts');
const patterned = new Set(
  readdirSync(PARTS).flatMap(folder => {
    const files = readdirSync(join(PARTS, folder));
    const read = (file: string) => readFileSync(join(PARTS, folder, file), 'utf8');
    const tested = files.some(
      file => file.endsWith('.test.tsx') && read(file).includes('checkPattern('),
    );
    if (!tested) return [];
    return files
      .filter(file => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
      .flatMap(file =>
        [...read(file).matchAll(/create(?:Parts|PartSet)\((\w+),/g)].map(match => match[1] ?? ''),
      );
  }),
);

const throws = async (run: () => unknown) => {
  try {
    await run();
    return false;
  } catch {
    return true;
  }
};

describe('coverage', () => {
  it('every primitive has a checkPattern test, a fixture, keys or a "not horizontal" reason, and an agent key', () => {
    const missing = PRIMITIVES.flatMap(([name, primitive]) => [
      ...(patterned.has(name) || exempt(name, 'pattern') ? [] : [`${name}: no checkPattern test`]),
      ...(FIXTURES[name] ? [] : [`${name}: no fixture`]),
      ...(FIXTURES[name]?.keys.length || exempt(name, 'direction')
        ? []
        : [`${name}: no horizontal keys and no reason`]),
      ...(primitive.config.agent !== undefined || exempt(name, 'agent')
        ? []
        : [`${name}: no agent key`]),
    ]);
    expect(missing).toEqual([]);
    expect(Object.keys(FIXTURES).filter(name => !PRIMITIVES.some(([own]) => own === name))).toEqual(
      [],
    );
  });

  it('every exemption is still needed (shrink-only)', async () => {
    const stale: string[] = [];
    for (const [name, entries] of Object.entries(PRIMITIVE_EXEMPTIONS)) {
      const primitive = PRIMITIVES.find(([own]) => own === name)?.[1];
      const entry = FIXTURES[name];
      if (!primitive || !entry) {
        stale.push(`${name}: not a primitive with a fixture`);
        continue;
      }
      const checks = entries.map(({ check }) => check);
      if (new Set(checks).size !== checks.length) stale.push(`${name}: a check exempted twice`);
      for (const { check } of entries) {
        const needed =
          check === 'pattern'
            ? !patterned.has(name)
            : check === 'agent'
              ? primitive.config.agent === undefined
              : check === 'server'
                ? await throws(() => entry.server())
                : !entry.keys.length || (await throws(() => entry.direction()));
        if (!needed) stale.push(`${name}: ${check}`);
      }
    }
    expect(stale).toEqual([]);
  });
});
