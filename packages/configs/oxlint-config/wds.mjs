/**
 * `wds`: Oxlint rules for the house rules in `.claude/rules/` that no published plugin checks.
 * Each message names the fix and the rule file, so a person or an agent can act on it alone.
 */

const DISABLE = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?\b/;
const DATA_SLOT_SELECTOR = /\[data-slot(?:[~|^$*]?=|\])/;
// DOM and Playwright calls that take a CSS selector.
const SELECTOR_CALLS = new Set([
  'querySelector',
  'querySelectorAll',
  'closest',
  'matches',
  'locator',
  '$',
  '$$',
]);

/** Class restrictions cannot inspect inline CSS transition/animation declarations. */
const noLiteralMotion = {
  meta: {
    type: 'problem',
    docs: { description: 'Use motion tokens in transition and animation styles' },
    messages: {
      useTokens: 'Use theme/motion.css duration and easing tokens in transition/animation styles.',
    },
    schema: [],
  },
  create(context) {
    function check(node) {
      if (node.type === 'Literal' && typeof node.value === 'string') {
        if (/(?:\d+(?:\.\d+)?ms|cubic-bezier\()/.test(node.value)) {
          context.report({ node, messageId: 'useTokens' });
        }
      } else if (node.type === 'TemplateLiteral') {
        for (const quasi of node.quasis) {
          if (/(?:\d+(?:\.\d+)?ms|cubic-bezier\()/.test(quasi.value.raw)) {
            context.report({ node: quasi, messageId: 'useTokens' });
          }
        }
      } else if (node.type === 'ConditionalExpression') {
        check(node.consequent);
        check(node.alternate);
      } else if (node.type === 'LogicalExpression') {
        check(node.left);
        check(node.right);
      } else if (node.type === 'BinaryExpression' && node.operator === '+') {
        check(node.left);
        check(node.right);
      }
    }
    return {
      Property(node) {
        const key =
          node.key.type === 'Identifier' && !node.computed ? node.key.name : node.key.value;
        if (/^(?:transition|animation)(?:Duration|Delay|TimingFunction)?$/.test(key)) {
          check(node.value);
        }
      },
    };
  },
};

/** `className={`a ${b}`}`: classes are merged with cn(). */
const noTemplateClassname = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Merge classes with cn(), not a template literal' },
    messages: {
      useCn:
        'Merge classes with cn() from utils/cn, not a template literal (.claude/rules/component-development.md, "cn() for className").',
    },
    schema: [],
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'className') return;
        const value = node.value;
        if (value?.type !== 'JSXExpressionContainer') return;
        const expression = value.expression;
        if (expression.type === 'TemplateLiteral' && expression.expressions.length > 0) {
          context.report({ node: expression, messageId: 'useCn' });
        }
      },
    };
  },
};

/** `querySelector('[data-slot=…]')` in a test: tests locate by data-testid. */
const noDataSlotLocator = {
  meta: {
    type: 'problem',
    docs: { description: 'Locate elements by data-testid in tests, not data-slot' },
    messages: {
      useTestId:
        'Locate by data-testid (getByTestId), not data-slot: data-slot is a CSS hook (.claude/rules/test-id.md).',
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = node.callee;
        const name =
          callee.type === 'MemberExpression' && callee.property.type === 'Identifier'
            ? callee.property.name
            : undefined;
        if (!name || !SELECTOR_CALLS.has(name)) return;
        const [selector] = node.arguments;
        const text =
          selector?.type === 'Literal' && typeof selector.value === 'string'
            ? selector.value
            : selector?.type === 'TemplateLiteral'
              ? selector.quasis.map(q => q.value.raw).join('')
              : '';
        if (DATA_SLOT_SELECTOR.test(text)) {
          context.report({ node: selector, messageId: 'useTestId' });
        }
      },
    };
  },
};

/** `const meta: Meta<…> = {…}`: stories type their meta with `satisfies`. */
const satisfiesMeta = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Type story meta with satisfies Meta<typeof Component>' },
    messages: {
      useSatisfies:
        'Write `const meta = { … } satisfies Meta<typeof Component>`, not a type annotation (.claude/rules/component-development.md, "Storybook meta").',
    },
    schema: [],
  },
  create(context) {
    return {
      VariableDeclarator(node) {
        const annotation = node.id.typeAnnotation?.typeAnnotation;
        if (
          annotation?.type === 'TSTypeReference' &&
          annotation.typeName.type === 'Identifier' &&
          annotation.typeName.name === 'Meta'
        ) {
          context.report({ node: node.id, messageId: 'useSatisfies' });
        }
      },
    };
  },
};

/** `// oxlint-disable-next-line rule` with no ` -- reason`. */
const disableNeedsReason = {
  meta: {
    type: 'suggestion',
    docs: { description: 'A disable directive states its reason' },
    messages: {
      addReason:
        'Say why: `// oxlint-disable-next-line <rule> -- <reason>` (.claude/rules/coding-standards.md, "Linting").',
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (DISABLE.test(comment.value) && !comment.value.includes(' -- ')) {
            context.report({ loc: comment.loc, messageId: 'addReason' });
          }
        }
      },
    };
  },
};

export default {
  meta: { name: 'wds' },
  rules: {
    'no-literal-motion': noLiteralMotion,
    'no-template-classname': noTemplateClassname,
    'no-data-slot-locator': noDataSlotLocator,
    'satisfies-meta': satisfiesMeta,
    'disable-needs-reason': disableNeedsReason,
  },
};
