import { useEffect, useRef, useState } from 'react';

import {
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@wallarm-org/behaviors/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/Renderingandserver',
  component: TabsRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof TabsRoot>;

export default meta;

const list = tabsListRecipe({ size: 'medium' });
const trigger = tabsTriggerRecipe({ size: 'medium' });
// `TabsIndicator` positions itself and slides only while the selection moves.
const indicator = tabsIndicatorRecipe({ variant: 'default' });
const panel = cn(focusRingClasses, 'py-12 text-sm text-text-primary');
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const column = 'flex w-600 flex-col items-start gap-12';
const row = 'flex items-center gap-12';
const note = 'text-sm text-text-secondary';
const code =
  'max-h-240 w-full overflow-auto rounded-8 border-1 border-border-primary bg-bg-light-primary p-12 font-mono text-xs whitespace-pre-wrap break-all text-text-primary';

// The same element renders on the "server" (renderToString) and hydrates in the browser.
/** The tabs are HTML from `renderToString`: click Settings and nothing happens. Press Hydrate: React attaches to the same HTML, the line reads Hydrated with no mismatch, and the tabs respond. */
export const Hydration: StoryFn<typeof meta> = () => {
  const [html] = useState(() =>
    renderToString(
      <TabsRoot defaultValue='overview' className='w-full'>
        <TabsList aria-label='Sections' className={list}>
          <TabsTrigger value='overview' className={trigger}>
            Overview
          </TabsTrigger>
          <TabsTrigger value='settings' className={trigger}>
            Settings
          </TabsTrigger>
          <TabsTrigger value='logs' className={trigger}>
            Logs
          </TabsTrigger>
          <TabsIndicator className={indicator} />
        </TabsList>
        <TabsContent value='overview' className={panel}>
          Overview panel
        </TabsContent>
        <TabsContent value='settings' className={panel}>
          Settings panel
        </TabsContent>
        <TabsContent value='logs' className={panel}>
          Logs panel
        </TabsContent>
      </TabsRoot>,
    ),
  );
  const [status, setStatus] = useState('Server HTML, not hydrated');
  const container = useRef<HTMLDivElement>(null);
  const root = useRef<Root | null>(null);

  const handleRecoverableError = (error: unknown) =>
    setStatus(`Mismatch: ${error instanceof Error ? error.message : String(error)}`);
  const handleHydrate = () => {
    if (root.current || !container.current) return;
    setStatus('Hydrated with no mismatch');
    root.current = hydrateRoot(
      container.current,
      <TabsRoot defaultValue='overview' className='w-full'>
        <TabsList aria-label='Sections' className={list}>
          <TabsTrigger value='overview' className={trigger}>
            Overview
          </TabsTrigger>
          <TabsTrigger value='settings' className={trigger}>
            Settings
          </TabsTrigger>
          <TabsTrigger value='logs' className={trigger}>
            Logs
          </TabsTrigger>
          <TabsIndicator className={indicator} />
        </TabsList>
        <TabsContent value='overview' className={panel}>
          Overview panel
        </TabsContent>
        <TabsContent value='settings' className={panel}>
          Settings panel
        </TabsContent>
        <TabsContent value='logs' className={panel}>
          Logs panel
        </TabsContent>
      </TabsRoot>,
      {
        onRecoverableError: handleRecoverableError,
      },
    );
  };

  // A root can't unmount while React renders, so it goes a task after the story does.
  useEffect(
    () => () => {
      const hydrated = root.current;
      if (hydrated) setTimeout(() => hydrated.unmount());
    },
    [],
  );

  return (
    <div data-testid='rendering-hydration' className={column}>
      <div className={row}>
        <button type='button' className={button} onClick={handleHydrate}>
          Hydrate
        </button>
        <output data-testid='rendering-hydration-status' className={note}>
          {status}
        </output>
      </div>
      <div
        ref={container}
        className='w-full'
        // oxlint-disable-next-line react/no-danger -- the demo shows React's own server HTML, rendered by React from the story's own tree
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <p className={note}>The server HTML, classes left out:</p>
      <pre className={code}>{html.replace(/ class="[^"]*"/g, '')}</pre>
    </div>
  );
};

/** The tabs start right to left. Focus Overview and press Left Arrow: Settings is selected. Press Switch direction, focus a tab and press Right Arrow: now it moves to the next tab. */
export const Direction: StoryFn<typeof meta> = () => {
  const [dir, setDir] = useState<'ltr' | 'rtl'>('rtl');
  const handleSwitch = () => setDir(dir === 'rtl' ? 'ltr' : 'rtl');

  return (
    <div data-testid='rendering-direction' className={column}>
      <div className={row}>
        <button type='button' className={button} onClick={handleSwitch}>
          Switch direction
        </button>
        <output data-testid='rendering-direction-value' className={note}>
          dir: {dir}
        </output>
      </div>
      <div dir={dir} className='w-full'>
        <TabsRoot defaultValue='overview'>
          <TabsList aria-label='Sections' className={list}>
            <TabsTrigger value='overview' className={trigger}>
              Overview
            </TabsTrigger>
            <TabsTrigger value='settings' className={trigger}>
              Settings
            </TabsTrigger>
            <TabsTrigger value='logs' className={trigger}>
              Logs
            </TabsTrigger>
            <TabsIndicator className={indicator} />
          </TabsList>
          <TabsContent value='overview' className={panel}>
            Overview panel
          </TabsContent>
          <TabsContent value='settings' className={panel}>
            Settings panel
          </TabsContent>
          <TabsContent value='logs' className={panel}>
            Logs panel
          </TabsContent>
        </TabsRoot>
      </div>
    </div>
  );
};
