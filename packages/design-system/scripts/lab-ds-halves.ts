/**
 * Writes the DS half of the lab comparison stories as the DS story's own tree, so Show code prints
 * the whole DS compound instead of `<Ark.Basic />`.
 *
 * A lab story renders a DS story through a cast namespace (`<Ark.Basic />`, `<Ds.Basic />`). The
 * codemod copies that story's JSX and hooks into the lab story: every barrel export becomes
 * `DS.<name>` from `import * as DS from '<…>/index'`, a component the barrel leaves out comes from
 * its folder as `DS<Folder>.<name>` (Dialog), anything else (icons, constants, React) is a named
 * import. Locals that collide with the lab story get a `ds` prefix (`dsOpen` / `setDsOpen`), inline
 * event arrows are lifted into `handleDs*`, the `ark` / "Ark" half becomes `ds` / "DS". Each half is
 * marked `DS: <Story> (from components/<X>/<X>.stories.tsx)`; `--check` regenerates every marked
 * half and fails when the DS story moved on.
 *
 * Usage: tsx scripts/lab-ds-halves.ts --write [--story <Name>] [files…]
 *        tsx scripts/lab-ds-halves.ts --check [files…]
 * Files default to every lab `*.stories.tsx`. A story the codemod cannot convert is left alone and
 * reported (Template args, object stories, props at the call site, complex decorators).
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  type ArrowFunction,
  type FunctionDeclaration,
  type FunctionExpression,
  type Identifier,
  Node,
  Project,
  type SourceFile,
  SyntaxKind,
} from 'ts-morph';

import { DS_HALF_SUBSTITUTIONS } from '../src/lab/tests/dsHalvesExemptions';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');
const COMPONENTS = path.join(SRC, 'components');
const LAB = path.join(SRC, 'lab');
const LAB_COMPONENTS = path.join(LAB, 'components');
const BARREL = path.join(SRC, 'index.ts');

const MARKER = /DS: (\w+) \(from (components\/[^)]+?\.stories\.tsx)\)(?: with (.+?))?(?= \*\/|$)/gm;
/** Names the codemod gives; a lab name like these never counts as a collision. */
const GENERATED = /^(ds|Ds|DS|setDs|handleDs|useDs)[A-Z0-9_]/;

type Fn = ArrowFunction | FunctionExpression | FunctionDeclaration;
interface Edit {
  start: number;
  end: number;
  text: string;
}
type Import =
  | { kind: 'namespace'; module: string; name: string }
  | { kind: 'named'; module: string; imported: string; local: string; type: boolean };
interface Half {
  hoisted: string[];
  jsx: string;
  /** `children`: a fragment's children; `expression`: not JSX at all. */
  kind: 'children' | 'element' | 'expression';
  decls: string[];
  imports: Import[];
  notes: string[];
  /** The DS story takes args, so the call-site props matter. */
  takesArgs: boolean;
}
interface LabContext {
  file: string;
  /** Names a hoisted DS local may not take. */
  taken: Set<string>;
  /** Lab module-level names (imports and declarations). */
  moduleNames: Set<string>;
  /** Lab import local name → module and imported name. */
  imports: Map<string, { module: string; imported: string }>;
  /** Lab top-level declaration name → text. */
  decls: Map<string, string>;
  /** The props the reference passes (`<Ark.Basic {...args} />`), the DS story's args. */
  call: CallAttr[];
  /** The DS story's own args (its meta's and its own) instead: a `withDs` story. */
  dsArgs?: boolean;
}
/** One prop at the call site: `{...expr}`, or `name` with its value's expression text. */
type CallAttr =
  | { kind: 'spread'; expr: string; node?: Node }
  | { kind: 'attr'; name: string; expr: string; node?: Node };

const callAttrsOf = (attrs: Node[]): CallAttr[] =>
  attrs.map(attr => {
    if (Node.isJsxSpreadAttribute(attr)) {
      return { kind: 'spread', expr: attr.getExpression().getText() };
    }
    if (!Node.isJsxAttribute(attr)) throw new Error(`not a JSX attribute: ${attr.getText()}`);
    const a = attr;
    const init = a.getInitializer();
    const expr = !init
      ? 'true'
      : Node.isJsxExpression(init)
        ? (init.getExpression()?.getText() ?? 'undefined')
        : init.getText();
    return { kind: 'attr', name: a.getNameNode().getText(), expr };
  });

const callText = (call: CallAttr[]) =>
  call
    .map(a =>
      a.kind === 'spread'
        ? `{...${a.expr}}`
        : a.expr === 'true'
          ? a.name
          : /^'[^']*'$/.test(a.expr)
            ? `${a.name}=${a.expr}`
            : `${a.name}={${a.expr}}`,
    )
    .join(' ');

/** The call-site props a marker records: ` with args` is `{...<the lab story's param>}`. */
const callOfMarker = (suffix: string | undefined, labParam: string | undefined): CallAttr[] => {
  if (!suffix) return [];
  if (suffix === 'args') return labParam ? [{ kind: 'spread', expr: labParam }] : [];
  if (suffix === DS_ARGS) return [];
  const sf = project.createSourceFile('__marker.tsx', `<X ${suffix} />`, { overwrite: true });
  const el = sf.getFirstDescendantByKind(SyntaxKind.JsxSelfClosingElement);
  return el ? callAttrsOf(el.getAttributes()) : [];
};

/** A value for `name` from the call-site props, or undefined when they do not say. */
const callValue = (call: CallAttr[], name: string): string | undefined => {
  const at = call.map(a => a.kind === 'attr' && a.name === name).lastIndexOf(true);
  const named = call[at];
  const spreads = call.filter(a => a.kind === 'spread');
  if (named && at > call.map(a => a.kind).lastIndexOf('spread')) return named.expr;
  if (spreads.length === 1 && !named) {
    const e = spreads[0]?.expr ?? '';
    return `${/^[\w.]+$/.test(e) ? e : `(${e})`}.${name}`;
  }
  if (spreads.length === 0) return 'undefined';
  return undefined;
};

const project = new Project({ skipAddingFilesFromTsConfig: true, compilerOptions: { jsx: 1 } });
const parse = (file: string, text = readFileSync(file, 'utf8')) =>
  project.createSourceFile(file, text, { overwrite: true });

/**
 * The lab has no hand memoization (React Compiler memoizes): a DS `useMemo` / `useCallback`
 * statement is copied unwrapped. A `useMemo` block keeps its statements, its return becomes the
 * value; a block with an inner `return` stays as it is.
 */
const unmemo = (statement: string): string => {
  const sf = parse('/unmemo.tsx', statement);
  const decl = sf.getVariableStatements()[0]?.getDeclarations()[0];
  const init = decl?.getInitializer();
  if (!decl || !init || !Node.isCallExpression(init)) return statement;
  const [fn] = init.getArguments();
  const callee = init.getExpression().getText();
  const swap = (value: string) =>
    statement.slice(0, init.getStart()) + value + statement.slice(init.getEnd());
  if (callee === 'useCallback' && fn) return swap(fn.getText());
  if (callee !== 'useMemo' || !fn || !Node.isArrowFunction(fn)) return statement;
  const body = fn.getBody();
  if (!Node.isBlock(body)) {
    return swap((Node.isParenthesizedExpression(body) ? body.getExpression() : body).getText());
  }
  const lines = body.getStatements();
  const last = lines.at(-1);
  const value = last && Node.isReturnStatement(last) ? last.getExpression() : undefined;
  const early = lines
    .slice(0, -1)
    .some(line => line.getDescendantsOfKind(SyntaxKind.ReturnStatement).length > 0);
  if (!value || early) return statement;
  const name = decl.getNameNode().getText();
  const kept = lines.slice(0, -1);
  // `const map = …; …; return map;` builds the value under a local name: build it under the
  // outer one (`const grouped = …`), with no `const grouped = map;` after it.
  const local = Node.isIdentifier(value) ? value.getText() : undefined;
  const builds = kept.some(
    line =>
      Node.isVariableStatement(line) &&
      line.getDeclarations().some(d => d.getNameNode().getText() === local),
  );
  if (local && builds && !decl.getTypeNode()) {
    return kept
      .map(line => {
        let text = line.getText();
        const ids = line
          .getDescendantsOfKind(SyntaxKind.Identifier)
          .filter(id => {
            const parent = id.getParent();
            const member =
              (Node.isPropertyAccessExpression(parent) && parent.getNameNode() === id) ||
              (Node.isPropertyAssignment(parent) && parent.getNameNode() === id);
            return id.getText() === local && !member;
          })
          .map(id => id.getStart() - line.getStart())
          .reverse();
        for (const at of ids) text = text.slice(0, at) + name + text.slice(at + local.length);
        return text;
      })
      .join('\n');
  }
  const type = decl.getTypeNode();
  const kind = decl.getVariableStatement()?.getDeclarationKind() ?? 'const';
  return [
    ...kept.map(line => line.getText()),
    `${kind} ${name}${type ? `: ${type.getText()}` : ''} = ${value.getText()};`,
  ].join('\n');
};

const cap = (name: string) => name[0]?.toUpperCase() + name.slice(1);
const dsName = (name: string) => {
  if (/^set[A-Z]/.test(name)) return `setDs${name.slice(3)}`;
  if (/^handle[A-Z]/.test(name)) return `handleDs${name.slice(6)}`;
  // A hook keeps its `use` prefix, or React Compiler and the rules of hooks stop seeing it.
  if (/^use[A-Z]/.test(name)) return `useDs${name.slice(3)}`;
  if (/^[A-Z0-9_]+$/.test(name)) return `DS_${name}`;
  return /^[A-Z]/.test(name) ? `Ds${name}` : `ds${cap(name)}`;
};

// ── modules ──────────────────────────────────────────────────────────────────────────────────────

const resolveModule = (from: string, spec: string): string => {
  if (!spec.startsWith('.')) return spec;
  const base = path.resolve(path.dirname(from), spec);
  for (const candidate of [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    if (existsSync(candidate)) return candidate;
  }
  return base;
};

const specFor = (file: string, module: string) => {
  if (!path.isAbsolute(module)) return module;
  let spec = path.relative(path.dirname(file), module).replace(/\.tsx?$/, '');
  const short = spec.replace(/\/index$/, '');
  if (!/^(\.\.\/)*\.\.$/.test(short)) spec = short;
  return spec.startsWith('.') ? spec : `./${spec}`;
};

const exportCache = new Map<string, Set<string>>();
/** The names a module exports, by a source scan (`export {…}`, `export * from`, declarations). */
const exportNames = (file: string): Set<string> => {
  const cached = exportCache.get(file);
  if (cached) return cached;
  const names = new Set<string>();
  exportCache.set(file, names);
  if (!existsSync(file)) return names;
  const text = readFileSync(file, 'utf8');
  for (const [, body = ''] of text.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const raw of body.split(',')) {
      const name = raw
        .trim()
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/)
        .pop();
      if (name) names.add(name);
    }
  }
  for (const [, spec = ''] of text.matchAll(/export\s+\*\s+from\s+'([^']+)'/g)) {
    for (const name of exportNames(resolveModule(file, spec))) names.add(name);
  }
  for (const [, name = ''] of text.matchAll(
    /export\s+(?:declare\s+)?(?:const|let|function|class|type|interface|enum)\s+(\w+)/g,
  )) {
    names.add(name);
  }
  return names;
};

/** `<package>#<name>` a component index re-exports from a package (Select's `createListCollection`). */
const packageReexports = new Set(
  readdirSync(COMPONENTS).flatMap(folder => {
    const index = path.join(COMPONENTS, folder, 'index.ts');
    if (!existsSync(index)) return [];
    const text = readFileSync(index, 'utf8');
    const found: string[] = [];
    for (const [, body = '', module] of text.matchAll(
      /export\s+\{([^}]*)\}\s+from\s+'([^.'][^']*)'/g,
    )) {
      for (const raw of body.split(',')) {
        const name = raw
          .split(/\s+as\s+/)
          .pop()
          ?.trim();
        found.push(`${module}#${name}`);
      }
    }
    return found;
  }),
);

/** The `src/components` folder whose index exports `name`, from the file that defines it. */
const componentFolder = (module: string, name: string): string | undefined => {
  if (!module.startsWith(COMPONENTS)) return undefined;
  let dir = path.dirname(module);
  while (dir.startsWith(COMPONENTS) && dir !== COMPONENTS) {
    const index = path.join(dir, 'index.ts');
    const component = path
      .relative(COMPONENTS, dir)
      .split('/')
      .every(part => /^[A-Z]\w*$/.test(part));
    if (component && existsSync(index) && exportNames(index).has(name)) return dir;
    dir = path.dirname(dir);
  }
  return undefined;
};

// ── edits ────────────────────────────────────────────────────────────────────────────────────────

/** The text of [start, end) with the edits inside it; an outer edit wins over the ones it holds. */
const applyEdits = (text: string, base: number, start: number, end: number, edits: Edit[]) => {
  const inside = edits
    .filter(edit => edit.start >= start && edit.end <= end)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const kept: Edit[] = [];
  for (const edit of inside) {
    const last = kept[kept.length - 1];
    if (last && edit.start < last.end) continue;
    kept.push(edit);
  }
  let out = text.slice(start - base, end - base);
  for (const edit of kept.reverse()) {
    out = out.slice(0, edit.start - start) + edit.text + out.slice(edit.end - start);
  }
  return out;
};

const isReference = (id: Identifier) => {
  const parent = id.getParent();
  if (Node.isPropertyAccessExpression(parent)) return parent.getNameNode() !== id;
  if (Node.isJsxAttribute(parent)) return false;
  if (Node.isQualifiedName(parent)) return parent.getRight() !== id;
  if (Node.isBindingElement(parent)) return parent.getPropertyNameNode() !== id;
  if (
    Node.isPropertyAssignment(parent) ||
    Node.isPropertySignature(parent) ||
    Node.isPropertyDeclaration(parent) ||
    Node.isMethodDeclaration(parent) ||
    Node.isMethodSignature(parent) ||
    Node.isEnumMember(parent)
  ) {
    return parent.getNameNode() !== id;
  }
  return true;
};

const declaredNames = (node: Node): string[] => {
  if (Node.isIdentifier(node)) return [node.getText()];
  if (Node.isObjectBindingPattern(node) || Node.isArrayBindingPattern(node)) {
    return node
      .getElements()
      .flatMap(element =>
        Node.isBindingElement(element) ? declaredNames(element.getNameNode()) : [],
      );
  }
  return [];
};

/** Names declared by a function's parameters and the top-level statements of its body. */
const topDeclared = (fn: Fn): string[] => {
  const names = fn.getParameters().flatMap(param => declaredNames(param.getNameNode()));
  const body = fn.getBody();
  if (body && Node.isBlock(body)) {
    for (const statement of body.getStatements()) {
      if (Node.isVariableStatement(statement)) {
        for (const decl of statement.getDeclarations()) {
          names.push(...declaredNames(decl.getNameNode()));
        }
      } else if (Node.isFunctionDeclaration(statement)) {
        const name = statement.getName();
        if (name) names.push(name);
      }
    }
  }
  return names;
};

const unwrap = (node: Node): Node =>
  Node.isParenthesizedExpression(node) ? unwrap(node.getExpression()) : node;

/** The object literal of a story object (`{ args, render }`) or of the meta. */
const objectOf = (file: SourceFile, name: string) => {
  let init = file.getVariableDeclaration(name)?.getInitializer();
  while (init && (Node.isSatisfiesExpression(init) || Node.isAsExpression(init))) {
    init = init.getExpression();
  }
  return init && Node.isObjectLiteralExpression(init) ? init : undefined;
};

/** The value of `name.prop = …`, or of `prop` in the object `name`. */
const storyProp = (file: SourceFile, name: string, prop: string): Node | undefined => {
  for (const statement of file.getStatements()) {
    if (!Node.isExpressionStatement(statement)) continue;
    const expr = statement.getExpression();
    if (Node.isBinaryExpression(expr) && expr.getLeft().getText() === `${name}.${prop}`) {
      return expr.getRight();
    }
  }
  const property = objectOf(file, name)?.getProperty(prop);
  return Node.isPropertyAssignment(property) ? property.getInitializer() : undefined;
};

/** The args a DS story renders with on its own: its meta's, then its own. */
const dsArgsOf = (file: SourceFile, story: string): CallAttr[] =>
  [storyProp(file, 'meta', 'args'), storyProp(file, story, 'args')].flatMap(args => {
    if (!args || !Node.isObjectLiteralExpression(args)) return [];
    return args.getProperties().flatMap((p): CallAttr[] => {
      if (Node.isSpreadAssignment(p)) {
        return [{ kind: 'spread', expr: p.getExpression().getText(), node: p.getExpression() }];
      }
      if (Node.isShorthandPropertyAssignment(p)) {
        return [{ kind: 'attr', name: p.getName(), expr: p.getName(), node: p.getNameNode() }];
      }
      if (Node.isPropertyAssignment(p)) {
        const value = p.getInitializerOrThrow();
        const name = p.getName().replace(/^['"]|['"]$/g, '');
        return [{ kind: 'attr', name, expr: value.getText(), node: value }];
      }
      return [];
    });
  });

/** An object story that only sets args renders the meta's component with them. */
const RENDER_SUFFIX = '__render';
const dsCache = new Map<string, { text: string; sf: SourceFile }>();
const parseDs = (file: string) => {
  const text = readFileSync(file, 'utf8');
  // A DS stories file is read once per marker: parse it once while it is unchanged.
  const cached = dsCache.get(file);
  if (cached && cached.text === text && !cached.sf.wasForgotten()) return cached.sf;
  const sf = parseDsText(file, text);
  dsCache.set(file, { text, sf });
  return sf;
};
const parseDsText = (file: string, text: string) => {
  const sf = parse(file, text);
  const component = storyProp(sf, 'meta', 'component')?.getText();
  const synthetic = sf
    .getVariableStatements()
    .filter(s => s.isExported())
    .flatMap(s => s.getDeclarations())
    .filter(d => {
      const obj = objectOf(sf, d.getName());
      return obj && !obj.getProperty('render') && d.getName() !== 'default';
    })
    .map(d => `\nconst ${d.getName()}${RENDER_SUFFIX} = args => <${component} {...args} />;`);
  return synthetic.length > 0 && component ? parse(file, text + synthetic.join('')) : sf;
};

const storyFunction = (file: SourceFile, name: string): Fn | string => {
  const decl = file.getVariableDeclaration(name);
  const fn = file.getFunction(name);
  if (fn) return fn;
  if (!decl) return `no story ${name}`;
  const init = decl.getInitializer();
  if (!init) return `story ${name} has no initializer`;
  if (Node.isArrowFunction(init) || Node.isFunctionExpression(init)) return init;
  const obj = objectOf(file, name);
  if (obj) {
    const render = storyProp(file, name, 'render');
    if (render && (Node.isArrowFunction(render) || Node.isFunctionExpression(render))) {
      return render;
    }
    if (!render) {
      const synthetic = file.getVariableDeclaration(`${name}${RENDER_SUFFIX}`)?.getInitializer();
      if (synthetic && Node.isArrowFunction(synthetic)) return synthetic;
    }
    return `story ${name} renders through ${render?.getKindName() ?? 'its meta'}`;
  }
  if (Node.isCallExpression(init)) {
    const callee = init.getExpression();
    if (Node.isPropertyAccessExpression(callee) && callee.getName() === 'bind') {
      const template = callee.getExpression().getText();
      const target = storyFunction(file, template);
      if (typeof target !== 'string' && init.getArguments().every(arg => arg.getText() === '{}')) {
        return target;
      }
    }
  }
  return `story ${name} is not a function (${init.getKindName()})`;
};

/** The decorator around a DS story, when it is one arrow around `<Story />`. */
const decoratorOf = (file: SourceFile, name: string): Node | string | undefined => {
  let value = storyProp(file, name, 'decorators');
  if (!value) return undefined;
  if (Node.isIdentifier(value)) {
    const init = file.getVariableDeclaration(value.getText())?.getInitializer();
    if (init) value = init;
  }
  const elements = Node.isArrayLiteralExpression(value) ? value.getElements() : [];
  // `[withStoryRouter]`: a decorator the DS file declares once and reuses.
  const first = elements[0];
  const arrow =
    first && Node.isIdentifier(first)
      ? (file.getVariableDeclaration(first.getText())?.getInitializer() ?? first)
      : first;
  if (elements.length !== 1 || !arrow || !Node.isArrowFunction(arrow)) {
    return `decorators of ${name} are not one arrow`;
  }
  const param = arrow.getParameters()[0]?.getName();
  const uses = arrow
    .getDescendantsOfKind(SyntaxKind.Identifier)
    .filter(id => id.getText() === param);
  const tags = arrow
    .getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement)
    .filter(el => el.getTagNameNode().getText() === param);
  if (arrow.getParameters().length !== 1 || uses.length !== 2 || tags.length !== 1) {
    return `the decorator of ${name} does more than wrap <Story />`;
  }
  return arrow;
};

// ── one DS story → its half ──────────────────────────────────────────────────────────────────────

const half = (
  dsFile: SourceFile,
  story: string,
  lab: LabContext,
  substitutions: Record<string, { jsx: string }>,
): Half | string => {
  const fn = storyFunction(dsFile, story);
  if (typeof fn === 'string') return fn;
  const decorator = decoratorOf(dsFile, story);
  if (typeof decorator === 'string') return decorator;
  const notes: string[] = [];
  const imports: Import[] = [];
  const decls: string[] = [];
  const text = dsFile.getFullText();

  // DS file names
  const dsImports = new Map<string, { module: string; imported: string; type: boolean }>();
  for (const decl of dsFile.getImportDeclarations()) {
    const module = resolveModule(dsFile.getFilePath(), decl.getModuleSpecifierValue());
    const type = decl.isTypeOnly();
    const ns = decl.getNamespaceImport();
    if (ns) dsImports.set(ns.getText(), { module, imported: '*', type });
    const def = decl.getDefaultImport();
    if (def) dsImports.set(def.getText(), { module, imported: 'default', type });
    for (const spec of decl.getNamedImports()) {
      const local = (spec.getAliasNode() ?? spec.getNameNode()).getText();
      dsImports.set(local, { module, imported: spec.getName(), type: type || spec.isTypeOnly() });
    }
  }
  const dsTop = new Map<string, Node>();
  for (const statement of dsFile.getStatements()) {
    if (Node.isVariableStatement(statement)) {
      for (const decl of statement.getDeclarations()) {
        for (const name of declaredNames(decl.getNameNode())) dsTop.set(name, statement);
      }
    } else if (
      Node.isFunctionDeclaration(statement) ||
      Node.isInterfaceDeclaration(statement) ||
      Node.isTypeAliasDeclaration(statement) ||
      Node.isClassDeclaration(statement) ||
      Node.isEnumDeclaration(statement)
    ) {
      const name = statement.getName();
      if (name) dsTop.set(name, statement);
    }
  }
  const stories = new Set(
    dsFile
      .getVariableStatements()
      .filter(s => s.isExported())
      .flatMap(s => s.getDeclarations().map(d => d.getName())),
  );

  // args: an identifier, or a destructuring with an optional rest
  const params = fn.getParameters();
  const param = params[0];
  let argsName: string | undefined;
  /** Destructured arg name → its prop name and default. */
  const picked = new Map<string, { prop: string; init?: string }>();
  if (param) {
    const nameNode = param.getNameNode();
    if (Node.isIdentifier(nameNode)) argsName = nameNode.getText();
    else if (Node.isObjectBindingPattern(nameNode)) {
      for (const element of nameNode.getElements()) {
        if (element.getDotDotDotToken()) {
          argsName = element.getName();
          continue;
        }
        const elName = element.getNameNode();
        if (!Node.isIdentifier(elName)) return `${story} destructures its args deeply`;
        picked.set(elName.getText(), {
          prop: element.getPropertyNameNode()?.getText() ?? elName.getText(),
          init: element.getInitializer()?.getText(),
        });
      }
    } else return `${story} has an unusual parameter`;
  }
  if (params.length > 1) return `${story} takes more than args`;
  const pickedProps = new Set([...picked.values()].map(p => p.prop));
  const baseCall = lab.dsArgs ? dsArgsOf(dsFile, story) : lab.call;
  const restBase = baseCall.filter(a => a.kind === 'spread' || !pickedProps.has(a.name));

  // body
  const body = fn.getBody();
  if (!body) return `${story} has no body`;
  let statements: Node[] = [];
  const earlyReturns: { cond: Node; value: Node }[] = [];
  let jsxNode: Node;
  if (Node.isBlock(body)) {
    const all = body.getStatements();
    const last = all[all.length - 1];
    if (!last || !Node.isReturnStatement(last) || !last.getExpression()) {
      return `${story} does not end in a return`;
    }
    // `if (splashDone) return <Splash />;`: the half becomes `cond ? <Splash /> : <…>`.
    const earlyReturn = (s: Node) => {
      if (!Node.isIfStatement(s) || s.getElseStatement()) return;
      const then = s.getThenStatement();
      const only = Node.isBlock(then) ? then.getStatements() : [then];
      const ret = only.length === 1 ? only[0] : undefined;
      const value = ret && Node.isReturnStatement(ret) ? ret.getExpression() : undefined;
      return value ? { cond: s.getExpression(), value: unwrap(value) } : undefined;
    };
    const plain = (s: Node) =>
      Node.isVariableStatement(s) ||
      Node.isFunctionDeclaration(s) ||
      Node.isExpressionStatement(s) ||
      Node.isTypeAliasDeclaration(s) ||
      // derived state (`if (prev !== next) setPrev(next)`), never a return
      (Node.isIfStatement(s) && s.getDescendantsOfKind(SyntaxKind.ReturnStatement).length === 0);
    const before = all.slice(0, -1);
    if (!before.every(st => plain(st) || earlyReturn(st))) {
      return `${story} has control flow before its return`;
    }
    statements = before.filter(plain);
    earlyReturns.push(...before.flatMap(st => earlyReturn(st) ?? []));
    jsxNode = unwrap(last.getExpressionOrThrow());
  } else {
    jsxNode = unwrap(body);
  }
  // A hook from outside React may read a context the DS meta's decorators provide; lifted into the
  // lab story, it runs outside them.
  const metaDecorators = dsFile
    .getVariableDeclaration('meta')
    ?.getDescendantsOfKind(SyntaxKind.PropertyAssignment)
    .some(prop => prop.getName() === 'decorators');
  const contextHook = statements
    .flatMap(st => st.getDescendantsOfKind(SyntaxKind.CallExpression))
    .map(call => call.getExpression().getText())
    .find(callee => /^use[A-Z]/.test(callee) && dsImports.get(callee)?.module !== 'react');
  if (metaDecorators && contextHook) {
    return `${story} calls ${contextHook} under the DS meta's decorators`;
  }

  // locals
  const locals = new Set(topDeclared(fn).filter(name => name !== argsName && !picked.has(name)));
  const nested = new Set(
    fn
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .filter(id => {
        const parent = id.getParent();
        return (
          (Node.isVariableDeclaration(parent) ||
            Node.isParameterDeclaration(parent) ||
            Node.isBindingElement(parent) ||
            Node.isFunctionDeclaration(parent)) &&
          parent.getNameNode() === id
        );
      })
      .map(id => id.getText()),
  );
  const renames = new Map<string, string>();
  for (const name of locals) if (lab.taken.has(name)) renames.set(name, dsName(name));
  for (const name of locals) {
    const setter = `set${cap(name)}`;
    if (renames.has(name) && locals.has(setter)) renames.set(setter, dsName(setter));
    const state = name.startsWith('set') ? name[3]?.toLowerCase() + name.slice(4) : '';
    if (renames.has(name) && state && locals.has(state)) renames.set(state, dsName(state));
  }

  // identifiers → edits
  const edits: Edit[] = [];
  const named = (imported: string, module: string, type: boolean): string => {
    for (const [local, info] of lab.imports) {
      if (info.module === module && info.imported === imported) return local;
    }
    const existing = imports.find(
      (i): i is Extract<Import, { kind: 'named' }> =>
        i.kind === 'named' && i.module === module && i.imported === imported,
    );
    if (existing) return existing.local;
    const local =
      lab.moduleNames.has(imported) || lab.taken.has(imported) ? dsName(imported) : imported;
    imports.push({ kind: 'named', module, imported, local, type });
    return local;
  };
  const namespace = (name: string, module: string) => {
    if (!imports.some(i => i.kind === 'namespace' && i.name === name)) {
      imports.push({ kind: 'namespace', module, name });
    }
  };
  const barrel = exportNames(BARREL);
  const rewriteImport = (local: string): string => {
    const info = dsImports.get(local);
    if (!info) return local;
    if (info.imported === '*' || info.imported === 'default') {
      notes.push(`${story}: ${info.imported === '*' ? 'namespace' : 'default'} import ${local}`);
      return local;
    }
    const internal = info.module.startsWith(SRC);
    const reexported = !internal && packageReexports.has(`${info.module}#${info.imported}`);
    if (
      barrel.has(info.imported) &&
      (reexported || (internal && !info.module.startsWith(path.join(SRC, 'icons'))))
    ) {
      namespace('DS', BARREL);
      return `DS.${info.imported}`;
    }
    const folder = componentFolder(info.module, info.imported);
    if (folder) {
      const ns = `DS${path.relative(COMPONENTS, folder).replaceAll('/', '')}`;
      namespace(ns, path.join(folder, 'index.ts'));
      return `${ns}.${info.imported}`;
    }
    return named(info.imported, info.module, info.type);
  };

  const copied = new Map<string, string>();
  const inlined = new Map<string, string>();
  const visiting = new Set<string>();
  const failures: string[] = [];
  /** A DS module-level declaration the half uses: copied (renamed on a clash) or inlined. */
  const moduleDep = (name: string, decl: Node, usage: Identifier): string => {
    if (stories.has(name)) {
      failures.push(`${story} uses the story ${name}`);
      return name;
    }
    if (name === 'meta') {
      failures.push(`${story} uses meta`);
      return name;
    }
    const element = usage.getParent();
    const bare =
      Node.isJsxSelfClosingElement(element) &&
      element.getTagNameNode() === usage &&
      element.getAttributes().length === 0;
    if (bare && substitutions[name]) return `\0sub:${name}`;
    if (bare) {
      const fnInit = Node.isVariableStatement(decl)
        ? decl.getDeclarations()[0]?.getInitializer()
        : Node.isFunctionDeclaration(decl)
          ? decl
          : undefined;
      if (
        fnInit &&
        (Node.isArrowFunction(fnInit) || Node.isFunctionDeclaration(fnInit)) &&
        fnInit.getParameters().length === 0
      ) {
        const fnBody = fnInit.getBody();
        let ret: Node | undefined;
        if (fnBody && Node.isBlock(fnBody)) {
          const only = fnBody.getStatements();
          if (only.length === 1 && Node.isReturnStatement(only[0])) ret = only[0].getExpression();
        } else ret = fnBody;
        if (ret && unwrap(ret).getKindName().startsWith('Jsx')) {
          const inner = unwrap(ret);
          if (!inlined.has(name)) inlined.set(name, rewrite(inner, false));
          return `\0inline:${name}`;
        }
      }
    }
    const done = copied.get(name);
    if (done) return done;
    if (visiting.has(name)) return copied.get(name) ?? name;
    visiting.add(name);
    const declText = rewrite(decl, false).replace(/^export\s+/, '');
    // An earlier half of this file may have copied it already, under its own name or the ds one.
    const reuse = [name, dsName(name)].find(candidate => {
      const own = lab.decls.get(candidate);
      const want = candidate === name ? declText : renameDecl(declText, name, candidate);
      return own !== undefined && normalize(own) === normalize(want);
    });
    const same = reuse !== undefined;
    const local = reuse ?? (lab.moduleNames.has(name) || lab.taken.has(name) ? dsName(name) : name);
    copied.set(name, local);
    if (!same) {
      const renamed = local === name ? declText : renameDecl(declText, name, local);
      decls.push(renamed);
      const init = Node.isVariableStatement(decl)
        ? decl.getDeclarations()[0]?.getInitializer()
        : undefined;
      const component =
        /^[A-Z][a-z]/.test(name) &&
        (Node.isFunctionDeclaration(decl) ||
          Node.isArrowFunction(init) ||
          Node.isFunctionExpression(init));
      if (component) notes.push(`${story}: copied the component ${name} as ${local}; fix by hand`);
    }
    visiting.delete(name);
    return local;
  };
  const renameDecl = (declText: string, from: string, to: string) =>
    declText.replace(
      new RegExp(`^((?:const|let|function|type|interface|class|enum)\\s+)${from}\\b`),
      `$1${to}`,
    );

  const identifierText = (id: Identifier, inStory: boolean): string | undefined => {
    const name = id.getText();
    if (inStory) {
      const renamed = renames.get(name);
      if (renamed) return renamed;
      if (name === argsName || picked.has(name)) return undefined;
      if (nested.has(name) || locals.has(name)) return undefined;
    }
    if (dsImports.has(name)) {
      const out = rewriteImport(name);
      return out === name ? undefined : out;
    }
    const decl = dsTop.get(name);
    if (decl) {
      const out = moduleDep(name, decl, id);
      return out === name ? undefined : out;
    }
    return undefined;
  };

  /** The node's text with its identifiers rewritten (and, in the story, inline handlers lifted). */
  const rewrite = (
    node: Node,
    inStory: boolean,
    extra: Edit[] = [],
    range: [number, number] = [node.getStart(), node.getEnd()],
  ): string => {
    const local: Edit[] = [...extra];
    for (const id of node.getDescendantsOfKind(SyntaxKind.Identifier)) {
      if (!isReference(id)) continue;
      const out = identifierText(id, inStory);
      if (out === undefined) continue;
      const parent = id.getParent();
      const start = id.getStart();
      // `{ open }` keeps its key: `{ open: dsOpen }` (an object, or a destructuring)
      const keyed =
        Node.isShorthandPropertyAssignment(parent) ||
        (Node.isBindingElement(parent) &&
          !parent.getPropertyNameNode() &&
          !parent.getDotDotDotToken() &&
          Node.isObjectBindingPattern(parent.getParent()));
      const textOut = keyed && out !== id.getText() ? `${id.getText()}: ${out}` : out;
      local.push({ start, end: id.getEnd(), text: textOut });
    }
    if (Node.isIdentifier(node) && isReference(node)) {
      const out = identifierText(node, inStory);
      if (out !== undefined) local.push({ start: node.getStart(), end: node.getEnd(), text: out });
    }
    return applyEdits(text, 0, range[0], range[1], local);
  };

  // args at the call site: a spread of the args becomes the props the reference passed, a read
  // becomes the passed value
  const argEdits: Edit[] = [];
  // DS-side values (the DS args) read in the DS file: rewritten like the rest of the half.
  const resolved = (a: CallAttr): CallAttr => (a.node ? { ...a, expr: rewrite(a.node, false) } : a);
  const call = baseCall.map(resolved);
  const restCall = restBase.map(resolved);
  const shorthand = (id: Identifier, value: string) =>
    Node.isShorthandPropertyAssignment(id.getParent()) && value !== id.getText()
      ? `${id.getText()}: ${value}`
      : value;
  for (const id of fn.getDescendantsOfKind(SyntaxKind.Identifier)) {
    const name = id.getText();
    if (!isReference(id) || param?.getNameNode().containsRange(id.getPos(), id.getEnd())) continue;
    const pick = picked.get(name);
    if (pick) {
      const { prop, init } = pick;
      let value = callValue(call, prop);
      if (value === undefined) return `${story} reads ${name}, which the call site may not pass`;
      if (value === 'undefined' && init) value = init;
      const jsxValue = id.getParent()?.getParent();
      if (
        Node.isJsxExpression(id.getParent()) &&
        Node.isJsxAttribute(jsxValue) &&
        value === 'undefined'
      ) {
        argEdits.push({ start: jsxValue.getStart(), end: jsxValue.getEnd(), text: '' });
      } else argEdits.push({ start: id.getStart(), end: id.getEnd(), text: shorthand(id, value) });
      continue;
    }
    if (name !== argsName) continue;
    const parent = id.getParent();
    // `{...args}` or `{...(args as Props)}`
    let top: Node = id;
    while (
      Node.isAsExpression(top.getParent()) ||
      Node.isParenthesizedExpression(top.getParent()) ||
      Node.isSatisfiesExpression(top.getParent())
    ) {
      top = top.getParentOrThrow();
    }
    const spread = top.getParent();
    if (Node.isJsxSpreadAttribute(spread)) {
      const only = restCall.length === 1 && restCall[0]?.kind === 'spread' ? restCall[0].expr : '';
      if (top !== id && only) {
        argEdits.push({ start: id.getStart(), end: id.getEnd(), text: only });
        continue;
      }
      // A prop the element sets again after the spread wins: the spread leaves it out.
      const element = spread.getParent()?.getParent();
      const attrs =
        Node.isJsxSelfClosingElement(element) || Node.isJsxOpeningElement(element)
          ? element.getAttributes()
          : [];
      const later = new Set(
        attrs
          .slice(attrs.indexOf(spread) + 1)
          .flatMap(a => (Node.isJsxAttribute(a) ? [a.getNameNode().getText()] : [])),
      );
      const kept = restCall.filter(a => a.kind === 'spread' || !later.has(a.name));
      argEdits.push({ start: spread.getStart(), end: spread.getEnd(), text: callText(kept) });
    } else if (Node.isPropertyAccessExpression(parent) && parent.getExpression() === id) {
      const value = callValue(restCall, parent.getName());
      if (value === undefined || (value === 'undefined' && restCall.length === 0 && !call.length)) {
        return `${story} reads its args (${parent.getText()})`;
      }
      argEdits.push({ start: parent.getStart(), end: parent.getEnd(), text: value });
    } else {
      const only = restCall.length === 1 && restCall[0]?.kind === 'spread' ? restCall[0].expr : '';
      if (!only) return `${story} reads its args (${parent?.getText()})`;
      argEdits.push({ start: id.getStart(), end: id.getEnd(), text: shorthand(id, only) });
    }
  }
  edits.push(...argEdits);

  // inline event handlers
  const hoistedHandlers: string[] = [];
  const handlerNames = new Set<string>();
  for (const attr of jsxNode.getDescendantsOfKind(SyntaxKind.JsxAttribute)) {
    const attrName = attr.getNameNode().getText();
    const init = attr.getInitializer();
    if (!/^on[A-Z]/.test(attrName) || !init || !Node.isJsxExpression(init)) continue;
    const arrow = init.getExpression();
    if (!arrow || !(Node.isArrowFunction(arrow) || Node.isFunctionExpression(arrow))) continue;
    const scoped = attr
      .getAncestors()
      .filter(a => jsxNode.containsRange(a.getPos(), a.getEnd()) && a !== jsxNode)
      .some(a => Node.isArrowFunction(a) || Node.isFunctionExpression(a));
    if (scoped) {
      notes.push(`${story}: inline ${attrName} inside a callback stays inline`);
      continue;
    }
    // Lifted out of the JSX, an untyped parameter loses its contextual type.
    if (arrow.getParameters().some(p => !p.getTypeNode())) {
      notes.push(`${story}: inline ${attrName} with an untyped parameter stays inline`);
      continue;
    }
    const arrowText = rewrite(arrow, true, argEdits);
    const call = arrow.getBody();
    let base = `Ds${attrName.slice(2)}`;
    if (Node.isCallExpression(call)) {
      const callee = call.getExpression().getText();
      const setter = renames.get(callee) ?? callee;
      if (/^set[A-Z]/.test(setter)) {
        base = setter.slice(3).startsWith('Ds') ? setter.slice(3) : `Ds${setter.slice(3)}`;
      }
    }
    let handler = `handle${base}`;
    const used = (name: string) =>
      handlerNames.has(name) ||
      lab.taken.has(name) ||
      locals.has(name) ||
      [...renames.values()].includes(name);
    for (let n = 2; used(handler); n++) handler = `handle${base}${n}`;
    handlerNames.add(handler);
    hoistedHandlers.push(`const ${handler} = ${arrowText};`);
    edits.push({ start: arrow.getStart(), end: arrow.getEnd(), text: handler });
  }

  const hoisted = statements.map(statement => unmemo(rewrite(statement, true, argEdits)));
  const fragment = Node.isJsxFragment(jsxNode) && !decorator && earlyReturns.length === 0;
  let jsx =
    Node.isJsxFragment(jsxNode) && fragment
      ? rewrite(jsxNode, true, edits, [
          jsxNode.getOpeningFragment().getEnd(),
          jsxNode.getClosingFragment().getStart(),
        ]).trim()
      : rewrite(jsxNode, true, edits);
  for (const { cond, value } of [...earlyReturns].reverse()) {
    jsx = `${rewrite(cond, true, edits)} ? (${rewrite(value, true, edits)}) : (${jsx})`;
  }
  if (failures.length > 0) return failures.join('; ');

  // decorator
  if (decorator && Node.isArrowFunction(decorator)) {
    const tag = decorator
      .getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement)
      .find(el => el.getTagNameNode().getText() === decorator.getParameters()[0]?.getName());
    const wrapperNode = unwrap(decorator.getBody());
    if (!tag) return `the decorator of ${story} has no <Story />`;
    const inner = earlyReturns.length > 0 ? `{${jsx}}` : jsx;
    jsx = rewrite(wrapperNode, false, [
      { start: tag.getStart(), end: tag.getEnd(), text: '\0story' },
    ]).replace('\0story', () => inner);
  }

  // inlined helpers and substitutions
  jsx = jsx.replace(/<\0(inline|sub):(\w+)\s*\/>/g, (_, kind: string, name: string) =>
    kind === 'sub' ? (substitutions[name]?.jsx ?? '') : (inlined.get(name) ?? ''),
  );
  // Blank lines between JSX children mean nothing; the half reads as one block.
  jsx = jsx.replace(/\n[ \t]*\n/g, '\n');
  if (/\0/.test(jsx) || hoisted.some(h => /\0/.test(h))) {
    return `${story} uses a helper the codemod can only inline as a bare element`;
  }

  const effects = [...statements, ...earlyReturns.map(r => r.value), jsxNode].some(n =>
    /\b(useEffect|useLayoutEffect|setTimeout|setInterval|toaster)\b/.test(n.getText()),
  );
  if (effects) notes.push(`${story}: the DS half runs effects, timers or toasts in the lab story`);

  return {
    hoisted: [...hoisted, ...hoistedHandlers],
    jsx,
    kind: fragment
      ? 'children'
      : decorator || (jsxNode.getKindName().startsWith('Jsx') && earlyReturns.length === 0)
        ? 'element'
        : 'expression',
    decls,
    imports,
    notes,
    takesArgs: Boolean(param),
  };
};

// ── lab file ─────────────────────────────────────────────────────────────────────────────────────

/** The `const Ark = ArkStories as unknown as …` aliases of a lab file → their stories module. */
const aliasesOf = (file: SourceFile) => {
  const namespaces = new Map<string, string>();
  for (const decl of file.getImportDeclarations()) {
    const ns = decl.getNamespaceImport();
    const spec = decl.getModuleSpecifierValue();
    if (ns && spec.endsWith('.stories')) {
      namespaces.set(ns.getText(), resolveModule(file.getFilePath(), spec));
    }
  }
  const aliases = new Map<string, string>();
  for (const decl of file.getVariableDeclarations()) {
    const init = decl.getInitializer();
    const inner = init && Node.isAsExpression(init) ? unwrap(init.getExpression()) : undefined;
    const target =
      inner && Node.isAsExpression(inner) ? inner.getExpression().getText() : inner?.getText();
    const module = target ? namespaces.get(target) : undefined;
    if (module) aliases.set(decl.getName(), module);
  }
  return { namespaces, aliases };
};

const labStoryOf = (node: Node): Fn | undefined => {
  for (const ancestor of node.getAncestors()) {
    if (!(Node.isArrowFunction(ancestor) || Node.isFunctionExpression(ancestor))) continue;
    const decl = ancestor.getParent();
    const statement = decl?.getParent()?.getParent();
    if (
      Node.isVariableDeclaration(decl) &&
      Node.isVariableStatement(statement) &&
      statement.isExported()
    ) {
      return ancestor;
    }
    return undefined;
  }
  return undefined;
};

const labContext = (
  file: SourceFile,
  fn: Fn,
  check: boolean,
  call: CallAttr[] = [],
): LabContext => {
  const imports = new Map<string, { module: string; imported: string }>();
  for (const decl of file.getImportDeclarations()) {
    const module = resolveModule(file.getFilePath(), decl.getModuleSpecifierValue());
    for (const spec of decl.getNamedImports()) {
      imports.set((spec.getAliasNode() ?? spec.getNameNode()).getText(), {
        module,
        imported: spec.getName(),
      });
    }
    const ns = decl.getNamespaceImport();
    if (ns) imports.set(ns.getText(), { module, imported: '*' });
    const def = decl.getDefaultImport();
    if (def) imports.set(def.getText(), { module, imported: 'default' });
  }
  const decls = new Map<string, string>();
  for (const statement of file.getStatements()) {
    if (Node.isVariableStatement(statement)) {
      for (const d of statement.getDeclarations()) {
        for (const name of declaredNames(d.getNameNode())) decls.set(name, statement.getText());
      }
    } else if (
      Node.isFunctionDeclaration(statement) ||
      Node.isInterfaceDeclaration(statement) ||
      Node.isTypeAliasDeclaration(statement)
    ) {
      const name = statement.getName();
      if (name) decls.set(name, statement.getText());
    }
  }
  const moduleNames = new Set([...imports.keys(), ...decls.keys()].filter(n => !GENERATED.test(n)));
  let own = topDeclared(fn);
  if (check) {
    // A name the DS half declared under its own name is not a lab name.
    own = own.filter(name => GENERATED.test(name) || own.includes(dsName(name)));
  }
  const taken = new Set([...own.filter(n => !GENERATED.test(n)), ...moduleNames]);
  return { file: file.getFilePath(), taken, moduleNames, imports, decls, call };
};

const labKey = (file: string) => path.relative(LAB_COMPONENTS, file);

/** The marker suffix of a `withDs` story's half: the DS story renders with its own args. */
const DS_ARGS = 'its own args';
/** The alias `wrapWithDs` gives the DS stories of a `withDs` file. */
const WITH_DS = 'DsWithDs';

/**
 * A `withDs(DsStories)` meta decorator showed the DS story of the same name under each lab story.
 * Each such story becomes the lab-above-DS comparison, the DS half a `<DsWithDs.Name />` reference
 * for the codemod to write out; the decorator goes.
 */
const wrapWithDs = (file: string, text: string): string => {
  const sf = parse(file, text);
  const meta = objectOf(sf, 'meta');
  const decorators = meta?.getProperty('decorators');
  const list =
    decorators && Node.isPropertyAssignment(decorators) ? decorators.getInitializer() : undefined;
  if (!decorators || !list || !Node.isArrayLiteralExpression(list)) return text;
  const element = list
    .getElements()
    .find(e => Node.isCallExpression(e) && e.getExpression().getText() === 'withDs');
  if (!element || !Node.isCallExpression(element)) return text;
  const ns = element.getArguments()[0]?.getText() ?? '';
  const nsDecl = sf.getImportDeclarations().find(d => d.getNamespaceImport()?.getText() === ns);
  if (!nsDecl) return text;
  const dsFile = parseDs(resolveModule(file, nsDecl.getModuleSpecifierValue()));
  const dsStories = new Set(
    dsFile
      .getVariableStatements()
      .filter(s => s.isExported())
      .flatMap(s => s.getDeclarations().map(d => d.getName())),
  );
  const edits: Edit[] = [];
  const pair = (name: string, lab: string) => `(
    <div className='flex flex-col items-start gap-32'>
      <div data-testid='lab' className='w-full'>
        <p className={label}>Lab</p>
        ${lab}
      </div>
      <div data-testid='ds' className='w-full'>
        <p className={label}>DS</p>
        <${WITH_DS}.${name} />
      </div>
    </div>
  )`;
  for (const statement of sf.getVariableStatements().filter(s => s.isExported())) {
    for (const decl of statement.getDeclarations()) {
      const name = decl.getName();
      const init = decl.getInitializer();
      if (!dsStories.has(name) || !init) continue;
      if (!(Node.isArrowFunction(init) || Node.isFunctionExpression(init))) continue;
      const body = init.getBody();
      const last = Node.isBlock(body) ? body.getStatements().at(-1) : undefined;
      const expr = Node.isBlock(body)
        ? Node.isReturnStatement(last)
          ? last.getExpression()
          : undefined
        : body;
      if (!expr) continue;
      const inner = unwrap(expr);
      const lab = inner.getKindName().startsWith('Jsx') ? inner.getText() : `{${inner.getText()}}`;
      edits.push({ start: expr.getStart(), end: expr.getEnd(), text: pair(name, lab) });
    }
  }
  // the decorator, its import, and the alias the codemod reads
  const rest = list.getElements().filter(e => e !== element);
  if (rest.length > 0) {
    const kept = `[${rest.map(e => e.getText()).join(', ')}]`;
    edits.push({ start: list.getStart(), end: list.getEnd(), text: kept });
  } else {
    // the whole `decorators: [...],` line
    const start = text.lastIndexOf('\n', decorators.getStart()) + 1;
    const end = text.indexOf('\n', decorators.getEnd()) + 1;
    edits.push({ start, end, text: '' });
  }
  const withDsImport = sf
    .getImportDeclarations()
    .find(d => d.getNamedImports().some(n => n.getName() === 'withDs'));
  if (withDsImport) {
    edits.push({ start: withDsImport.getStart(), end: withDsImport.getEnd(), text: '' });
  }
  const exportDefault = sf.getExportAssignment(() => true) ?? sf.getVariableStatement('meta');
  const hasLabel = sf.getVariableDeclaration('label') !== undefined;
  if (!exportDefault) throw new Error('no default export and no meta');
  const at = exportDefault.getEnd();
  edits.push({
    start: at,
    end: at,
    text: `${hasLabel ? '' : "\n\nconst label = 'text-xs text-text-secondary mb-8';"}\n\nconst ${WITH_DS} = ${ns} as unknown as Record<string, FC>;`,
  });
  return applyEdits(text, 0, 0, text.length, edits);
};

const markerOf = (story: string, dsFile: string, call: string) =>
  `DS: ${story} (from ${path.relative(SRC, dsFile)})${call ? ` with ${call}` : ''}`;

/** Converts the DS references of one lab file in memory; returns the new text and the report. */
export const convert = (file: string, only?: string) => {
  let text = wrapWithDs(file, readFileSync(file, 'utf8'));
  const report: string[] = [];
  const skipped = new Set<string>();
  const storyOf = (node: Node) =>
    labStoryOf(node)?.getFirstAncestorByKind(SyntaxKind.VariableDeclaration)?.getName();
  for (let round = 0; ; round++) {
    if (round > 500) throw new Error(`${labKey(file)}: the codemod does not converge`);
    const sf = parse(file, text);
    const { aliases } = aliasesOf(sf);
    const ref = sf.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement).find(el => {
      const tag = el.getTagNameNode();
      if (!Node.isPropertyAccessExpression(tag)) return false;
      const alias = tag.getExpression().getText();
      return (
        aliases.has(alias) &&
        !skipped.has(`${storyOf(el)}|${tag.getText()}`) &&
        (!only || tag.getName() === only)
      );
    });
    if (!ref) break;
    const tag = ref.getTagNameNode();
    const alias = Node.isPropertyAccessExpression(tag) ? tag.getExpression().getText() : '';
    const storyName = Node.isPropertyAccessExpression(tag) ? tag.getName() : '';
    const dsPath = aliases.get(alias);
    if (dsPath === undefined) throw new Error(`no stories module for ${alias}`);
    const fn = labStoryOf(ref);
    const key = `${storyOf(ref)}|${tag.getText()}`;
    const skip = (why: string) => {
      skipped.add(key);
      report.push(`${labKey(file)} ${tag.getText()}: skipped, ${why}`);
    };
    if (!fn) {
      skip('not directly in an exported story');
      continue;
    }
    const call = callAttrsOf(ref.getAttributes());
    if (call.some(a => a.kind === 'attr' && a.name === 'key')) {
      skip('a key at the call site');
      continue;
    }
    const labArgs = fn.getParameters()[0]?.getName();
    const ctx = labContext(sf, fn, false, call);
    ctx.dsArgs = alias === WITH_DS;
    const dsFile = parseDs(dsPath);
    const result = half(dsFile, storyName, ctx, DS_HALF_SUBSTITUTIONS[labKey(file)] ?? {});
    if (typeof result === 'string') {
      skip(result);
      continue;
    }
    const clash = result.hoisted
      .flatMap(h => /^const\s+(?:\[([^\]]*)\]|(\w+))/.exec(h)?.slice(1) ?? [])
      .flatMap(group => (group ?? '').split(',').map(n => n.trim()))
      .filter(Boolean)
      .some(name => topDeclared(fn).includes(name));
    if (clash) {
      skip('a second DS half in this story would redeclare a name');
      continue;
    }
    report.push(...result.notes.map(note => `${labKey(file)} ${note}`));
    const passesArgs = call.length === 1 && call[0]?.kind === 'spread' && call[0].expr === labArgs;
    const marker = markerOf(
      storyName,
      dsPath,
      ctx.dsArgs
        ? result.takesArgs
          ? DS_ARGS
          : ''
        : !result.takesArgs || call.length === 0
          ? ''
          : passesArgs
            ? 'args'
            : callText(call).replace(/\s+/g, ' '),
    );
    const edits: Edit[] = [];
    const parent = ref.getParent();
    const children = Node.isJsxElement(parent) || Node.isJsxFragment(parent);
    const replacement =
      result.kind === 'expression' && children
        ? `{${result.jsx}}`
        : result.kind === 'children' && !children
          ? `<>${result.jsx}</>`
          : result.jsx;
    const statementMarker = result.hoisted.length > 0 || !children;
    let markerTarget: Node = ref;
    // The half's container: the closest `ark` / `ds` element around the reference.
    const container = ref
      .getAncestors()
      .filter(Node.isJsxElement)
      .find(el =>
        el
          .getOpeningElement()
          .getAttributes()
          .some(
            a =>
              Node.isJsxAttribute(a) &&
              a.getNameNode().getText() === 'data-testid' &&
              /^['"](ark|ds)['"]$/.test(a.getInitializer()?.getText() ?? ''),
          ),
      );
    if (container && fn.containsRange(container.getPos(), container.getEnd())) {
      const opening = container.getOpeningElement();
      const testId = opening
        .getAttributes()
        .find(a => Node.isJsxAttribute(a) && a.getNameNode().getText() === 'data-testid');
      const value = testId && Node.isJsxAttribute(testId) ? testId.getInitializer() : undefined;
      if (value) edits.push({ start: value.getStart(), end: value.getEnd(), text: "'ds'" });
      const elements = container
        .getJsxChildren()
        .filter(c => !Node.isJsxText(c) || c.getText().trim());
      const labelP = elements.find(
        c => Node.isJsxElement(c) && c.getOpeningElement().getTagNameNode().getText() === 'p',
      );
      if (labelP && Node.isJsxElement(labelP)) {
        const labelText = labelP
          .getJsxChildren()
          .find(c => Node.isJsxText(c) && c.getText().trim() === 'Ark');
        if (labelText) {
          edits.push({ start: labelText.getStart(), end: labelText.getEnd(), text: 'DS' });
        }
      }
      if (
        parent === container &&
        elements.length === 2 &&
        labelP &&
        Node.isJsxElement(container.getParent())
      ) {
        markerTarget = container;
      }
      // The half's own layout around the reference is DS too.
      for (const el of [
        ...container.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
        ...container.getDescendantsOfKind(SyntaxKind.JsxClosingElement),
        ...container.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement),
      ]) {
        const tagNode = el.getTagNameNode();
        if (!Node.isIdentifier(tagNode) || ref.containsRange(el.getPos(), el.getEnd())) continue;
        const info = ctx.imports.get(tagNode.getText());
        if (
          info?.module.startsWith(COMPONENTS) &&
          exportNames(BARREL).has(info.imported) &&
          info.imported === tagNode.getText()
        ) {
          edits.push({
            start: tagNode.getStart(),
            end: tagNode.getEnd(),
            text: `DS.${info.imported}`,
          });
          result.imports.push({ kind: 'namespace', module: BARREL, name: 'DS' });
        }
      }
    }
    const jsxMarker = `{/* ${marker} */}\n`;
    if (!statementMarker && markerTarget !== ref) {
      edits.push({ start: markerTarget.getStart(), end: markerTarget.getStart(), text: jsxMarker });
    }
    // An insertion at the reference itself would lose to its replacement: it goes in the text.
    const inline = !statementMarker && markerTarget === ref ? jsxMarker : '';
    edits.push({ start: ref.getStart(), end: ref.getEnd(), text: inline + replacement });
    // The comparison's own stack is DS too.
    const body = fn.getBody();
    if (!body) throw new Error(`${key}: the story has no body`);
    const last = Node.isBlock(body) ? body.getStatements().at(-1) : undefined;
    const root = unwrap(
      Node.isBlock(body)
        ? Node.isReturnStatement(last)
          ? (last.getExpression() ?? body)
          : body
        : body,
    );
    if (Node.isJsxElement(root)) {
      for (const tagNode of [
        root.getOpeningElement().getTagNameNode(),
        root.getClosingElement().getTagNameNode(),
      ]) {
        if (/^[VH]Stack$/.test(tagNode.getText())) {
          edits.push({
            start: tagNode.getStart(),
            end: tagNode.getEnd(),
            text: `DS.${tagNode.getText()}`,
          });
          result.imports.push({ kind: 'namespace', module: BARREL, name: 'DS' });
        }
      }
    }
    const hoistedText =
      result.hoisted.length > 0 || statementMarker
        ? [`// ${marker}`, ...result.hoisted].join('\n')
        : '';
    let bodyText: string;
    if (Node.isBlock(body)) {
      if (hoistedText) {
        const statements = body.getStatements();
        const before = statements[statements.length - 2];
        if (before && Node.isReturnStatement(last)) {
          edits.push({ start: before.getEnd(), end: before.getEnd(), text: `\n${hoistedText}` });
        } else {
          const at = Node.isReturnStatement(last) ? last.getStart() : body.getEnd() - 1;
          edits.push({ start: at, end: at, text: `${hoistedText}\n\n` });
        }
      }
      bodyText = applyEdits(text, 0, body.getStart(), body.getEnd(), edits);
    } else {
      const inner = applyEdits(text, 0, body.getStart(), body.getEnd(), edits);
      bodyText = hoistedText ? `{\n${hoistedText}\n\nreturn ${inner};\n}` : inner;
    }
    const outer: Edit[] = [{ start: body.getStart(), end: body.getEnd(), text: bodyText }];
    if (result.decls.length > 0) {
      const statement = fn.getFirstAncestorByKindOrThrow(SyntaxKind.VariableStatement);
      const at = statement.getStart(true);
      outer.push({ start: at, end: at, text: `${result.decls.join('\n\n')}\n\n` });
    }
    text = applyEdits(text, 0, 0, text.length, outer);
    const next = parse(file, text);
    addImports(next, result.imports);
    text = next.getFullText();
  }
  return { text: cleanup(file, text), report };
};

const addImports = (sf: SourceFile, imports: Import[]) => {
  const file = sf.getFilePath();
  for (const imp of imports) {
    const decls = sf
      .getImportDeclarations()
      .filter(d => resolveModule(file, d.getModuleSpecifierValue()) === imp.module);
    if (imp.kind === 'namespace') {
      if (!decls.some(d => d.getNamespaceImport()?.getText() === imp.name)) {
        sf.addImportDeclaration({
          namespaceImport: imp.name,
          moduleSpecifier: specFor(file, imp.module),
        });
      }
      continue;
    }
    if (
      decls.some(d =>
        d
          .getNamedImports()
          .some(s => (s.getAliasNode() ?? s.getNameNode()).getText() === imp.local),
      )
    ) {
      continue;
    }
    const alias = imp.local === imp.imported ? undefined : imp.local;
    const target = decls.find(
      d => !d.getNamespaceImport() && !d.getDefaultImport() && (!d.isTypeOnly() || imp.type),
    );
    if (target) {
      target.addNamedImport({
        name: imp.imported,
        alias,
        isTypeOnly: imp.type && !target.isTypeOnly(),
      });
    } else {
      sf.addImportDeclaration({
        namedImports: [{ name: imp.imported, alias }],
        isTypeOnly: imp.type,
        moduleSpecifier: specFor(file, imp.module),
      });
    }
  }
};

/**
 * Drops the stories namespace, its cast and the stack, `FC`, `useMemo` and `useCallback` imports
 * once nothing uses them.
 */
const cleanup = (file: string, text: string) => {
  const sf = parse(file, text);
  const used = (name: string, except: Node) =>
    sf
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .some(id => id.getText() === name && !except.containsRange(id.getPos(), id.getEnd()));
  const { namespaces, aliases } = aliasesOf(sf);
  for (const alias of aliases.keys()) {
    const statement = sf.getVariableDeclaration(alias)?.getVariableStatement();
    if (!statement || used(alias, statement)) continue;
    const comments = statement.getLeadingCommentRanges().map(c => c.getText());
    if (comments.length > 0 && comments.every(c => /rendered as components/.test(c))) {
      sf.removeText(statement.getPos(), statement.getEnd());
    } else statement.remove();
  }
  for (const ns of namespaces.keys()) {
    const decl = sf.getImportDeclarations().find(d => d.getNamespaceImport()?.getText() === ns);
    if (decl && !used(ns, decl)) decl.remove();
  }
  for (const decl of sf.getImportDeclarations()) {
    for (const spec of decl.getNamedImports()) {
      const name = spec.getName();
      if (/^([VH]Stack|FC|useMemo|useCallback)$/.test(name) && !used(name, decl)) spec.remove();
    }
    if (
      decl.getNamedImports().length === 0 &&
      !decl.getNamespaceImport() &&
      !decl.getDefaultImport()
    ) {
      decl.remove();
    }
  }
  return sf.getFullText();
};

// ── check ────────────────────────────────────────────────────────────────────────────────────────

const normalize = (code: string) =>
  code
    // Comments are not drift: a lint directive the lab adds over a DS line (`oxlint-disable-…`).
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    // A cast the lab adds to a spread of its args (`{...(args as DS.AvatarProps)}`) is not drift.
    .replace(/\{\.\.\.\(([\w.]+) as [^)]*\)\}/g, '{...$1}')
    .replace(/\s+/g, '')
    .replace(/\{''\}|\{""\}/g, '')
    .replace(/,(?=[)\]}>])/g, '')
    .replace(/;/g, '')
    .replace(/\(</g, '<')
    .replace(/>\)/g, '>');

/** Regenerates every marked DS half of a lab file; returns what no longer matches. */
export const checkFile = (file: string): string[] => {
  const text = readFileSync(file, 'utf8');
  const sf = parse(file, text);
  const problems: string[] = [];
  const flat = normalize(text);
  for (const match of text.matchAll(MARKER)) {
    const [, story = '', from = '', args] = match;
    const node = sf.getDescendantAtPos(match.index ?? 0);
    const fn = node && labStoryOf(node);
    const where = `${labKey(file)} ${story}`;
    if (!fn) {
      problems.push(`${where}: the marker is not inside an exported story`);
      continue;
    }
    const dsPath = path.join(SRC, from);
    if (!existsSync(dsPath)) {
      problems.push(`${where}: ${from} is gone`);
      continue;
    }
    const ctx = labContext(sf, fn, true, callOfMarker(args, fn.getParameters()[0]?.getName()));
    ctx.dsArgs = args === DS_ARGS;
    const result = half(parseDs(dsPath), story, ctx, DS_HALF_SUBSTITUTIONS[labKey(file)] ?? {});
    if (typeof result === 'string') {
      problems.push(`${where}: ${result}`);
      continue;
    }
    const own = normalize(fn.getText());
    const parts = [...result.hoisted, result.jsx];
    for (const part of parts) {
      if (!own.includes(normalize(part))) {
        problems.push(
          `${where}: the DS half no longer matches ${from} (rerun --write)\n  missing: ${part.slice(0, 160)}`,
        );
        break;
      }
    }
    for (const decl of result.decls) {
      if (!flat.includes(normalize(decl))) {
        problems.push(`${where}: missing the copied helper\n  ${decl.slice(0, 160)}`);
      }
    }
  }
  return problems;
};

export const labStoryFiles = (dir = LAB): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : labStoryFiles(full);
    return entry.name.endsWith('.stories.tsx') ? [full] : [];
  });

// ── CLI ──────────────────────────────────────────────────────────────────────────────────────────

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const storyAt = args.indexOf('--story');
  const only = storyAt >= 0 ? args[storyAt + 1] : undefined;
  const files = args
    .filter((arg, i) => !arg.startsWith('--') && (storyAt < 0 || i !== storyAt + 1))
    .map(arg => path.resolve(arg));
  const targets = files.length > 0 ? files : labStoryFiles();
  if (write) {
    const changed: string[] = [];
    for (const file of targets) {
      const { text, report } = convert(file, only);
      for (const line of report) process.stdout.write(`${line}\n`);
      if (text !== readFileSync(file, 'utf8')) {
        writeFileSync(file, text);
        changed.push(file);
      }
    }
    if (changed.length > 0) {
      execFileSync('pnpm', ['exec', 'oxfmt', '--write', ...changed], {
        cwd: ROOT,
        stdio: 'inherit',
      });
    }
    process.stdout.write(`${changed.length} file(s) written\n`);
  } else {
    const problems = targets.flatMap(checkFile);
    for (const problem of problems) process.stdout.write(`${problem}\n`);
    process.exitCode = problems.length > 0 ? 1 : 0;
  }
}
