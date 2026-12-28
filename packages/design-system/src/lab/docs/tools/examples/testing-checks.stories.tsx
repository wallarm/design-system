import { type ChangeEvent, type ReactElement, useRef, useState } from 'react';

import {
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@wallarm-org/behaviors/react';
import {
  type CheckProps,
  checkComponent,
  formatReport,
  type PartCheckProps,
  patternProblems,
} from '@wallarm-org/behaviors/testing';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../../recipes';

const meta = {
  title: 'Behaviors/Examples/Tools/Testing checks',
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
const note = 'flex items-center gap-8 text-sm text-text-secondary';
const report =
  'w-full whitespace-pre-wrap rounded-8 bg-bg-light-primary p-12 font-mono text-xs text-text-primary';

type Problems = string[] | null;

const resultOf = (problems: Problems) =>
  problems === null
    ? 'Not run yet.'
    : problems.length
      ? problems.map(problem => `- ${problem}`).join('\n')
      : 'No problems.';

/** Press Run checkPattern: the tabs pass, and the line reads No problems. Uncheck Name the tab list and run it again: the check reports the unnamed `tablist`. */
export const CheckPattern: StoryFn<typeof meta> = () => {
  const tabsRef = useRef<HTMLDivElement>(null);
  const [named, setNamed] = useState(true);
  const [problems, setProblems] = useState<Problems>(null);

  const handleNamedChange = (event: ChangeEvent<HTMLInputElement>) => {
    setNamed(event.target.checked);
    setProblems(null);
  };
  const handleRun = async () => {
    if (tabsRef.current) setProblems(await patternProblems(tabsRef.current, 'tabs'));
  };

  return (
    <div data-testid='testing-check-pattern' className={column}>
      <TabsRoot ref={tabsRef} defaultValue='overview' className='w-full'>
        <TabsList aria-label={named ? 'Sections' : undefined} className={list}>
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
      <div className={row}>
        <button type='button' className={button} onClick={handleRun}>
          Run checkPattern
        </button>
        <label className={note}>
          <input type='checkbox' checked={named} onChange={handleNamedChange} />
          Name the tab list
        </label>
      </div>
      <output data-testid='testing-check-pattern-result' className={report}>
        {resultOf(problems)}
      </output>
    </div>
  );
};

// What checkComponent renders: the tabs as a consumer writes them. The test id goes on the root,
// the analytics id on the tab list (the control people use), and each repeated part gets its own
// test id. `name` and `part` put one part's check props on that part.
type RootProps = CheckProps & Partial<Pick<PartCheckProps, 'className' | 'ref'>>;
type PartName = 'TabsList' | 'TabsTrigger' | 'TabsContent';
const tabsFor = (
  { 'data-analytics-id': analyticsId, ...extra }: RootProps,
  keyed: boolean,
  name?: PartName,
  part: Partial<PartCheckProps> = {},
): ReactElement => {
  const base = extra['data-testid'];
  const testId = (slot: string, key: string) => (keyed ? `${base}--${slot}-${key}` : undefined);
  const on = (partName: PartName) => (name === partName ? part : {});
  return (
    <TabsRoot defaultValue='overview' {...extra} className={cn('w-full', extra.className)}>
      <TabsList
        aria-label='Sections'
        data-analytics-id={analyticsId}
        {...on('TabsList')}
        className={cn(list, on('TabsList').className)}
      >
        <TabsTrigger
          value='overview'
          data-testid={testId('trigger', 'overview')}
          {...on('TabsTrigger')}
          className={cn(trigger, on('TabsTrigger').className)}
        >
          Overview
        </TabsTrigger>
        <TabsTrigger
          value='settings'
          data-testid={testId('trigger', 'settings')}
          className={trigger}
        >
          Settings
        </TabsTrigger>
        <TabsIndicator className={indicator} />
      </TabsList>
      <TabsContent
        value='overview'
        data-testid={testId('content', 'overview')}
        {...on('TabsContent')}
        className={cn(panel, on('TabsContent').className)}
      >
        Overview panel
      </TabsContent>
      <TabsContent value='settings' data-testid={testId('content', 'settings')} className={panel}>
        Settings panel
      </TabsContent>
    </TabsRoot>
  );
};

/** Press Run checkComponent: it renders the tabs below the button with a `data-testid` and a `data-analytics-id` and prints one line per check. Server and direction are `SKIP`: they need `spec.primitive`. Uncheck Key each tab's test id and run it again: `testid` fails, as two tabs share `tabs--trigger` and two panels `tabs--content`. */
export const CheckComponent: StoryFn<typeof meta> = () => {
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<Root | null>(null);
  const [keyed, setKeyed] = useState(true);
  const [lines, setLines] = useState('Not run yet.');

  const handleKeyedChange = (event: ChangeEvent<HTMLInputElement>) => {
    setKeyed(event.target.checked);
    setLines('Not run yet.');
  };
  const handleRun = async () => {
    const host = hostRef.current;
    if (!host) return;
    // One React root for every run: the tabs it rendered last stay on screen.
    rootRef.current ??= createRoot(host);
    const root = rootRef.current;
    // checkComponent needs the rendered root back at once: flushSync renders before it returns.
    const render = (element: ReactElement) => {
      flushSync(() => root.render(element));
      const rendered = host.firstElementChild;
      if (!rendered) throw new Error('The tabs rendered nothing');
      return rendered;
    };
    const result = await checkComponent(extra => render(tabsFor(extra, keyed)), {
      name: 'Tabs',
      pattern: 'tabs',
      parts: {
        TabsList: (extra, part) => render(tabsFor(extra, keyed, 'TabsList', part)),
        TabsTrigger: (extra, part) => render(tabsFor(extra, keyed, 'TabsTrigger', part)),
        TabsContent: (extra, part) => render(tabsFor(extra, keyed, 'TabsContent', part)),
      },
    });
    setLines(formatReport(result));
  };

  return (
    <div data-testid='testing-check-component' className={column}>
      <div className={row}>
        <button type='button' className={button} onClick={handleRun}>
          Run checkComponent
        </button>
        <label className={note}>
          <input type='checkbox' checked={keyed} onChange={handleKeyedChange} />
          Key each tab's test id
        </label>
      </div>
      <div ref={hostRef} className='w-full' />
      <output data-testid='testing-check-component-result' className={report}>
        {lines}
      </output>
    </div>
  );
};
