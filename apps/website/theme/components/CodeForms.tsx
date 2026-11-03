import { Code } from '@wallarm-org/design-system/Code';
import {
  CodeSnippetActions,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetCopyButton,
  CodeSnippetHeader,
  CodeSnippetRoot,
  CodeSnippetTitle,
  InlineCodeSnippet,
} from '@wallarm-org/design-system/CodeSnippet';

export interface CodeForm {
  /** The component to write. */
  code: string;
  /** What it is for. */
  use: string;
}

const INSTALL = 'pnpm add @wallarm-org/design-system';

/**
 * The ways code appears in the product, smallest first: a word in a sentence, a block to copy.
 * The editor is the same block made editable and is too heavy to load here, so it has a row
 * and no specimen.
 */
export function CodeForms({ rows }: { rows: CodeForm[] }) {
  // The Markdown output keeps the forms as a list: the component and what it is for.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.code}>
            <code>{row.code}</code>: {row.use}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='code-forms'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div className='doc-canvas flex min-h-[200px] items-center justify-center p-24'>
        <div className='flex w-full max-w-[440px] flex-col gap-16 rounded-12 border border-border-primary-light bg-bg-surface-1 p-16'>
          <p className='m-0 text-sm text-text-primary'>
            Set <InlineCodeSnippet code='WALLARM_API_TOKEN' size='sm' copyable={false} /> before you
            start the node.
          </p>
          {/* Code renders a paragraph of its own, so it stands in a row, not inside a sentence. */}
          <div className='flex items-center justify-between gap-12 border-y border-border-primary-light py-8'>
            <span className='text-sm text-text-secondary'>Request ID</span>
            <Code size='s'>7f3a9c-22b1-4e0d</Code>
          </div>
          <CodeSnippetRoot code={INSTALL} language='text'>
            <CodeSnippetHeader>
              <CodeSnippetTitle>Terminal</CodeSnippetTitle>
              <CodeSnippetActions>
                <CodeSnippetCopyButton />
              </CodeSnippetActions>
            </CodeSnippetHeader>
            <CodeSnippetContent>
              <CodeSnippetCode />
            </CodeSnippetContent>
          </CodeSnippetRoot>
        </div>
      </div>
      {rows.map(row => (
        <div
          key={row.code}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span className='flex w-[176px] shrink-0'>
            <InlineCodeSnippet code={row.code} size='sm' className='max-w-full truncate' />
          </span>
          <span className='min-w-0 flex-1 text-sm text-text-primary'>{row.use}</span>
        </div>
      ))}
    </div>
  );
}

CodeForms.displayName = 'CodeForms';

// Rspress injects markdown.globalComponents as default imports.
export default CodeForms;
