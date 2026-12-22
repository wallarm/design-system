// Gate (R219): the checkable API_CONVENTIONS.md rules, as a source scan with no TypeScript program
// (cheap, like noArk.test.ts): keyed details names (§4), details that carry `source` (§2), no
// `error` prop (§10), no method-syntax callbacks (§2).

import { describe, expect, it } from '@rstest/core';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { labTwins } from '../../../scripts/dsFolder';
import type { CalendarApplyButtonProps, CalendarResetButtonProps } from '../components/Calendar';
import type {
  FileUploadItemActionProps,
  FileUploadItemDeleteTriggerProps,
  FileUploadItemReplaceTriggerProps,
  FileUploadTriggerProps,
} from '../components/FileUpload';
import type { HoverCardActionProps } from '../components/HoverCard';
import type { SegmentedControlButtonProps } from '../components/SegmentedControl';
import type {
  SegmentedTabsButtonProps,
  SegmentedTabsTriggerButtonProps,
} from '../components/SegmentedTabs';
import type { SelectApplyProps, SelectButtonProps, SelectCancelProps } from '../components/Select';
import type { TabsButtonProps } from '../components/Tabs';

const LAB = resolve(__dirname, '..');
const BEHAVIORS = resolve(__dirname, '../../../../behaviors/src');

// A details name is a state key with a REQUIRED verb, or a verb-less action / notification name.
// State keys: the §1 keys of every twin (Value, Open, Checked, Expanded, Status, Page, PageSize,
// Step, Month, Zoom, Crop, Query, Positions, Edges, Selection, Viewport), plus Width (Drawer),
// Focus (NumberInput) and Highlight (DropdownMenu, Select).
// Verb-less: Highlight (the ListHighlightDetails aliases of Listbox, TreeView, Select), ResizeStart
// (Drawer), ItemSelect (DropdownMenu, Command), FileReject (FileUpload), LoadChildren (Select).
const DETAILS_NAME =
  /^[A-Z][A-Za-z]*?(?:(?:Value|Open|Checked|Expanded|Status|Page|PageSize|Step|Month|Zoom|Crop|Query|Positions|Edges|Selection|Viewport|Width|Focus|Highlight)(?:Change|Commit|Invalid)|Highlight|ResizeStart|ItemSelect|FileReject|LoadChildren)Details$/;

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });

const isSource = (path: string) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path);

/** Type names exported from `<root>/*\/index.ts`. */
const exportedTypes = (source: string): string[] => {
  const names: string[] = [];
  for (const [, typeOnly, body] of source.matchAll(/export\s+(type\s+)?\{([^}]*)\}/g)) {
    for (const raw of (body ?? '').split(',')) {
      const spec = raw.trim();
      if (!spec) continue;
      const isType = Boolean(typeOnly) || spec.startsWith('type ');
      const name = spec
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/)
        .pop()
        ?.trim();
      if (isType && name) names.push(name);
    }
  }
  for (const [, name] of source.matchAll(/export\s+(?:type|interface)\s+(\w+)/g)) {
    if (name) names.push(name);
  }
  return names;
};

const unkeyedDetails = (root: string): string[] =>
  labTwins(root)
    .map(twin => join(root, twin, 'index.ts'))
    .flatMap(file => {
      return exportedTypes(readFileSync(file, 'utf8'))
        .filter(name => name.endsWith('Details') && !DETAILS_NAME.test(name))
        .map(name => `${relative(root, file)}: ${name}`);
    });

const scan = (files: string[], root: string, pattern: RegExp): string[] =>
  files.flatMap(file =>
    readFileSync(file, 'utf8')
      .split('\n')
      .flatMap((line, i) => (pattern.test(line) ? [`${relative(root, file)}:${i + 1}`] : [])),
  );

// Only a declared optional prop. `error:` is an object key (Toast's icon map, Field's kernel `ids`
// options, a story's `argTypes` for its DS half), and stories are skipped.
const errorProps = (root: string): string[] =>
  scan(
    walk(root).filter(path => isSource(path) && !/\.stories\.tsx?$/.test(path)),
    root,
    /^\s*error\?:/,
  );

const methodCallbacks = (roots: string[], base: string): string[] =>
  scan(
    roots.flatMap(root => walk(root).filter(isSource)),
    base,
    /^\s*on[A-Z]\w*\?\(/,
  );

/** A declaration's text from `start`: to the brace that closes it, or the `;` outside braces. */
const declaration = (source: string, start: number): string => {
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    const char = source[i];
    if (char === '{') depth++;
    else if (char === '}' && --depth === 0 && /^export\s+interface/.test(source.slice(start))) {
      return source.slice(start, i + 1);
    } else if (char === ';' && depth === 0) return source.slice(start, i + 1);
  }
  return source.slice(start);
};

// Details that are no change's or notification's: what a loader gets, and two details-only DOM
// callbacks whose `event` already says how (agent toolkit Task 1 ruling).
const SOURCELESS_DETAILS = new Set([
  'SelectLoadChildrenDetails',
  'DrawerResizeStartDetails',
  'CommandItemSelectDetails',
]);

/** Exported lab `…Details` types that neither build on the kernel's details nor carry `source`. */
const sourcelessDetails = (root: string): string[] => {
  const bodies = new Map<string, { body: string; at: string }>();
  for (const file of walk(root).filter(isSource)) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/export\s+(?:type|interface)\s+(\w+Details)\b/g)) {
      const name = match[1] ?? '';
      bodies.set(name, { body: declaration(source, match.index ?? 0), at: relative(root, file) });
    }
  }
  const carries = (name: string): boolean => {
    const body = bodies.get(name)?.body ?? '';
    if (/\b(?:ChangeDetails|CommitDetails)<|\bListHighlightDetails\b|\bsource\b/.test(body)) {
      return true;
    }
    // An alias of another lab details type carries what that one does.
    const alias = /=\s*(\w+Details)\s*;\s*$/.exec(body)?.[1];
    return alias !== undefined && alias !== name && carries(alias);
  };
  return [...bodies]
    .filter(([name]) => !SOURCELESS_DETAILS.has(name) && !carries(name))
    .map(([name, { at }]) => `${at}: ${name}`);
};

const temp = (files: Record<string, string>): string => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-conventions-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
};

describe('conventions scan', () => {
  it('flags an unkeyed details name and a verb-less value details name', () => {
    const dir = temp({
      'Foo/index.ts': "export { Foo, type FooChangeDetails } from './Foo';\n",
      'Bar/index.ts': "export type { BarValueDetails, BarValueChangeDetails } from './Bar';\n",
      'Baz/index.ts': "export { type BazOpenChangeDetails as BazCloseDetails } from './Baz';\n",
    });
    expect(unkeyedDetails(dir).sort()).toEqual([
      'Bar/index.ts: BarValueDetails',
      'Baz/index.ts: BazCloseDetails',
      'Foo/index.ts: FooChangeDetails',
    ]);
  });

  it('accepts every current lab details name and rejects the old ones', () => {
    for (const name of [
      'CheckboxCheckedChangeDetails',
      'DropdownMenuCheckboxItemCheckedChangeDetails',
      'DrawerResizeStartDetails',
      'DrawerWidthCommitDetails',
      'NumberInputValueInvalidDetails',
      'NumberInputFocusChangeDetails',
      'ListboxHighlightDetails',
      'CommandItemSelectDetails',
      'FileUploadFileRejectDetails',
      'SelectLoadChildrenDetails',
      'PaginationPageSizeChangeDetails',
    ]) {
      expect(DETAILS_NAME.test(name)).toBe(true);
    }
    for (const name of [
      'CheckboxChangeDetails',
      'CheckboxGroupChangeDetails',
      'SwitchChangeDetails',
      'RadioGroupChangeDetails',
      'SegmentedControlChangeDetails',
      'SegmentedTabsChangeDetails',
      'TabsChangeDetails',
      'TooltipChangeDetails',
      'AccordionChangeDetails',
      'ToggleGroupChangeDetails',
      'ListboxChangeDetails',
      'SliderChangeDetails',
      'SliderEndDetails',
      'DropdownMenuChangeDetails',
      'DropdownMenuRadioGroupChangeDetails',
      'PopoverChangeDetails',
      'SelectChangeDetails',
      'TreeSelectDetails',
      'TreeCheckDetails',
      'TreeExpandDetails',
      'FooValueDetails',
    ]) {
      expect(DETAILS_NAME.test(name)).toBe(false);
    }
  });

  it('flags a details type without source, not one built on the kernel details or an alias', () => {
    const dir = temp({
      'A/A.tsx': [
        'export interface ACommitDetails {\n  reason: string;\n  event?: Event;\n}',
        'export type AValueChangeDetails = ChangeDetails<string>;',
        'export type BValueChangeDetails = AValueChangeDetails;',
        'export type ACropChangeDetails = {\n  reason: string;\n  source: ChangeSource;\n};',
      ].join('\n'),
    });
    expect(sourcelessDetails(dir)).toEqual(['A/A.tsx: ACommitDetails']);
  });

  it('flags an optional error prop, not an error object key or a story argType', () => {
    const dir = temp({
      'Foo/Foo.tsx': 'interface FooProps {\n  error?: boolean;\n}\n',
      'Bar/Bar.tsx':
        'const icons = {\n  error: { component: Icon },\n};\nconst ids = {\n  error: () => ids.errorText,\n};\n',
      'Bar/Bar.stories.tsx': "argTypes: {\n  error: { control: 'boolean' },\n},\n",
      'Bar/Bar.test.tsx': 'interface P {\n  error?: boolean;\n}\n',
    });
    expect(errorProps(dir)).toEqual(['Foo/Foo.tsx:2']);
  });

  it('flags a method-syntax callback, not a property-syntax one', () => {
    const dir = temp({
      'options.ts':
        'interface FooOptions {\n  onFoo?(x: string): void;\n  onBar?: (x: string) => void;\n}\n',
    });
    expect(methodCallbacks([dir], dir)).toEqual(['options.ts:2']);
  });
});

describe('conventions gate', () => {
  it('finds the twins', () => {
    // A moved root would pass the details checks below on no twins.
    expect(labTwins(join(LAB, 'components')).length).toBeGreaterThanOrEqual(117);
  });

  it('every exported lab details type is keyed (§4)', () => {
    expect(unkeyedDetails(join(LAB, 'components'))).toEqual([]);
  });

  it('every exported details type carries source (§2)', () => {
    expect(sourcelessDetails(LAB)).toEqual([]);
  });

  it('no lab source uses `max-w-none`: the theme makes it the 0 spacing token', () => {
    // `--spacing-none: 0px` turns `max-w-none` into `max-width: 0`; write `max-w-[none]`.
    const offenders = walk(LAB)
      .filter(isSource)
      .filter(file => /\bmax-w-none\b/.test(readFileSync(file, 'utf8')))
      .map(file => relative(LAB, file));
    expect(offenders).toEqual([]);
  });

  it('no lab source declares an error prop (§10)', () => {
    expect(errorProps(LAB)).toEqual([]);
  });

  it('no lab, primitive, React part or behavior source declares a method-syntax callback (§2)', () => {
    // behaviors `src/contract/**` and `src/tests/**` are exempt: adapter-contract fixtures
    // (adapterContract.ts, tests/togglePrimitive.ts), not primitive options a component exposes.
    // `react` holds the React parts moved out of `primitives` (R230).
    const roots = [
      LAB,
      join(BEHAVIORS, 'primitives'),
      join(BEHAVIORS, 'behaviors'),
      join(BEHAVIORS, 'react'),
    ];
    expect(methodCallbacks(roots, resolve(LAB, '../../..'))).toEqual([]);
  });
});

describe('Button-derived parts (§8, R223)', () => {
  it('have no `as`: asChild is the one polymorphism prop', () => {
    type HasAs<P> = 'as' extends keyof P ? true : false;
    // A part that still takes `as` makes its entry `true` and fails typecheck.
    const none: [
      HasAs<CalendarApplyButtonProps>,
      HasAs<CalendarResetButtonProps>,
      HasAs<FileUploadItemActionProps>,
      HasAs<FileUploadItemDeleteTriggerProps>,
      HasAs<FileUploadItemReplaceTriggerProps>,
      HasAs<FileUploadTriggerProps>,
      HasAs<HoverCardActionProps>,
      HasAs<SegmentedControlButtonProps>,
      HasAs<SegmentedTabsButtonProps>,
      HasAs<SegmentedTabsTriggerButtonProps>,
      HasAs<SelectApplyProps>,
      HasAs<SelectButtonProps>,
      HasAs<SelectCancelProps>,
      HasAs<TabsButtonProps>,
    ] = [
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
    ];
    expect(none.every(has => !has)).toBe(true);
  });
});
