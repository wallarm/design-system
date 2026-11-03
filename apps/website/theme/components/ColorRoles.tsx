import type { ReactNode } from 'react';

import { Badge } from '@wallarm-org/design-system/Badge';
import {
  CodeSnippetAdapterProvider,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetLineNumbers,
  CodeSnippetRoot,
  InlineCodeSnippet,
  loadPrismAdapter,
} from '@wallarm-org/design-system/CodeSnippet';
import { Check } from '@wallarm-org/design-system/icons/Check';
import { ChevronDown } from '@wallarm-org/design-system/icons/ChevronDown';
import { Info } from '@wallarm-org/design-system/icons/Info';
import { cn } from '@wallarm-org/design-system/utils/cn';

export interface ColorRole {
  /** The class as written in code: `bg-bg-surface-1`, `text-text-primary`. */
  cls: string;
  /** What the row shows as code when it is not the class: a token, a prop value. */
  code?: string;
  /** What it is for, in a few words. */
  use: string;
  /** The role's color in the light and in the dark theme, as CSS. */
  light: string;
  dark: string;
}

export interface ColorRolesProps {
  /** The live example above the rows. */
  demo: keyof typeof DEMOS;
  /** What a chip stands on: the card surface of the light and of the dark theme. */
  surfaces: [light: string, dark: string];
  rows: ColorRole[];
}

/**
 * One chip of a role in one theme. The colors come resolved from the token metadata, so the
 * light and the dark value stand side by side whatever theme the page is in.
 */
function Chip({ cls, color, surface }: { cls: string; color: string; surface: string }) {
  const kind = cls.startsWith('text-') ? 'text' : cls.startsWith('border-') ? 'border' : 'fill';
  return (
    <span
      className='flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-6 border border-border-primary'
      style={{ backgroundColor: surface }}
    >
      {kind === 'text' ? (
        <span className='text-2xs leading-none font-medium' style={{ color }}>
          Aa
        </span>
      ) : kind === 'border' ? (
        <span className='size-10 rounded-2 border-[1.5px]' style={{ borderColor: color }} />
      ) : (
        <span className='size-full' style={{ backgroundColor: color }} />
      )}
    </span>
  );
}

const CANVAS = 'doc-canvas flex min-h-[200px] items-center justify-center gap-24 p-24';
const LABEL = 'font-mono text-2xs text-text-secondary';

const SYNTAX_TS = `// Block a request that carries an injection
export function judge(req: ApiRequest): Verdict {
  const score = rate(req.body) * 100;
  if (score > 80 || req.flagged === true) {
    return { action: 'block', code: 403 };
  }
  return { action: 'allow', code: 200 };
}`;

const SYNTAX_HTML = `<form action="/login" method="post">
  <input type="email" name="user" required />
</form>`;

const LINES = `GET /api/v2/users?id=1' OR 1=1 -- HTTP/1.1
Host: shop.example.com
X-Forwarded-For: 203.0.113.7
Verdict: blocked, SQL injection
Rule: suggested by the agent
Node: eu-west-1, in sync
Latency: 212 ms, above the limit
Trace: 7f3a9c`;

/** The examples: plain markup painted with the very tokens the rows under them list. */
const DEMOS = {
  surfaces: (
    <div className='relative w-[360px] rounded-12 border border-border-primary-light bg-bg-page-bg p-16 pb-40'>
      <span className={LABEL}>page</span>
      <div className='mt-8 rounded-12 border border-border-primary-light bg-bg-surface-1 p-16 pb-48'>
        <span className={LABEL}>surface-1 · card</span>
        <div className='mt-8 h-2 w-[120px] rounded-full bg-bg-strong-primary' />
        <div className='mt-8 h-2 w-[72px] rounded-full bg-bg-primary' />
      </div>
      <div className='absolute right-[-16px] bottom-16 w-[176px] rounded-8 border border-border-primary-light bg-bg-surface-2 p-12 shadow-lg'>
        <span className={LABEL}>surface-2 · menu</span>
        <div className='mt-8 flex flex-col gap-2'>
          <span className='rounded-4 bg-states-primary-hover px-8 py-4 text-xs text-text-primary'>
            Edit rule
          </span>
          <span className='px-8 py-4 text-xs text-text-primary'>Duplicate</span>
        </div>
      </div>
    </div>
  ),
  text: (
    <div className='flex w-[360px] flex-col gap-4 rounded-12 border border-border-primary-light bg-bg-surface-1 p-16'>
      <span className='text-sm font-medium text-text-primary'>Blocked requests</span>
      <span className='text-sm text-text-secondary'>Attacks stopped in the last 24 hours</span>
      <span className='mt-8 flex h-32 items-center justify-between rounded-8 border border-border-primary px-12 text-sm text-text-hint'>
        Filter by host
        <ChevronDown size='sm' className='text-icon-secondary' />
      </span>
      <span className='mt-4 flex items-center gap-4 text-xs text-text-danger'>
        <Info size='xs' className='text-icon-danger' />
        Host name is not valid
      </span>
    </div>
  ),
  status: (
    <div className='flex w-[360px] flex-col gap-12'>
      <div className='rounded-8 border border-border-danger bg-bg-light-danger px-12 py-8 text-sm text-text-danger'>
        1,204 attacks blocked
      </div>
      <div className='rounded-8 border border-border-success bg-bg-light-success px-12 py-8 text-sm text-text-success'>
        All nodes are in sync
      </div>
      <div className='flex items-center gap-8'>
        <span className='flex h-32 items-center gap-4 rounded-8 bg-bg-fill-brand px-12 text-sm font-medium text-text-primary-alt'>
          <Check size='sm' />
          Apply rule
        </span>
        <span className='flex h-32 items-center rounded-8 bg-bg-fill-danger px-12 text-sm font-medium text-text-primary-alt'>
          Delete
        </span>
        <Badge color='violet' type='secondary'>
          API abuse
        </Badge>
      </div>
    </div>
  ),
  borders: (
    <div className='flex w-[360px] flex-col rounded-12 border border-border-primary-light bg-bg-surface-1'>
      {['api.example.com', 'shop.example.com'].map(host => (
        <span
          key={host}
          className='border-b border-border-primary-light px-16 py-8 text-sm text-text-primary'
        >
          {host}
        </span>
      ))}
      <div className='flex items-center gap-8 p-16'>
        <span className='flex h-32 flex-1 items-center rounded-8 border border-border-primary px-12 text-sm text-text-hint'>
          Add a host
        </span>
        <span className='flex h-32 items-center rounded-8 border border-border-strong-primary px-12 text-sm text-text-primary'>
          Add
        </span>
      </div>
    </div>
  ),
  states: (
    <div className='flex w-[360px] flex-col gap-2 rounded-12 border border-border-primary-light bg-bg-surface-1 p-8'>
      {[
        { label: 'Rest', cls: '' },
        { label: 'Hover', cls: 'bg-states-primary-hover' },
        { label: 'Pressed', cls: 'bg-states-primary-pressed' },
        { label: 'Selected', cls: 'bg-states-primary-active' },
      ].map(row => (
        <span
          key={row.label}
          className={cn(
            'flex items-center justify-between rounded-8 px-12 py-8 text-sm text-text-primary',
            row.cls,
          )}
        >
          Triggers
          <span className={LABEL}>{row.label.toLowerCase()}</span>
        </span>
      ))}
    </div>
  ),
  // The real block with the real highlighter: every color on it is one of the rows below.
  syntax: (
    <div className='flex w-full max-w-[520px] flex-col gap-12'>
      <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
        <CodeSnippetRoot code={SYNTAX_TS} language='typescript'>
          <CodeSnippetContent>
            <CodeSnippetLineNumbers />
            <CodeSnippetCode />
          </CodeSnippetContent>
        </CodeSnippetRoot>
        <CodeSnippetRoot code={SYNTAX_HTML} language='html'>
          <CodeSnippetContent>
            <CodeSnippetLineNumbers />
            <CodeSnippetCode />
          </CodeSnippetContent>
        </CodeSnippetRoot>
      </CodeSnippetAdapterProvider>
    </div>
  ),
  lines: (
    <div className='w-full max-w-[520px]'>
      <CodeSnippetRoot
        code={LINES}
        language='text'
        lines={{
          1: { color: 'danger' },
          4: { color: 'success' },
          5: { color: 'ai' },
          6: { color: 'info' },
          7: { color: 'warning' },
          8: { color: 'neutral' },
        }}
      >
        <CodeSnippetContent>
          <CodeSnippetLineNumbers />
          <CodeSnippetCode />
        </CodeSnippetContent>
      </CodeSnippetRoot>
    </div>
  ),
} satisfies Record<string, ReactNode>;

/**
 * One family of color roles: a live example on the canvas, then a row a role. A row shows the
 * role in the light and in the dark theme, the class to write (a click copies it) and what it
 * is for.
 */
export function ColorRoles({ demo, surfaces, rows }: ColorRolesProps) {
  // The Markdown output keeps the roles as a list: the class and what it is for.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.cls}>
            <code>{row.code ?? row.cls}</code>: {row.use}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      data-slot='color-roles'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div className={CANVAS}>{DEMOS[demo]}</div>
      {rows.map(row => (
        <div
          key={row.cls}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span className='flex shrink-0 gap-4'>
            {/* An -alt color is made for an inverted surface: it stands on the other theme's. */}
            <Chip
              cls={row.cls}
              color={row.light}
              surface={surfaces[row.cls.endsWith('-alt') ? 1 : 0]}
            />
            <Chip
              cls={row.cls}
              color={row.dark}
              surface={surfaces[row.cls.endsWith('-alt') ? 0 : 1]}
            />
          </span>
          {/* The class as inline code: a click copies it. */}
          <span className='flex w-[264px] shrink-0 max-sm:w-[160px]'>
            <InlineCodeSnippet
              code={row.code ?? row.cls}
              size='sm'
              className='max-w-full truncate'
            />
          </span>
          <span className='min-w-0 flex-1 text-sm text-text-primary'>{row.use}</span>
        </div>
      ))}
    </div>
  );
}

ColorRoles.displayName = 'ColorRoles';

// Rspress injects markdown.globalComponents as default imports.
export default ColorRoles;
