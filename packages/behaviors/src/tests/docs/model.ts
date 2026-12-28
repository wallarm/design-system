// The docs model (K-docs): every primitive and behavior module of the package, read from the TS
// program (TSDoc, types, the part reference) and the runtime exports (schemas, agent surfaces,
// generated parts). `scripts/docs.ts` renders it to `docs/**` and `dist/metadata/behaviors.json`.
// TypeScript 7 has no JS API, so the program is ts-morph's (its bundled TypeScript).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';

import { type Symbol as MorphSymbol, type Node, SyntaxKind, type Type } from 'ts-morph';

import * as core from '../../index';
import { isRecord, prop } from '../../kernel/narrow';
import { slotName } from '../../kernel/slotAttrs';
import type { PropKind } from '../../kernel/types';
import { PARTS_INFO } from '../../react/createParts';
import * as react from '../../react/index';
import { type PartRef, partReference, projectFor } from './partReference';

export type { PartRef } from './partReference';

export type Stability = 'stable' | 'experimental';

export interface PrimitiveDoc {
  name: string;
  summary: string;
  stability: Stability;
  example?: string;
  options: { name: string; kind?: PropKind; doc: string }[];
  api: { name: string; doc: string }[];
  reasons: string[];
  parts: PartRef[];
  agent?: { actions: string[]; closed: boolean; reveals: boolean; secret: boolean };
  /** The titles of its part set's tests; a `${…}` in one reads `*`. */
  guarantees: string[];
}

export interface BehaviorDoc {
  name: string;
  file: string;
  summary: string;
  exports: {
    name: string;
    kind: 'function' | 'const' | 'type' | 'interface' | 'class';
    signature: string;
    /** An interface's own members, in order, each as it is declared. */
    members?: { signature: string; doc: string }[];
    doc: string;
    stability: Stability;
    /** The package entry it is imported from, like `./react`. */
    entry: string;
  }[];
}

export interface BehaviorsMetadata {
  version: string;
  primitives: PrimitiveDoc[];
  behaviors: BehaviorDoc[];
  guides: { topic: string; title: string; text: string }[];
  schemas: { listData: object; menuData: object };
}

/** The entries whose modules get a page, by their `exports` key. */
const ENTRIES: Record<string, string> = {
  '.': 'src/index.ts',
  './react': 'src/react/index.ts',
  './testing': 'src/testing/index.ts',
  './agent': 'src/agent/index.ts',
};

const PORT_LINE = /^\/\/ Ported from UI SDK/;
// Porting notes in a header or a summary: where code came from and the tracking ids of its changes.
// They belong in source comments, not in what a reader of the docs sees.
const PROVENANCE =
  /UI SDK|upstream|^Porting note|^Kept local|\bOurs\b|\brecon\b|^Modified:|^Behavior:|\bported\b|\bR\d{2,}\b|\(O\d+\)|`(?:packages|components|popups|motion|platform|react\/src)\/|@ui-sdk\//;

/** `text` without its porting-note sentences (see `PROVENANCE`). */
export const forReaders = (text: string) =>
  text
    .split(/(?<=[.!?])\s+(?=[A-Z`"(])/)
    .filter(sentence => !PROVENANCE.test(sentence))
    .join(' ')
    .trim();
const STABILITY = /\s*@(stable|experimental)\b/g;

const rel = (root: string, file: string) => relative(root, file).split(sep).join('/');
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();
// Code without its comments, for a signature.
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const clip = (text: string, max = 240) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The TSDoc text of a symbol, its tags apart (an inline `@experimental` counts as a tag). */
function docOf(symbol: MorphSymbol): { text: string; tags: Map<string, string> } {
  const target = symbol.isAlias() ? symbol.getAliasedSymbolOrThrow() : symbol;
  const compiler = target.compilerSymbol;
  const decl = target.getDeclarations()[0];
  if (!decl) return { text: '', tags: new Map() };
  const checker = decl.getProject().getTypeChecker().compilerObject;
  const raw = compiler
    .getDocumentationComment(checker)
    .map(part => part.text)
    .join('');
  const tags = new Map<string, string>();
  for (const tag of compiler.getJsDocTags(checker)) {
    tags.set(tag.name, (tag.text ?? []).map(part => part.text).join(''));
  }
  for (const [, name = ''] of raw.matchAll(STABILITY)) tags.set(name, '');
  return { text: raw.replace(STABILITY, '').trim(), tags };
}

const stabilityOf = (tags: Map<string, string>): Stability =>
  tags.has('stable') ? 'stable' : 'experimental';

/** Each export of each entry, with its declaration: `[exported name, symbol, declaration]`. */
function entryExports(root: string) {
  const project = projectFor(join(root, 'src/index.ts'));
  const found = new Map<string, { symbol: MorphSymbol; decl: Node; entry: string }>();
  for (const [entry, path] of Object.entries(ENTRIES)) {
    const file =
      project.getSourceFile(join(root, path)) ?? project.addSourceFileAtPath(join(root, path));
    project.resolveSourceFileDependencies();
    for (const symbol of file.getExportSymbols()) {
      const target = symbol.isAlias() ? symbol.getAliasedSymbolOrThrow() : symbol;
      const decl = target.getDeclarations()[0];
      if (decl && !found.has(symbol.getName())) {
        found.set(symbol.getName(), { symbol, decl, entry });
      }
    }
  }
  return found;
}

/** The exports whose type is a primitive (`config` and `create`), by name. */
function primitiveExports(exports: ReturnType<typeof entryExports>) {
  return [...exports].filter(([, { decl }]) => {
    if (!decl.isKind(SyntaxKind.VariableDeclaration)) return false;
    const type = decl.getType();
    return Boolean(type.getProperty('config') && type.getProperty('create'));
  });
}

/** The properties of `type`, across a union's members, first one per name. */
function propertiesOf(type: Type): MorphSymbol[] {
  const byName = new Map<string, MorphSymbol>();
  for (const member of type.isUnion() ? type.getUnionTypes() : [type]) {
    for (const property of member.getProperties()) {
      if (docOf(property).tags.has('internal')) continue;
      const known = byName.get(property.getName());
      if (!known || (!docOf(known).text && docOf(property).text)) {
        byName.set(property.getName(), property);
      }
    }
  }
  return [...byName.values()];
}

/** A primitive's options and api types, from `create(options, id): Instance`. */
function primitiveTypes(decl: Node) {
  const type = decl.getType();
  const create = type.getPropertyOrThrow('create').getTypeAtLocation(decl);
  const signature = create.getCallSignatures()[0];
  const options = signature?.getParameters()[0]?.getTypeAtLocation(decl);
  const api = signature?.getReturnType().getProperty('api')?.getTypeAtLocation(decl);
  return { options, api };
}

/** The reasons a primitive's option callbacks report: each `details.reason` literal. */
function reasonsOf(options: Type | undefined, at: Node): string[] {
  const reasons = new Set<string>();
  for (const property of options ? propertiesOf(options) : []) {
    const type = property.getTypeAtLocation(at).getNonNullableType();
    for (const fn of type.isUnion() ? type.getUnionTypes() : [type]) {
      for (const signature of fn.getCallSignatures()) {
        for (const parameter of signature.getParameters()) {
          const reason = parameter
            .getTypeAtLocation(at)
            .getProperty('reason')
            ?.getTypeAtLocation(at);
          for (const literal of reason?.isUnion()
            ? reason.getUnionTypes()
            : reason
              ? [reason]
              : []) {
            const value = literal.getLiteralValue();
            if (typeof value === 'string') reasons.add(value);
          }
        }
      }
    }
  }
  return [...reasons].sort();
}

const PROP_KINDS = [
  'string',
  'number',
  'boolean',
  'list',
  'value',
  'callback',
  'action',
  'id',
  'key',
] as const satisfies readonly PropKind[];

// A schema entry read off a runtime export: a kind, or a spec with one.
const kindOf = (spec: unknown): PropKind | undefined => {
  const kind = typeof spec === 'string' ? spec : prop(spec, 'kind');
  return PROP_KINDS.find(known => known === kind);
};

/** The file's own header: its `//` lines before the first statement, the port line left out. */
function headerOf(decl: Node): string {
  const file = decl.getSourceFile();
  const first = file.getStatements()[0];
  if (!first) return '';
  const ranges = first.getLeadingCommentRanges();
  // `//` lines, and a `/* */` block that another comment follows (the last one is the statement's).
  return ranges
    .filter(
      (range, i) => range.getKind() === SyntaxKind.SingleLineCommentTrivia || i < ranges.length - 1,
    )
    .map(range => range.getText())
    .filter(text => !PORT_LINE.test(text))
    .map(text =>
      text
        .replace(/\*\/\s*$/, '')
        .replace(/^\/\*\*?/, '')
        .replace(/^\s*\*\s?|^\/\/\s?/gm, ''),
    )
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const firstSentence = (text: string) =>
  oneLine(text).match(/^.*?[.!?](?=\s|$)/)?.[0] ?? oneLine(text);

function signatureOf(name: string, decl: Node): string {
  if (decl.isKind(SyntaxKind.FunctionDeclaration)) {
    const body = decl.getBody();
    const text = body ? decl.getText().slice(0, body.getStart() - decl.getStart()) : decl.getText();
    return clip(oneLine(code(text).replace(/^export\s+(default\s+)?/, '')));
  }
  if (decl.isKind(SyntaxKind.InterfaceDeclaration) || decl.isKind(SyntaxKind.ClassDeclaration)) {
    const head = code(decl.getText()).split('{')[0] ?? '';
    return clip(oneLine(head.replace(/^export\s+/, '')));
  }
  // A type is its whole text: a clipped union hides the members a reader picks from.
  if (decl.isKind(SyntaxKind.TypeAliasDeclaration)) {
    return oneLine(code(decl.getText()).replace(/^export\s+/, ''));
  }
  const typeNode = decl.asKind(SyntaxKind.VariableDeclaration)?.getTypeNode();
  const type = typeNode ? typeNode.getText() : decl.getType().getText(decl);
  return clip(oneLine(`const ${name}: ${type}`));
}

/** An interface's own members (its `extends` is in the signature), `@internal` ones left out. */
function membersOf(decl: Node) {
  const members = decl.asKind(SyntaxKind.InterfaceDeclaration)?.getMembers() ?? [];
  return members.flatMap(member => {
    const symbol = member.getSymbol();
    const { text, tags } = symbol ? docOf(symbol) : { text: '', tags: new Map() };
    if (tags.has('internal')) return [];
    const signature = clip(oneLine(code(member.getText())).replace(/;$/, ''));
    return [{ signature, doc: oneLine(text) }];
  });
}

function exportKind(decl: Node): BehaviorDoc['exports'][number]['kind'] {
  if (decl.isKind(SyntaxKind.FunctionDeclaration)) return 'function';
  if (decl.isKind(SyntaxKind.InterfaceDeclaration)) return 'interface';
  if (decl.isKind(SyntaxKind.TypeAliasDeclaration)) return 'type';
  if (decl.isKind(SyntaxKind.ClassDeclaration)) return 'class';
  return 'const';
}

const pageName = (file: string) => basename(file).replace(/\.tsx?$/, '');

/** Behavior modules: every entry module that defines no primitive and isn't a part set. */
function behaviorModules(root: string, exports: ReturnType<typeof entryExports>) {
  const primitiveFiles = new Set(
    primitiveExports(exports).map(([, { decl }]) => decl.getSourceFile().getFilePath()),
  );
  const modules = new Map<string, [string, { symbol: MorphSymbol; decl: Node; entry: string }][]>();
  for (const entry of exports) {
    const file = entry[1].decl.getSourceFile().getFilePath();
    if (primitiveFiles.has(file) || rel(root, file).startsWith('src/react/parts/')) continue;
    modules.set(file, [...(modules.get(file) ?? []), entry]);
  }
  return modules;
}

/**
 * What lacks the TSDoc the docs need: a primitive's summary, each option's doc, and a behavior
 * module's header (its `//` lines, else its first export's TSDoc). Paths are package-relative.
 */
export function missingDocs(root: string): string[] {
  const exports = entryExports(root);
  const missing: string[] = [];
  for (const [name, { symbol, decl }] of primitiveExports(exports)) {
    const file = rel(root, decl.getSourceFile().getFilePath());
    if (!docOf(symbol).text) missing.push(`${file}: ${name} has no summary`);
    const { options } = primitiveTypes(decl);
    for (const option of options ? propertiesOf(options) : []) {
      if (!docOf(option).text) {
        missing.push(`${file}: ${name} option ${option.getName()} has no doc`);
      }
    }
  }
  for (const [file, members] of behaviorModules(root, exports)) {
    const [first] = members;
    if (!first) continue;
    if (!headerOf(first[1].decl) && !docOf(first[1].symbol).text) {
      missing.push(`${rel(root, file)}: no header comment`);
    }
  }
  return missing.sort();
}

const pascalSlot = (slot: string) =>
  slot.replace(/(^|-)(\w)/g, (_, _dash: string, c: string) => c.toUpperCase());

/**
 * The name `/react` exports a part under, or `''`. The generated component itself when `/react`
 * exports it (`Root as TreeRoot`); a part `/react` wraps (`Tree`'s `Item`) by the wrapper's name,
 * `<root export without Root><Slot>` or `<set><Slot>` (`TreeItem`, `ToastTitle`), and a slot named
 * like its set by `<set>Root` (`toast` → `ToastRoot`).
 */
function partExport(
  part: { slot: string; set?: string; component?: unknown },
  info: { slot: string; set?: string; component?: unknown }[],
  exportName: Map<unknown, string>,
): string {
  const own = exportName.get(part.component);
  if (own) return own;
  if (!part.set) return '';
  const root = info.find(p => p.slot === 'root' && p.set === part.set);
  const rootName = root ? exportName.get(root.component) : undefined;
  const slot = pascalSlot(part.slot);
  const prefixes = [rootName?.endsWith('Root') ? rootName.slice(0, -4) : undefined, part.set];
  const exported = new Set(exportName.values());
  for (const prefix of prefixes) {
    if (!prefix) continue;
    const name = slot === prefix ? `${prefix}Root` : `${prefix}${slot}`;
    if (exported.has(name)) return name;
  }
  return '';
}

// A test call at the start of a line, its title on it or on the next one.
const TEST_TITLE = /^\s*(?:it|test)\(\s*(['"`])(.+?)\1,/gm;

/** The titles of the tests beside the parts of the primitive defined in `file`, each once. */
function guaranteesOf(root: string, file: string): string[] {
  const dir = join(root, 'src/react/parts', basename(dirname(file)));
  if (!existsSync(dir)) return [];
  const titles = readdirSync(dir)
    .filter(name => name.endsWith('.test.tsx'))
    .sort()
    .flatMap(name => [...readFileSync(join(dir, name), 'utf8').matchAll(TEST_TITLE)])
    .map(([, quote, title = '']) =>
      quote === '`' ? title.replace(/\$\{[^}]*\}/g, '*').replace(/\\`/g, '`') : title,
    );
  return [...new Set(titles)];
}

/** What the docs read off a primitive export at runtime, or `undefined` when it isn't one. */
function runtimePrimitive(value: unknown) {
  const name = prop(value, 'name');
  const schema = prop(value, 'schema');
  const config = prop(value, 'config');
  const slots = prop(config, 'slots');
  if (!isRecord(value) || typeof name !== 'string' || !isRecord(schema) || !isRecord(slots)) {
    return;
  }
  return { key: value, name, schema, slots, agent: prop(config, 'agent') };
}

/** The docs model of the package at `root`. */
export async function buildMetadata(root: string): Promise<BehaviorsMetadata> {
  const exports = entryExports(root);
  // Each part set fills PARTS_INFO as its module loads. The package is `"sideEffects":
  // ["*.css"]`, so a bare import of the entry is dropped; reading the namespace keeps it.
  if (Object.keys(react).length === 0) throw new Error('the React parts did not load');
  // The name `/react` exports each generated part under: its displayName follows the DS data-slot
  // (`TreeViewRoot`), the export may not (`TreeRoot`). A part `/react` re-wraps keeps no name.
  const exportName = new Map<unknown, string>();
  for (const [key, value] of Object.entries(react)) {
    if (!exportName.has(value)) exportName.set(value, key);
  }
  const primitives: PrimitiveDoc[] = [];
  for (const [name, { symbol, decl }] of primitiveExports(exports)) {
    const primitive = runtimePrimitive(prop(core, name));
    if (!primitive) throw new Error(`${name} is not a primitive at runtime`);
    const file = decl.getSourceFile().getFilePath();
    const { text, tags } = docOf(symbol);
    const { options, api } = primitiveTypes(decl);
    // A primitive with no part set: its slots. A root `/react` renders by hand with `usePart`
    // (`input` → `InputRoot`) is named by that export; one with none (`nativeField`, joined by
    // `useNativeField`) stays unnamed.
    const info =
      PARTS_INFO.get(primitive.key) ??
      Object.keys(primitive.slots).map(slot => ({
        slot,
        displayName: '',
        dataSlot: slotName(primitive.name, slot),
        component: slot === 'root' ? prop(react, `${pascalSlot(name)}Root`) : undefined,
      }));
    const parts = info.map(part => ({
      slot: part.slot,
      component: partExport(part, info, exportName),
      dataSlot: part.dataSlot,
      ...partReference(file, part.slot, primitive.name),
    }));
    const { agent } = primitive;
    primitives.push({
      name,
      summary: forReaders(oneLine(text)) || oneLine(text),
      stability: stabilityOf(tags),
      ...(tags.get('example') ? { example: tags.get('example')?.trim() } : {}),
      options: (options ? propertiesOf(options) : []).map(option => {
        const kind = kindOf(primitive.schema[option.getName()]);
        return {
          name: option.getName(),
          ...(kind ? { kind } : {}),
          doc: oneLine(docOf(option).text),
        };
      }),
      api: (api ? propertiesOf(api) : []).map(member => ({
        name: member.getName(),
        doc: oneLine(docOf(member).text),
      })),
      reasons: reasonsOf(options, decl),
      parts,
      ...(isRecord(agent)
        ? {
            agent: {
              actions: Object.keys(isRecord(agent.actions) ? agent.actions : {}),
              closed: Boolean(agent.closed),
              reveals: Boolean(agent.reveals),
              secret: Boolean(agent.secret),
            },
          }
        : {}),
      guarantees: guaranteesOf(root, file),
    });
  }

  const behaviors: BehaviorDoc[] = [];
  for (const [file, members] of behaviorModules(root, exports)) {
    const [first] = members;
    if (!first) continue;
    behaviors.push({
      name: pageName(file),
      file: rel(root, file),
      summary:
        forReaders(headerOf(first[1].decl)) ||
        forReaders(firstSentence(docOf(first[1].symbol).text)) ||
        firstSentence(docOf(first[1].symbol).text),
      exports: members.map(([name, { symbol, decl, entry }]) => {
        const { text, tags } = docOf(symbol);
        const own = membersOf(decl);
        return {
          name,
          kind: exportKind(decl),
          signature: signatureOf(name, decl),
          ...(own.length ? { members: own } : {}),
          doc: oneLine(text),
          stability: stabilityOf(tags),
          entry,
        };
      }),
    });
  }
  const names = behaviors.map(b => b.name);
  const twice = names.filter((n, i) => names.indexOf(n) !== i);
  if (twice.length) throw new Error(`two behavior modules share a page name: ${twice.join(', ')}`);

  const pkg: unknown = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const version = prop(pkg, 'version');
  if (typeof version !== 'string') throw new Error('package.json has no version');
  return {
    version,
    primitives: primitives.sort((a, b) => a.name.localeCompare(b.name)),
    behaviors: behaviors.sort((a, b) => a.name.localeCompare(b.name)),
    guides: readGuides(root),
    schemas: { listData: core.LIST_DATA_SCHEMA, menuData: core.MENU_DATA_SCHEMA },
  };
}

/**
 * The hand-written guides, `guides/<topic>.md` (X-16): topic is the file name (what MCP
 * `get_behaviors_guide(topic)` takes), title its `# ` heading, text the Markdown after it (a port
 * header comment, an HTML comment on line 1, is left out with the heading).
 */
function readGuides(root: string): BehaviorsMetadata['guides'] {
  const dir = join(root, 'guides');
  return readdirSync(dir)
    .filter(name => name.endsWith('.md'))
    .sort()
    .map(name => {
      const body = readFileSync(join(dir, name), 'utf8').replace(/^<!--.*-->\n/, '');
      const title = /^# (.+)$/m.exec(body)?.[1] ?? '';
      return {
        topic: basename(name, '.md'),
        title,
        text: body.replace(/^# .+\n+/, '').trim(),
      };
    });
}
