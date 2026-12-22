import type { TokenCategory } from '@wallarm-org/mcp-core';

import { tokenResolver } from './foundationVisuals';
import { relatedCards } from './render';

/**
 * The Code page of Foundations: how code looks wherever it appears. It has no guideline of its
 * own: the rules live in the guides of `CodeSnippet` and `CodeEditor`, and this page shows what
 * the two share: the forms, the syntax colors and the line colors, read from the token metadata.
 */

/** The syntax colors with a value of their own. The rest of `--color-syntax-*` follow these. */
export const SYNTAX_ROLES: [token: string, use: string][] = [
  ['--color-syntax-no-syntax', 'Plain code: no language set, or a part with no role'],
  ['--color-syntax-keyword', 'Keywords, and booleans, constants and built-ins with them'],
  ['--color-syntax-function', 'Function and method names'],
  ['--color-syntax-string', 'Strings, and attribute values and regular expressions with them'],
  ['--color-syntax-number-boolean', 'Numbers'],
  ['--color-syntax-type', 'Types and class names'],
  ['--color-syntax-variable', 'Variables and properties'],
  ['--color-syntax-tag', 'Tags in markup'],
  ['--color-syntax-attribute', 'Attribute names in markup'],
  ['--color-syntax-operator', 'Operators and punctuation'],
  ['--color-syntax-comment', 'Comments'],
];

/** The line colors of `lines`, in the order of the `LineColor` type. */
export const LINE_ROLES: [color: string, use: string][] = [
  ['danger', 'An attack, an error, the line that broke'],
  ['warning', 'Something to check before it breaks'],
  ['info', 'A neutral note about the line'],
  ['success', 'A passed check, an added line'],
  ['brand', 'The line a guide is talking about'],
  ['ai', 'Written or suggested by an agent'],
  ['neutral', 'Set apart, with no meaning attached'],
];

export function renderCodePage(tokens: TokenCategory[]): string {
  const light = tokenResolver(tokens, 'light');
  const dark = tokenResolver(tokens, 'dark');
  const surfaces = JSON.stringify([light('--color-bg-surface-1'), dark('--color-bg-surface-1')]);
  const roles = (demo: string, rows: { token: string; code: string; use: string }[]) =>
    `<ColorRoles demo="${demo}" surfaces={${surfaces}} rows={${JSON.stringify(
      rows.map(({ token, code, use }) => ({
        // A text class makes the chip a letter in the color.
        cls: `text-${token.replace('--color-', '')}`,
        code,
        use,
        light: light(token),
        dark: dark(token),
      })),
    )}} />`;
  const forms = [
    { code: 'Code', use: 'Monospace text with no background: a value in a table, an ID, a path' },
    { code: 'InlineCodeSnippet', use: 'A command or a name inside a sentence. A click copies it' },
    { code: 'CodeSnippet', use: 'A block to read and copy: a command, a config, a request' },
    { code: 'CodeEditor', use: 'The same block, editable: a rule, a request to replay' },
  ];
  // Related is a row of cards, as on every page of the site.
  return relatedCards(
    `${[
      '---\ntitle: "Code"\ndescription: "How code looks in Wallarm products: the components that show it, the mono type, the syntax colors and the line colors, in the light and the dark theme."\n---',
      '# Code',
      'Code looks the same wherever it appears: in a sentence, in a block to copy, in an editor. One mono face, one surface and one set of syntax colors, shared by [CodeSnippet](/components/code-snippet) and [CodeEditor](/components/code-editor).',
      '## Where code appears',
      'Four components, from a word to a document. Pick by what the reader does with the code.',
      `<CodeForms rows={${JSON.stringify(forms)}} />`,
      '## Type and surface',
      'Code is set in Geist Mono on a 20px line. The block has three sizes; the default is the smallest, the size of code on this site.',
      [
        '| Size | Type | Use |',
        '| --- | --- | --- |',
        '| `sm` | 12px | The default: a block in a page, a drawer, a card |',
        '| `md` | 14px | A block that is the subject of the screen |',
        '| `lg` | 16px | A single command shown large |',
      ].join('\n'),
      'The surface is one tint over the page, `code-snippet-bg`, the same for the inline chip, the block and the editor. Corners are `rounded-6`. Selected text inverts: light on dark in the light theme.',
      '## Syntax colors',
      'A color names the role of a word in the code, not the language: a string is green in JSON, in Bash and in an HTTP request. Each row shows the role in the light and in the dark theme. The colors come with the component: set `language` and they apply.',
      roles(
        'syntax',
        SYNTAX_ROLES.map(([token, use]) => ({ token, code: token, use })),
      ),
      ':::warning\nThe mapping of roles to colors is fixed in code. Do not override a `--color-syntax-*` token in a product or a theme.\n:::',
      '## Line colors',
      'A line can be marked: its text takes a status color, the line gets a tint and a bar on its left edge. A line color is a status, the same seven as everywhere else in the system.',
      roles(
        'lines',
        LINE_ROLES.map(([color, use]) => ({
          token: `--color-syntax-highlight-${color === 'danger' ? 'error' : color}-code`,
          code: `color: '${color}'`,
          use,
        })),
      ),
      "## Do and don't",
      '<CodePairs />',
      '## Related',
      [
        '- [CodeSnippet](/components/code-snippet): the block, its parts and its rules.',
        '- [CodeEditor](/components/code-editor): the editable block.',
        '- [Typography](/foundations/typography): the mono face and where else it is used.',
        '- [Color](/foundations/color): the statuses behind the line colors.',
      ].join('\n'),
    ].join('\n\n')}\n`,
  );
}
