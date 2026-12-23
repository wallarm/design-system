// The part reference (L3-01, R318): what a primitive's slot shows a stylesheet — its role, the
// `data-*` attributes and the CSS variables — read from the slot's definition with the TS AST.
// References are followed to a fixed point inside a file and one file deep into imported helpers
// (`bind: ctx.api.bindContent` → `pushLayer` in layers.ts → `--layer-index`), so a string the slot
// may write is listed even when a kernel helper writes it. It over-approximates; `partDrift.test.ts`
// checks that a rendered part shows nothing beyond it.

import { type Node, Project, type SourceFile, SyntaxKind } from 'ts-morph';
import { dirname, join, resolve } from 'node:path';

/** One part of a primitive, as the docs and `behaviors.json` describe it. */
export interface PartRef {
  slot: string;
  component: string;
  dataSlot: string;
  role?: string;
  states: string[];
  vars: string[];
}

// `data-slot` is the part's name, not a state (the listbox engine reads it for a dev warning).
const STATE = /^data-(?!slot$)[a-z][a-z0-9-]*$/;
const VAR = /^--[a-z][a-z0-9-]*$/;
// A variable declared inside a style string, like `left:4px;--canvas-zoom:${zoom}`.
const STYLE_VAR = /(?:^|;)\s*(--[a-z][a-z0-9-]*)\s*:/g;

const projects = new Map<string, Project>();

/** One ts-morph project per package (the `tsconfig.json` above `file`), made on first use. */
export function projectFor(file: string): Project {
  let dir = dirname(resolve(file));
  for (;;) {
    const known = projects.get(dir);
    if (known) return known;
    const config = join(dir, 'tsconfig.json');
    try {
      const project = new Project({ tsConfigFilePath: config, skipAddingFilesFromTsConfig: true });
      projects.set(dir, project);
      return project;
    } catch {
      const up = dirname(dir);
      if (up === dir) throw new Error(`no tsconfig.json above ${file}`);
      dir = up;
    }
  }
}

const sourceOf = (file: string) => {
  const project = projectFor(file);
  return project.getSourceFile(file) ?? project.addSourceFileAtPath(file);
};

/** The `definePrimitive({ … })` config objects of a file. */
const configs = new WeakMap<SourceFile, Node[]>();
function configsOf(file: SourceFile): Node[] {
  let found = configs.get(file);
  if (!found) {
    found = file
      .getDescendantsOfKind(SyntaxKind.CallExpression)
      .filter(c => c.getExpression().getText() === 'definePrimitive')
      .flatMap(c => c.getArguments()[0]?.asKind(SyntaxKind.ObjectLiteralExpression) ?? []);
    configs.set(file, found);
  }
  return found;
}

const keyName = (node: Node) => {
  const name = node.asKind(SyntaxKind.PropertyAssignment)?.getNameNode();
  if (!name) return undefined;
  return name.asKind(SyntaxKind.StringLiteral)?.getLiteralText() ?? name.getText();
};

const init = (p: Node | undefined) => p?.asKind(SyntaxKind.PropertyAssignment)?.getInitializer();

const property = (object: Node | undefined, name: string) =>
  object
    ?.asKind(SyntaxKind.ObjectLiteralExpression)
    ?.getProperties()
    .find(p => keyName(p) === name || p.asKind(SyntaxKind.MethodDeclaration)?.getName() === name);

const declarationsOf = (id: Node) => {
  const symbol = id.getSymbol();
  return (symbol?.getAliasedSymbol() ?? symbol)?.getDeclarations() ?? [];
};

/** The config of a `const x = definePrimitive({ … })` that `expr` names, directly or through up to two consts. */
function spreadConfigs(expr: Node): Node[] {
  const ids = (node: Node) =>
    [node, ...node.getDescendants()].filter(n => n.isKind(SyntaxKind.Identifier));
  const inits = (node: Node) =>
    ids(node).flatMap(id =>
      declarationsOf(id).flatMap(
        // `const { a, ...rest } = base.slots`: a binding's own declaration holds the initializer.
        d =>
          (
            d.asKind(SyntaxKind.VariableDeclaration) ??
            d.getFirstAncestorByKind(SyntaxKind.VariableDeclaration)
          )?.getInitializer() ?? [],
      ),
    );
  const chain = (node: Node, depth: number): Node[] =>
    depth ? inits(node).flatMap(value => [value, ...chain(value, depth - 1)]) : [];
  const configOf = (call: Node) =>
    call
      .asKind(SyntaxKind.CallExpression)
      ?.getArguments()[0]
      ?.asKind(SyntaxKind.ObjectLiteralExpression) ?? [];
  const isDefine = (call: Node) =>
    call.asKind(SyntaxKind.CallExpression)?.getExpression().getText() === 'definePrimitive';
  return chain(expr, 3).flatMap(value => {
    const call =
      value.asKind(SyntaxKind.CallExpression) ??
      value.getFirstDescendantByKind(SyntaxKind.CallExpression);
    if (!call) return [];
    if (isDefine(call)) return configOf(call);
    // A factory (`checkboxWith('switch').config`): the `definePrimitive` calls in its body.
    return declarationsOf(call.getExpression())
      .filter(d => d.isKind(SyntaxKind.FunctionDeclaration))
      .flatMap(d => d.getDescendantsOfKind(SyntaxKind.CallExpression).filter(isDefine))
      .flatMap(configOf);
  });
}

/** `slot`'s definition in `config`, or in a primitive config its `slots` spread in (`...base.slots`). */
function slotIn(config: Node, slot: string): Node | undefined {
  const slots = init(property(config, 'slots'))?.asKind(SyntaxKind.ObjectLiteralExpression);
  const own = property(slots, slot);
  if (own || !slots) return own;
  for (const spread of slots.getChildrenOfKind(SyntaxKind.SpreadAssignment)) {
    for (const base of spreadConfigs(spread.getExpression())) {
      const found = slotIn(base, slot);
      if (found) return found;
    }
  }
  return undefined;
}

const IMPLEMENTATIONS = new Set([
  SyntaxKind.FunctionDeclaration,
  SyntaxKind.VariableDeclaration,
  SyntaxKind.PropertyAssignment,
  SyntaxKind.MethodDeclaration,
  SyntaxKind.ShorthandPropertyAssignment,
]);

const members = new WeakMap<SourceFile, Map<string, Node[]>>();

/** The members of the file's primitives' `api` objects, by name (every config's: over-approximates). */
function apiMembers(file: SourceFile): Map<string, Node[]> {
  let found = members.get(file);
  if (!found) {
    found = new Map();
    for (const config of configsOf(file)) {
      for (const p of init(property(config, 'api'))?.getDescendants() ?? []) {
        const named =
          p.asKind(SyntaxKind.PropertyAssignment) ?? p.asKind(SyntaxKind.MethodDeclaration);
        if (named) found.set(named.getName(), [...(found.get(named.getName()) ?? []), named]);
      }
    }
    members.set(file, found);
  }
  return found;
}

/** The `data-*` and `--*` strings reachable from `start` (see the file header). */
function reach(start: Node): { states: Set<string>; vars: Set<string>; seen: Set<Node> } {
  const states = new Set<string>();
  const vars = new Set<string>();
  const seen = new Set<Node>();
  const home = start.getSourceFile();
  const visit = (node: Node) => {
    if (seen.has(node)) return;
    seen.add(node);
    for (const literal of [
      ...node.getDescendantsOfKind(SyntaxKind.StringLiteral),
      ...node.getDescendantsOfKind(SyntaxKind.NoSubstitutionTemplateLiteral),
      ...node.getDescendantsOfKind(SyntaxKind.TemplateHead),
      ...node.getDescendantsOfKind(SyntaxKind.TemplateMiddle),
      ...node.getDescendantsOfKind(SyntaxKind.TemplateTail),
    ]) {
      const text = literal.getLiteralText();
      if (STATE.test(text)) states.add(text);
      else if (VAR.test(text)) vars.add(text);
      for (const [, name = ''] of text.matchAll(STYLE_VAR)) vars.add(name);
    }
    for (const id of node.getDescendantsOfKind(SyntaxKind.Identifier)) follow(id);
  };

  const follow = (id: Node) => {
    const parent = id.getParent();
    // A key being declared, not a reference.
    if (parent?.isKind(SyntaxKind.PropertyAssignment) && parent.getNameNode() === id) return;
    const shorthand = parent?.asKind(SyntaxKind.ShorthandPropertyAssignment);
    let symbol = shorthand ? shorthand.getValueSymbol() : id.getSymbol();
    symbol = symbol?.getAliasedSymbol() ?? symbol;
    const decls = symbol?.getDeclarations() ?? [];
    const implemented = decls.filter(d => IMPLEMENTATIONS.has(d.getKind()));
    // `ctx.api.bindContent` typed by an interface: the member of the config's `api` object.
    if (!implemented.length && parent?.isKind(SyntaxKind.PropertyAccessExpression)) {
      implemented.push(...(apiMembers(id.getSourceFile()).get(id.getText()) ?? []));
    }
    for (const decl of implemented) {
      const file = decl.getSourceFile();
      if (file.isDeclarationFile() || file.isInNodeModules()) continue;
      // One file deep: from an imported helper's file, only its own declarations.
      if (file !== id.getSourceFile() && id.getSourceFile() !== home) continue;
      visit(decl);
    }
  };

  visit(start);
  return { states, vars, seen };
}

/**
 * Whether a variable the slot binds (`backdrop = el`) is one of a layer's `styleTargets`, which
 * mirror the content's `--layer-index` (`layers.ts`): the dialog's backdrop and positioner.
 */
function mirrorsLayer(seen: Set<Node>): boolean {
  const files = new Set([...seen].map(node => node.getSourceFile()));
  return [...files].some(file =>
    file
      .getDescendantsOfKind(SyntaxKind.PropertyAssignment)
      .filter(p => p.getName() === 'styleTargets')
      .flatMap(p => p.getDescendantsOfKind(SyntaxKind.Identifier))
      .some(id => declarationsOf(id).some(decl => seen.has(decl))),
  );
}

/**
 * The role, `data-*` states and CSS variables of `slot` in the primitive defined in
 * `primitiveFile`; `name` picks the primitive (its config `name`) in a file that defines several.
 */
export function partReference(
  primitiveFile: string,
  slot: string,
  name?: string,
): Pick<PartRef, 'role' | 'states' | 'vars'> {
  const all = configsOf(sourceOf(primitiveFile));
  // A config made by a helper (`config(name, kind)`) names no literal: every config is a candidate.
  const named = all.filter(c => init(property(c, 'name'))?.getText().slice(1, -1) === name);
  const def = (named.length ? named : all).map(c => slotIn(c, slot)).find(Boolean);
  if (!def) throw new Error(`${primitiveFile}: no slot "${slot}"`);
  const role = init(property(init(def), 'role'))
    ?.asKind(SyntaxKind.StringLiteral)
    ?.getLiteralText();
  const { states, vars, seen } = reach(def);
  if (mirrorsLayer(seen)) vars.add('--layer-index');
  // The positioner writes its placement (`data-side`, `data-align`, `data-placement`) on the
  // `[data-floating-content]` inside it too (`autoPosition`).
  const positioner = states.has('data-floating-content')
    ? (named.length ? named : all).map(c => slotIn(c, 'positioner')).find(Boolean)
    : undefined;
  if (positioner) for (const state of reach(positioner).states) states.add(state);
  return { ...(role ? { role } : {}), states: [...states].sort(), vars: [...vars].sort() };
}
