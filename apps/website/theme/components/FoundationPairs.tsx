import type { ReactNode } from 'react';

import { Check } from '@wallarm-org/design-system/icons/Check';
import { X } from '@wallarm-org/design-system/icons/X';
import { cn } from '@wallarm-org/design-system/utils/cn';

export interface PairSide {
  example: ReactNode;
  caption: string;
  /** Show the example in the dark theme, where the mistake is seen. */
  dark?: boolean;
}

export interface Pair {
  title: string;
  do: PairSide;
  dont: PairSide;
}

function Half({ side, kind }: { side: PairSide; kind: 'do' | 'dont' }) {
  const Icon = kind === 'do' ? Check : X;
  return (
    <div className='flex min-w-0 flex-col gap-8'>
      <div
        data-theme={side.dark ? 'dark' : undefined}
        className='doc-canvas flex min-h-[144px] items-center justify-center overflow-hidden rounded-12 border border-border-primary-light p-24'
      >
        {side.example}
      </div>
      <div className='flex gap-8 text-sm'>
        <Icon
          size='md'
          className={cn('mt-2 shrink-0', kind === 'do' ? 'text-icon-success' : 'text-icon-danger')}
        />
        <p className='m-0 text-text-secondary'>
          <span className='font-medium text-text-primary'>{kind === 'do' ? 'Do' : "Don't"}</span>
          {'. '}
          {side.caption}
        </p>
      </div>
    </div>
  );
}

/**
 * The Do / Don't pairs of a foundation page: the rules that are easier to see than to read, in
 * the same look as the pairs of a component page (DoDont), with examples drawn by the page.
 * Three pairs a page at most.
 */
export function FoundationPairs({ slot, pairs }: { slot: string; pairs: Pair[] }) {
  // The Markdown output keeps the rules as text.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {pairs.map(pair => (
          <li key={pair.title}>
            {pair.title}. Do: {pair.do.caption} Don't: {pair.dont.caption}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div data-slot={slot} className='rp-not-doc flex flex-col gap-32'>
      {pairs.map(pair => (
        <div key={pair.title} className='flex flex-col gap-12'>
          <span className='text-base font-medium text-text-primary'>{pair.title}</span>
          <div className='grid grid-cols-1 gap-16 sm:grid-cols-2'>
            <Half side={pair.do} kind='do' />
            <Half side={pair.dont} kind='dont' />
          </div>
        </div>
      ))}
    </div>
  );
}
