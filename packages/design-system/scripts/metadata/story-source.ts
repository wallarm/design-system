import path from 'path';
import { Node, Project, type SourceFile, SyntaxKind } from 'ts-morph';
import { INTERNAL_COMPONENTS } from './internal.js';
import { PREAMBLE_LIMIT, preambleLines } from './story-preamble.js';

export const STORY_LOCAL = '// Story-local import. Supply your own data or implementation.';
const PKG = '@wallarm-org/design-system';
const DROPPED = (spec: string) =>
  spec === 'storybook-react-rsbuild' || spec === 'storybook/test' || spec.startsWith('@storybook/');

/** Every `*.stories.tsx` under `componentDir`: `{Name}.stories.tsx` first, rest sorted. */
export const findStoryFiles = (project: Project, componentDir: string): string[] => {
  const fs = project.getFileSystem();
  const found = new Set<string>();

  const walk = (dir: string) => {
    if (!fs.directoryExistsSync(dir)) return;
    for (const entry of fs.readDirSync(dir)) {
      const full = path.join(dir, path.basename(entry.name));
      if (entry.isDirectory) walk(full);
      else if (entry.isFile && full.endsWith('.stories.tsx')) found.add(full);
    }
  };
  walk(componentDir);
  // Source files created in memory but never saved are invisible to the file system.
  for (const sf of project.getSourceFiles(`${componentDir}/**/*.stories.tsx`)) {
    found.add(sf.getFilePath());
  }
  const all = [...found];

  const main = path.join(componentDir, `${path.basename(componentDir)}.stories.tsx`);
  return [...all.filter(f => f === main), ...all.filter(f => f !== main).sort()];
};

const unwrap = (node: Node): Node => {
  let n = node;
  while (
    n.isKind(SyntaxKind.SatisfiesExpression) ||
    n.isKind(SyntaxKind.AsExpression) ||
    n.isKind(SyntaxKind.ParenthesizedExpression)
  ) {
    n = n.getExpression();
  }
  return n;
};

/** The object literal of the default-exported `meta`, following one identifier hop. */
export const readMeta = (sourceFile: SourceFile) => {
  const assignment = sourceFile.getExportAssignment(a => !a.isExportEquals());
  if (!assignment) return undefined;

  let target = unwrap(assignment.getExpression());
  if (target.isKind(SyntaxKind.Identifier)) {
    const init = sourceFile.getVariableDeclaration(target.getText())?.getInitializer();
    if (!init) return undefined;
    target = unwrap(init);
  }
  return target.asKind(SyntaxKind.ObjectLiteralExpression);
};

/** The `title` of the default-exported `meta` object. */
export const readStoryTitle = (sourceFile: SourceFile): string | undefined => {
  const title = readMeta(sourceFile)?.getProperty('title');
  if (!title?.isKind(SyntaxKind.PropertyAssignment)) return undefined;
  const value = title.getInitializer();
  return value?.isKind(SyntaxKind.StringLiteral) ||
    value?.isKind(SyntaxKind.NoSubstitutionTemplateLiteral)
    ? value.getLiteralText()
    : undefined;
};

interface Binding {
  spec: string;
  name: string;
  local: string;
  typeOnly: boolean;
}

// Barrels are read-only during extraction. Reusing their exports avoids a new type query
// after each temporary syntax tree invalidates the project's program.
const barrels = new WeakMap<SourceFile, ReturnType<SourceFile['getExportedDeclarations']>>();

const exportsOf = (project: Project, file: string) => {
  const module = project.getSourceFile(file) ?? project.addSourceFileAtPathIfExists(file);
  if (!module) return undefined;
  const cached = barrels.get(module);
  if (cached) return cached;
  const exports = module.getExportedDeclarations();
  barrels.set(module, exports);
  return exports;
};

/** Resolve one binding at a time: a private name must not hide a public sibling. */
const toPublicSpecifier = (
  sourceFile: SourceFile,
  spec: string,
  name: string,
  srcDir: string,
): string => {
  if (!spec.startsWith('.')) return spec;
  const abs = path.resolve(path.dirname(sourceFile.getFilePath()), spec);
  const rel = path.relative(srcDir, abs).split(path.sep).join('/');
  const project = sourceFile.getProject();

  if (rel === 'index') return PKG;
  if (rel === 'icons' || rel.startsWith('icons/')) return `${PKG}/icons`;
  if (rel.startsWith('utils/')) return `${PKG}/${rel}`;
  if (rel === 'hooks' || rel === 'hooks/index') {
    return exportsOf(project, path.join(srcDir, 'hooks/index.ts'))?.has(name)
      ? `${PKG}/hooks`
      : spec;
  }
  // Shared helpers such as defaultLook are re-exported through the root barrel.
  if (rel.startsWith('lib/')) {
    const declarations = exportsOf(project, path.join(srcDir, 'index.ts'))?.get(name);
    if (
      declarations?.some(
        d =>
          d
            .getSourceFile()
            .getFilePath()
            .replace(/\.tsx?$/, '') === abs,
      )
    )
      return PKG;
  }

  const comp = rel.match(/^components\/([^/]+)(?:\/|$)/)?.[1];
  if (comp && !INTERNAL_COMPONENTS.has(comp)) {
    const index = path.join(srcDir, 'components', comp, 'index.ts');
    if (exportsOf(project, index)?.has(name)) return `${PKG}/${comp}`;
  }
  return spec;
};

const rank = (spec: string) =>
  spec === 'react' ? 0 : spec.startsWith('.') ? 3 : spec.startsWith(PKG) ? 2 : 1;

const hasWord = (text: string, name: string) =>
  new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`).test(text);

/**
 * For a function/arrow expression, drop the parameter list unless a bound
 * identifier is still referenced in the body. Returns undefined when the code
 * is not a function expression.
 */
const stripUnusedParams = (project: Project, code: string): string | undefined => {
  const tmp = project.createSourceFile('/__story_tmp__.tsx', `const x = ${code};`, {
    overwrite: true,
  });
  try {
    const fn = tmp.getVariableDeclarationOrThrow('x').getInitializer();
    if (!fn?.isKind(SyntaxKind.ArrowFunction) && !fn?.isKind(SyntaxKind.FunctionExpression)) {
      return undefined;
    }
    const params = fn.getParameters();
    if (params.length === 0) return fn.getText();

    const body = fn.getBody().getText();
    const bound = params.flatMap(p =>
      p.getNameNode().isKind(SyntaxKind.Identifier)
        ? [p.getName()]
        : p
            .getNameNode()
            .getDescendantsOfKind(SyntaxKind.BindingElement)
            .map(e => e.getNameNode())
            .filter(n => n.isKind(SyntaxKind.Identifier))
            .map(n => n.getText()),
    );
    if (bound.some(n => hasWord(body, n))) return fn.getText();

    const open = fn.getFirstChildByKind(SyntaxKind.OpenParenToken);
    const close = fn.getFirstChildByKind(SyntaxKind.CloseParenToken);
    const from = open ? open.getStart() : params[0]!.getStart();
    const to = close ? close.getEnd() : params[params.length - 1]!.getEnd();
    const text = fn.getText();
    const base = fn.getStart();
    return `${text.slice(0, from - base)}()${text.slice(to - base)}`;
  } finally {
    project.removeSourceFile(tmp);
  }
};

/**
 * Identifier names the code refers to, read from its syntax tree: a word inside a string or a
 * comment (`aria-label='Copy request ID'`) is not a use of `Copy`.
 */
export const referencedNames = (project: Project, code: string): Set<string> => {
  const tmp = project.createSourceFile('/__names_tmp__.tsx', code, { overwrite: true });
  try {
    return new Set(tmp.getDescendantsOfKind(SyntaxKind.Identifier).map(id => id.getText()));
  } finally {
    project.removeSourceFile(tmp);
  }
};

/** An identifier that only names something: a property key, a JSX attribute, the `b` of `a.b`. */
const isNameOnly = (id: Node): boolean => {
  const parent = id.getParent();
  if (Node.isJsxAttribute(parent)) return true;
  if (Node.isQualifiedName(parent)) return parent.getRight() === id;
  if (Node.isBindingElement(parent)) return parent.getPropertyNameNode() === id;
  if (
    Node.isPropertyAccessExpression(parent) ||
    Node.isPropertyAssignment(parent) ||
    Node.isPropertySignature(parent) ||
    Node.isPropertyDeclaration(parent) ||
    Node.isMethodDeclaration(parent) ||
    Node.isMethodSignature(parent)
  )
    return parent.getNameNode() === id;
  return false;
};

/** An identifier that declares a binding of the code itself (a local, a parameter). */
const isDeclaration = (id: Node): boolean => {
  const parent = id.getParent();
  return (
    (Node.isVariableDeclaration(parent) ||
      Node.isParameterDeclaration(parent) ||
      Node.isBindingElement(parent) ||
      Node.isFunctionDeclaration(parent) ||
      Node.isClassDeclaration(parent)) &&
    parent.getNameNode() === id
  );
};

/**
 * Names the code reads from the scope around it: not a property key or JSX attribute that merely
 * shares a name (`meta:` in a column def, `onRemove=`), and not a name the code declares itself.
 * ponytail: names, not scopes; a module name shadowed in one block and read in another is missed.
 */
const freeNames = (project: Project, code: string): Set<string> => {
  const tmp = project.createSourceFile('/__free_tmp__.tsx', code, { overwrite: true });
  try {
    const ids = tmp.getDescendantsOfKind(SyntaxKind.Identifier).filter(id => !isNameOnly(id));
    const declared = new Set(ids.filter(isDeclaration).map(id => id.getText()));
    return new Set(ids.map(id => id.getText()).filter(name => !declared.has(name)));
  } finally {
    project.removeSourceFile(tmp);
  }
};

/** Names a top-level statement declares (`const a = …, b = …`, a function, class, type or enum). */
const declaredNames = (statement: Node): string[] => {
  if (Node.isVariableStatement(statement)) return statement.getDeclarations().map(d => d.getName());
  if (
    Node.isFunctionDeclaration(statement) ||
    Node.isClassDeclaration(statement) ||
    Node.isInterfaceDeclaration(statement) ||
    Node.isTypeAliasDeclaration(statement) ||
    Node.isEnumDeclaration(statement)
  )
    return [statement.getName() ?? ''].filter(Boolean);
  return [];
};

/** Close over the module declarations a story or a set of fixture exports reads. */
const pickDeclarations = (module: SourceFile, used: Set<string>, exclude?: string) => {
  const candidates = module
    .getStatements()
    .map(statement => ({ statement, names: declaredNames(statement) }))
    .filter(({ names }) => names.length > 0 && !(exclude && names.includes(exclude)));
  const picked = new Set<Node>();
  for (let grew = true; grew; ) {
    grew = false;
    for (const { statement, names } of candidates)
      if (!picked.has(statement) && names.some(name => used.has(name))) {
        picked.add(statement);
        for (const name of freeNames(module.getProject(), statement.getText())) used.add(name);
        grew = true;
      }
  }
  return candidates.filter(({ statement }) => picked.has(statement));
};

const declarationCode = (picked: ReturnType<typeof pickDeclarations>) =>
  picked.map(({ statement }) => statement.getText().replace(/^export\s+/, '')).join('\n\n');

/** The story's module-level data and helpers, in source order and without `export`. */
export const localDeclarations = (
  module: SourceFile,
  exportName: string,
  code: string,
): string | undefined => {
  const used = freeNames(module.getProject(), `const __instance = ${code};`);
  return declarationCode(pickDeclarations(module, used, exportName)) || undefined;
};

const ANNOTATION = /(?:^|\s)sb-annotation(?:-alt)?(?:\s|$)/;

/** Remove Storybook `sb-annotation` label elements that sit in a JSX children position. */
const stripAnnotations = (project: Project, code: string): string => {
  if (!code.includes('sb-annotation')) return code;
  const prefix = 'const x = ';
  const tmp = project.createSourceFile('/__story_tmp__.tsx', `${prefix}${code};`, {
    overwrite: true,
  });
  try {
    const ranges = [
      ...tmp.getDescendantsOfKind(SyntaxKind.JsxElement),
      ...tmp.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement),
    ]
      .filter(el => {
        const parent = el.getParent();
        if (!parent?.isKind(SyntaxKind.JsxElement) && !parent?.isKind(SyntaxKind.JsxFragment)) {
          return false;
        }
        const opening = el.isKind(SyntaxKind.JsxElement) ? el.getOpeningElement() : el;
        const init = opening
          .getAttribute('className')
          ?.asKind(SyntaxKind.JsxAttribute)
          ?.getInitializer();
        const value = init?.isKind(SyntaxKind.JsxExpression) ? init.getExpression() : init;
        return (
          (value?.isKind(SyntaxKind.StringLiteral) ||
            value?.isKind(SyntaxKind.NoSubstitutionTemplateLiteral)) &&
          ANNOTATION.test(value.getLiteralText())
        );
      })
      .map(el => [el.getStart() - prefix.length, el.getEnd() - prefix.length] as const)
      .sort((a, b) => b[0] - a[0]);
    if (ranges.length === 0) return code;

    let out = code;
    for (const [from, to] of ranges) out = out.slice(0, from) + out.slice(to);
    return out.replace(/\n[ \t]*(?=\n)/g, '').replace(/^[ \t]*\n/, '');
  } finally {
    project.removeSourceFile(tmp);
  }
};

/**
 * Storybook spies as what they stand for in an app: `fn(impl).mockName('x')` becomes `impl`, a
 * bare `fn()` a no-op. Their `storybook/test` import is dropped with the rest of Storybook.
 */
const unspy = (sourceFile: SourceFile, code: string): string => {
  const spy = sourceFile
    .getImportDeclarations()
    .filter(d => d.getModuleSpecifierValue() === 'storybook/test')
    .flatMap(d => d.getNamedImports())
    .find(n => n.getName() === 'fn');
  if (!spy) return code;
  const local = spy.getAliasNode()?.getText() ?? 'fn';
  const project = sourceFile.getProject();
  const tmp = project.createSourceFile('/__spy_tmp__.tsx', code, { overwrite: true });
  try {
    const edits = tmp
      .getDescendantsOfKind(SyntaxKind.CallExpression)
      .filter(call => call.getExpression().getText() === local)
      .map(call => {
        let node: Node = call;
        for (
          let access = node.getParent();
          Node.isPropertyAccessExpression(access) &&
          access.getName().startsWith('mock') &&
          Node.isCallExpression(access.getParent());
          access = node.getParent()
        )
          node = access.getParentOrThrow();
        const replacement = call.getArguments()[0]?.getText() ?? '() => {}';
        return [node.getStart(), node.getEnd(), replacement] as const;
      })
      .sort((a, b) => b[0] - a[0]);
    let out = code;
    for (const [from, to, text] of edits) out = out.slice(0, from) + text + out.slice(to);
    return out;
  } finally {
    project.removeSourceFile(tmp);
  }
};

/** Only imports still referenced after removing annotations, unused args and Storybook spies. */
const usedImports = (module: SourceFile, code: string, srcDir: string): Binding[] => {
  const names = referencedNames(module.getProject(), code);
  const imports: Binding[] = [];
  for (const decl of module.getImportDeclarations()) {
    const raw = decl.getModuleSpecifierValue();
    const add = (name: string, local: string | undefined, typeOnly = false) => {
      if (!local || !names.has(local)) return;
      const spec = toPublicSpecifier(module, raw, name, srcDir);
      imports.push({ spec, name, local, typeOnly: typeOnly || decl.isTypeOnly() });
    };
    add('default', decl.getDefaultImport()?.getText());
    add('*', decl.getNamespaceImport()?.getText());
    for (const n of decl.getNamedImports()) {
      add(n.getName(), n.getAliasNode()?.getText() ?? n.getName(), n.isTypeOnly());
    }
  }
  return imports;
};

const groupImports = (imports: Binding[]) => {
  const groups = new Map<string, Binding[]>();
  for (const binding of imports) {
    const group = groups.get(binding.spec) ?? [];
    group.push(binding);
    groups.set(binding.spec, group);
  }
  return groups;
};

const renderImports = (imports: Binding[]) =>
  [...groupImports(imports)]
    .sort(([a], [b]) => rank(a) - rank(b) || (rank(a) === 2 ? a.localeCompare(b) : 0))
    .flatMap(([spec, bindings]) => {
      const out: string[] = [];
      const from = `from '${spec}';${spec.startsWith('.') ? ` ${STORY_LOCAL}` : ''}`;
      const named: string[] = [];
      let def: string | undefined;
      for (const { name, local, typeOnly } of bindings) {
        if (name === '*') out.push(`import ${typeOnly ? 'type ' : ''}* as ${local} ${from}`);
        else if (name === 'default' && !typeOnly && !def) def = local;
        else {
          const text = name === local ? name : `${name} as ${local}`;
          named.push(typeOnly ? `type ${text}` : text);
        }
      }
      if (def || named.length) {
        const parts = [def, named.length ? `{ ${named.join(', ')} }` : undefined];
        out.unshift(`import ${parts.filter(Boolean).join(', ')} ${from}`);
      }
      return out;
    })
    .join('\n');

// Opt in only story data. Unknown modules (including constants, components and story UI)
// must stay marked, however short their implementation happens to be.
export const isStoryFixture = (spec: string) =>
  /\/(?:mocks?|\w*[Ff]ixtures?|sampleData|mockFilterInputContext)$/.test(spec);

const readFixture = (sourceFile: SourceFile, spec: string, bindings: Binding[], srcDir: string) => {
  const project = sourceFile.getProject();
  const base = path.resolve(path.dirname(sourceFile.getFilePath()), spec);
  const file = ['.ts', '.tsx', '/index.ts', '/index.tsx']
    .map(suffix => base + suffix)
    .find(file => project.getSourceFile(file) || project.getFileSystem().fileExistsSync(file));
  if (!file) return undefined;
  const module = project.getSourceFile(file) ?? project.addSourceFileAtPath(file);
  const exported = exportsOf(project, file);
  const names = bindings.map(b => b.name);
  if (new Set(names).size !== names.length || names.some(name => !exported?.has(name)))
    return undefined;

  const picked = pickDeclarations(module, new Set(names));
  const declared = picked.flatMap(d => d.names);
  if (names.some(name => !declared.includes(name))) return undefined;
  const code = unspy(module, declarationCode(picked));
  const imports = usedImports(module, code, srcDir);
  // Keep the original mock as the replacement point if it needs a private provider, etc.
  if (imports.some(b => b.spec.startsWith('.') || DROPPED(b.spec))) return undefined;
  return { code, declared, imports };
};

/** Rename only the fixture's own symbols, in an isolated copy. For example, the CodeEditor
 * story and its fixture both declare TabId. A text replacement could change a property key. */
const bindFixture = (code: string, declared: string[], bindings: Binding[], taken: Set<string>) => {
  const renames = new Map<string, string>();
  for (const name of declared) {
    const alias = bindings.find(b => b.name === name)?.local;
    const local = alias ?? (taken.has(name) ? `Fixture${name}` : name);
    if (local !== name) renames.set(name, local);
  }
  if (!renames.size) return { code, declared };
  const project = new Project({ useInMemoryFileSystem: true, skipLoadingLibFiles: true });
  const copy = project.createSourceFile('fixture.tsx', code);
  const names = referencedNames(project, code);
  for (const [name, local] of renames) {
    const declaration = copy.getLocal(name)?.getDeclarations()[0];
    if (names.has(local) || taken.has(local) || !Node.isRenameable(declaration)) return undefined;
    declaration.rename(local, { usePrefixAndSuffixText: true });
    names.add(local);
  }
  return { code: copy.getFullText(), declared: declared.map(name => renames.get(name) ?? name) };
};

/** Inline a fixture as a unit, including its dependencies, or retain its marked import. */
const inlineFixtures = (
  sourceFile: SourceFile,
  imports: Binding[],
  story: string,
  exportName: string,
  srcDir: string,
) => {
  let code = story;
  const remaining = new Map(imports.map(b => [b.local, b]));
  const declared = new Set(sourceFile.getStatements().flatMap(declaredNames));
  for (const [spec, bindings] of groupImports(imports)) {
    if (!spec.startsWith('.')) continue;
    // Only the cast is example data in this generated module. The rest drives the renderer.
    const cast =
      spec.endsWith('/agent-characters/data.gen') && bindings.every(b => b.name === 'CAST');
    if (!cast && !isStoryFixture(spec)) continue;
    const fixture = readFixture(sourceFile, spec, bindings, srcDir);
    if (!fixture) continue;
    if (preambleLines(`${fixture.code}\n\n${code}`, exportName) > PREAMBLE_LIMIT) continue;

    // Do not shadow an existing binding from a different import.
    if (
      fixture.imports.some(b => {
        const existing = remaining.get(b.local);
        return (
          declared.has(b.local) ||
          (existing && (existing.spec !== b.spec || existing.name !== b.name))
        );
      })
    )
      continue;

    const taken = new Set(declared);
    for (const b of remaining.values()) if (b.spec !== spec) taken.add(b.local);
    const bound = bindFixture(fixture.code, fixture.declared, bindings, taken);
    if (!bound) continue;
    code = `${bound.code}\n\n${code}`;
    for (const b of bindings) remaining.delete(b.local);
    for (const name of bound.declared) declared.add(name);
    for (const b of fixture.imports) {
      if (!remaining.has(b.local) || !b.typeOnly) remaining.set(b.local, b);
    }
  }
  return { code, imports: [...remaining.values()] };
};

/** Public imports, marked replacements, fixture and local declarations, then the story. */
export const toCopyableCode = (
  sourceFile: SourceFile,
  exportName: string,
  storyCode: string,
  srcDir: string,
  preamble?: string,
): string => {
  const noSpread = storyCode.replace(/\s*\{\.\.\.args\}/g, '');
  const fn = stripUnusedParams(sourceFile.getProject(), noSpread);
  const stripped = stripAnnotations(sourceFile.getProject(), fn ?? noSpread);
  const own = fn ? `export const ${exportName} = ${stripped};` : stripped;
  const story = unspy(sourceFile, preamble ? `${preamble}\n\n${own}` : own);
  const used = usedImports(sourceFile, story, srcDir).filter(b => !DROPPED(b.spec));
  const { code, imports } = inlineFixtures(sourceFile, used, story, exportName, srcDir);
  const header = renderImports(imports);
  return header ? `${header}\n\n${code}` : code;
};
