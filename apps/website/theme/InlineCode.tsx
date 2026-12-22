import type { ComponentProps } from 'react';

import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';

/**
 * Inline code in running text (`Select`, `variant='primary'`) as the design system's
 * InlineCodeSnippet. Code blocks also reach this component, as the `<code>` inside their
 * `<pre>`: they carry a language class or highlighted children and pass through untouched.
 *
 * - `rp-not-doc` keeps Rspress's own inline-code styles (border, padding, size) off it.
 * - Not click-to-copy here: much of this code sits inside links, where a click must navigate.
 */
export function InlineCode({ className, children, ...props }: ComponentProps<'code'>) {
  if (className || typeof children !== 'string') {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }
  return <InlineCodeSnippet code={children} size='sm' copyable={false} className='rp-not-doc' />;
}
