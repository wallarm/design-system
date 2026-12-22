import path from 'path';

import type { ExampleMetadata } from '@wallarm-org/mcp-core';
import {
  type Node,
  type ObjectLiteralExpression,
  Project,
  type SourceFile,
  SyntaxKind,
} from 'ts-morph';

import {
  findStoryFiles,
  localDeclarations,
  readMeta,
  readStoryTitle,
  toCopyableCode,
} from './story-source.js';

// Stories are read syntactically, so they get their own type-checker-free project:
// adding them to the caller's tsconfig project invalidates its program, and the
// next type query (parseComponentProps) rebuilds it — ~1s per component.
const storiesProject = new Project();

/**
 * Parse usage examples from Storybook stories.
 *
 * Strategy:
 * 1. Find every *.stories.tsx under the component directory ({Name}.stories.tsx first)
 * 2. For each named export (excluding default):
 *    - StoryFn: extract the initializer (arrow/function expression) text
 *    - StoryObj: reconstruct minimal JSX from args
 *    - `Template.bind({})`: the bound template's function text
 * 3. Extract descriptions from JSDoc or .parameters assignments
 */
export const parseExamples = (
  project: Project,
  componentDir: string,
  componentName: string,
): ExampleMetadata[] => {
  const dir = path.resolve(componentDir);
  const componentsRoot = path.dirname(dir);
  const srcDir = path.dirname(componentsRoot);

  return findStoryFiles(project, dir).flatMap(storiesPath => {
    const sourceFile =
      project.getSourceFile(storiesPath) ?? storiesProject.addSourceFileAtPathIfExists(storiesPath);
    if (!sourceFile) return [];
    const storyFile = path.relative(componentsRoot, storiesPath).split(path.sep).join('/');
    return parseStoryFile(sourceFile, { componentName, storyFile, srcDir });
  });
};

/**
 * Every named story export of one stories file, with story-local imports marked. Shared by component
 * examples and pattern guideline stories, so both get the same extraction.
 */
export const parseStoryFile = (
  sourceFile: SourceFile,
  {
    componentName,
    storyFile,
    srcDir,
  }: {
    /** Tag used when a StoryObj has to be rebuilt from its args. */
    componentName: string;
    /** `storyFile` of each example, e.g. `Button/Button.stories.tsx`. */
    storyFile: string;
    /** The package `src/`, to map relative imports to public ones. */
    srcDir: string;
  },
): ExampleMetadata[] => {
  const examples: ExampleMetadata[] = [];
  const descriptions = collectDescriptions(sourceFile);
  const assignedTags = collectAssignedTags(sourceFile);
  const storyTitle = readStoryTitle(sourceFile);
  const component = readMeta(sourceFile)
    ?.getProperty('component')
    ?.asKind(SyntaxKind.PropertyAssignment)
    ?.getInitializer()
    ?.asKind(SyntaxKind.Identifier);
  const tag = component?.getText() ?? componentName;

  for (const varStatement of sourceFile.getVariableStatements()) {
    if (!varStatement.hasExportKeyword()) continue;

    for (const decl of varStatement.getDeclarations()) {
      const name = decl.getName();
      // Skip default meta export (handled as `export default meta` usually, but just in case)
      if (name === 'meta' || name === 'default') continue;

      const initializer = decl.getInitializer();
      if (!initializer) continue;

      const kind = initializer.getKind();
      let code: string;

      if (kind === SyntaxKind.ArrowFunction || kind === SyntaxKind.FunctionExpression) {
        // StoryFn pattern — extract the function source
        code = initializer.getText();
      } else if (initializer.isKind(SyntaxKind.ObjectLiteralExpression)) {
        // StoryObj pattern — keep the render body; reconstruct JSX from args otherwise
        const render = initializer
          .getProperty('render')
          ?.asKind(SyntaxKind.PropertyAssignment)
          ?.getInitializer();
        code =
          render?.isKind(SyntaxKind.ArrowFunction) || render?.isKind(SyntaxKind.FunctionExpression)
            ? render.getText()
            : reconstructJsxFromStoryObj(initializer, tag);
      } else {
        // `Template.bind({})` — the bound template's function source, as for StoryFn
        const template = boundTemplate(sourceFile, initializer);
        if (!template) continue;
        code = template.getText();
      }

      const example: ExampleMetadata = {
        name,
        code: toCopyableCode(
          sourceFile,
          name,
          code,
          srcDir,
          localDeclarations(sourceFile, name, code),
        ),
        storyFile,
      };
      if (storyTitle) example.storyTitle = storyTitle;

      const tags =
        assignedTags.get(name) ??
        (initializer.isKind(SyntaxKind.ObjectLiteralExpression)
          ? readStringArray(
              initializer
                .getProperty('tags')
                ?.asKind(SyntaxKind.PropertyAssignment)
                ?.getInitializer(),
            )
          : undefined);
      if (tags) example.tags = tags;

      const description = descriptions.get(name);
      if (description) {
        example.description = description;
      }

      examples.push(example);
    }
  }

  return examples;
};

/** The arrow/function initializer of `X` in `X.bind(...)`, if `X` is a local variable. */
const boundTemplate = (sourceFile: SourceFile, node: Node): Node | undefined => {
  const callee = node.asKind(SyntaxKind.CallExpression)?.getExpression();
  const access = callee?.asKind(SyntaxKind.PropertyAccessExpression);
  if (access?.getName() !== 'bind') return undefined;
  const target = access.getExpression().asKind(SyntaxKind.Identifier);
  const init = target && sourceFile.getVariableDeclaration(target.getText())?.getInitializer();
  return init?.isKind(SyntaxKind.ArrowFunction) || init?.isKind(SyntaxKind.FunctionExpression)
    ? init
    : undefined;
};

/** `['a', 'b']` → `['a', 'b']`; undefined unless every element is a string literal. */
const readStringArray = (node: Node | undefined): string[] | undefined => {
  if (!node?.isKind(SyntaxKind.ArrayLiteralExpression)) return undefined;
  const out: string[] = [];
  for (const el of node.getElements()) {
    if (
      !el.isKind(SyntaxKind.StringLiteral) &&
      !el.isKind(SyntaxKind.NoSubstitutionTemplateLiteral)
    ) {
      return undefined;
    }
    out.push(el.getLiteralText());
  }
  return out;
};

/** Post-export `Story.tags = ['!autodocs']` assignments. */
const collectAssignedTags = (sourceFile: SourceFile): Map<string, string[]> => {
  const tags = new Map<string, string[]>();
  for (const statement of sourceFile.getStatements()) {
    const expr = statement.asKind(SyntaxKind.ExpressionStatement)?.getExpression();
    const binary = expr?.asKind(SyntaxKind.BinaryExpression);
    if (binary?.getOperatorToken().getKind() !== SyntaxKind.EqualsToken) continue;
    const left = binary.getLeft().asKind(SyntaxKind.PropertyAccessExpression);
    if (left?.getName() !== 'tags') continue;
    const value = readStringArray(binary.getRight());
    if (value) tags.set(left.getExpression().getText(), value);
  }
  return tags;
};

/**
 * Collect descriptions from two sources:
 * 1. JSDoc on VariableStatement: `/** Basic uncontrolled dialog *​/`
 * 2. Post-export: `StoryName.parameters = { docs: { description: { story: '...' } } }`
 */
const collectDescriptions = (sourceFile: SourceFile): Map<string, string> => {
  const descriptions = new Map<string, string>();

  // Source 1: JSDoc comments on variable statements
  for (const varStatement of sourceFile.getVariableStatements()) {
    if (!varStatement.hasExportKeyword()) continue;
    const jsDocs = varStatement.getJsDocs();
    if (jsDocs.length > 0) {
      const doc = jsDocs.at(0);
      const desc = doc?.getDescription().trim();

      if (desc) {
        for (const decl of varStatement.getDeclarations()) {
          descriptions.set(decl.getName(), desc);
        }
      }
    }
  }

  // Source 2: Post-export parameter assignments
  // e.g., `WithFooterLeftActions.parameters = { docs: { description: { story: '...' } } }`
  for (const statement of sourceFile.getStatements()) {
    if (statement.getKind() !== SyntaxKind.ExpressionStatement) continue;

    const text = statement.getText();
    const match = text.match(
      /^(\w+)\.parameters\s*=\s*\{[\s\S]*?docs:\s*\{[\s\S]*?description:\s*\{[\s\S]*?story:\s*['"`]([\s\S]*?)['"`]/,
    );
    if (match) {
      const [, storyName, description] = match;
      // Only set if not already set by JSDoc (JSDoc takes priority)
      if (storyName && description && !descriptions.has(storyName)) {
        descriptions.set(storyName, description.trim());
      }
    }
  }

  return descriptions;
};

/** Read args as syntax so arrays, objects and imported references survive intact. */
const reconstructJsxFromStoryObj = (
  story: ObjectLiteralExpression,
  componentName: string,
): string => {
  const args = story
    .getProperty('args')
    ?.asKind(SyntaxKind.PropertyAssignment)
    ?.getInitializer()
    ?.asKind(SyntaxKind.ObjectLiteralExpression);
  const props: string[] = [];
  for (const prop of args?.getProperties() ?? []) {
    if (prop.isKind(SyntaxKind.SpreadAssignment)) {
      props.push(`{...${prop.getExpression().getText()}}`);
      continue;
    }
    if (prop.isKind(SyntaxKind.ShorthandPropertyAssignment)) {
      props.push(`${prop.getName()}={${prop.getName()}}`);
      continue;
    }
    if (!prop.isKind(SyntaxKind.PropertyAssignment)) continue;
    const key = prop.getName();
    if (!/^\w+$/.test(key) || key === 'onChange' || key === 'onClick') continue;
    const value = prop.getInitializer();
    if (!value) continue;
    if (value.isKind(SyntaxKind.TrueKeyword)) props.push(key);
    else if (value.isKind(SyntaxKind.StringLiteral) && !/["&\\]/.test(value.getText())) {
      props.push(`${key}="${value.getLiteralText()}"`);
    } else props.push(`${key}={${value.getText()}}`);
  }
  return `<${[componentName, ...props].join(' ')} />`;
};

/** Stories of a pattern or template guideline (`src/guidelines/<patterns|templates>/<slug>.stories.tsx`), in file order. */
export const parsePatternStories = (storiesPath: string, srcDir: string): ExampleMetadata[] => {
  const sourceFile = storiesProject.addSourceFileAtPathIfExists(storiesPath);
  if (!sourceFile) return [];
  const storyFile = path.relative(srcDir, storiesPath).split(path.sep).join('/');
  return parseStoryFile(sourceFile, { componentName: 'Story', storyFile, srcDir });
};

/** Import declarations of a pattern stories file: specifier plus imported names (`default`, `*`). */
export const patternStoryImports = (storiesPath: string): { spec: string; names: string[] }[] =>
  (
    storiesProject.getSourceFile(storiesPath) ??
    storiesProject.addSourceFileAtPathIfExists(storiesPath)
  )
    ?.getImportDeclarations()
    .map(decl => ({
      spec: decl.getModuleSpecifierValue(),
      names: [
        ...decl.getNamedImports().map(n => n.getName()),
        ...(decl.getDefaultImport() ? ['default'] : []),
        ...(decl.getNamespaceImport() ? ['*'] : []),
      ],
    })) ?? [];
