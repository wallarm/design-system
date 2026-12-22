import { type ComponentType, type ReactNode, useEffect, useRef, useState } from 'react';

import { BrowserOnly } from '@rspress/core/runtime';
import { Check } from '@wallarm-org/design-system/icons/Check';
import { X } from '@wallarm-org/design-system/icons/X';
import { cn } from '@wallarm-org/design-system/utils/cn';

import { StoryError, StoryPlaceholder } from './StoryPreview';
import { useInView } from './useInView';

/** A component's guide module (`<Name>.guide.tsx`): plain components by export name. */
export type GuideLoader = () => Promise<Record<string, unknown>>;

/** One side of a pair: the export to mount and the line under it. */
export interface DoDontSide {
  name: string;
  caption: string;
}

export interface DoDontProps {
  load: GuideLoader;
  do: DoDontSide;
  dont: DoDontSide;
  /** The same pair as Markdown (captions and code): what the .md / llms output keeps. */
  children: ReactNode;
}

function Instance({ load, name }: { load: GuideLoader; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const [state, setState] = useState<{ Component?: ComponentType; error?: Error }>({});

  useEffect(() => {
    if (!inView) return;
    let active = true;
    load()
      .then(module => {
        const Component = module[name] as ComponentType | undefined;
        if (!Component) throw new Error(`"${name}" not found in the guide module`);
        if (active) setState({ Component });
      })
      .catch((cause: unknown) => {
        if (active) setState({ error: cause instanceof Error ? cause : new Error(String(cause)) });
      });
    return () => {
      active = false;
    };
  }, [inView, load, name]);

  const { Component, error } = state;
  return (
    <div ref={ref} className='flex w-full items-center justify-center'>
      {error ? <StoryError error={error} /> : Component ? <Component /> : <StoryPlaceholder />}
    </div>
  );
}

function Side({ load, side, kind }: { load: GuideLoader; side: DoDontSide; kind: 'do' | 'dont' }) {
  const Icon = kind === 'do' ? Check : X;
  return (
    <div className='flex min-w-0 flex-col gap-8'>
      <div className='doc-canvas flex min-h-120 items-center justify-center overflow-hidden rounded-12 border border-border-primary-light p-24'>
        <BrowserOnly fallback={<StoryPlaceholder />}>
          {() => <Instance load={load} name={side.name} />}
        </BrowserOnly>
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
 * A Do / Don't pair on a component page: two live instances of the component side by side, each
 * with one line saying why. The Markdown output gets the captions and the code instead.
 */
export function DoDont({ load, do: good, dont, children }: DoDontProps) {
  if (import.meta.env.SSG_MD) return <>{children}</>;
  return (
    <div data-slot='do-dont' className='rp-not-doc grid grid-cols-1 gap-16 sm:grid-cols-2'>
      <Side load={load} side={good} kind='do' />
      <Side load={load} side={dont} kind='dont' />
    </div>
  );
}

DoDont.displayName = 'DoDont';

// Rspress injects markdown.globalComponents as default imports.
export default DoDont;
