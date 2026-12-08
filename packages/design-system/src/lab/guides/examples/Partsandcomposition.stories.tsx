import { type FocusEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { tabs } from '@wallarm-org/behaviors';
import {
  createParts,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsRoot,
  TabsTrigger,
  usePart,
  usePrimitive,
  useSlotState,
} from '@wallarm-org/behaviors/react';
import {
  cn,
  focusRingClasses,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/Partsandcomposition',
  component: TabsRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof TabsRoot>;

export default meta;

const list = tabsListRecipe({ size: 'medium' });
const trigger = tabsTriggerRecipe({ size: 'medium' });
const indicator = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  tabsIndicatorRecipe({ variant: 'default' }),
);
const panel = cn(focusRingClasses, 'py-12 text-sm text-text-primary');
const frame = 'flex w-600 flex-col gap-12';
const readout = 'font-mono text-xs text-text-secondary whitespace-pre-wrap';

// The same tabs primitive, with renamed parts and the trigger's data-slot set to `segment`.
const {
  Root: Segments,
  List: SegmentList,
  Trigger: Segment,
  Content: SegmentPanel,
} = createParts(tabs, {
  root: 'div',
  list: 'div',
  trigger: { as: 'button', slot: 'segment' },
  indicator: 'span',
  content: 'div',
});

const NOTHING = 'Focus a tab or a panel to see its attributes.';
const ATTRIBUTES = ['role', 'data-slot', 'data-testid', 'data-analytics-id'];

/** The attributes of the nearest part around a focused element, one per line. */
const describePart = (target: EventTarget) => {
  const part = target instanceof Element ? target.closest('[data-slot]') : null;
  if (!part) return NOTHING;
  const lines = ATTRIBUTES.filter(name => part.hasAttribute(name)).map(
    name => `${name}="${part.getAttribute(name)}"`,
  );
  return [`<${part.tagName.toLowerCase()}>`, ...lines].join('\n');
};

/** Focus Overview, then press Right Arrow: the line below shows the focused tab's own `button`, with `role="tab"`, `data-slot="tabs-trigger"`, the derived `data-testid="parts-tabs--trigger"` and its `data-analytics-id`, all on the one element. */
export const Attributes: StoryFn<typeof meta> = () => {
  const [seen, setSeen] = useState(NOTHING);

  const handleFocus = (event: FocusEvent) => setSeen(describePart(event.target));

  return (
    <div data-testid='parts-attributes' className={frame} onFocus={handleFocus}>
      <TabsRoot data-testid='parts-tabs' defaultValue='overview'>
        <TabsList aria-label='Rule sections' className={list}>
          <TabsTrigger value='overview' data-analytics-id='rule-tab-overview' className={trigger}>
            Overview
          </TabsTrigger>
          <TabsTrigger value='settings' data-analytics-id='rule-tab-settings' className={trigger}>
            Settings
          </TabsTrigger>
          <TabsIndicator className={indicator} />
        </TabsList>
        <TabsContent value='overview' className={panel}>
          Overview panel
        </TabsContent>
        <TabsContent value='settings' className={panel}>
          Settings panel
        </TabsContent>
      </TabsRoot>
      <output data-testid='parts-attributes-readout' className={readout}>
        {seen}
      </output>
    </div>
  );
};

/** Docs is an `<a href>` through `asChild`. Focus Overview and press Right Arrow: the link takes focus, is selected and shows `role="tab"`, and the browser follows it to `#docs`. */
export const AsChild: StoryFn<typeof meta> = () => {
  const [seen, setSeen] = useState(NOTHING);

  const handleFocus = (event: FocusEvent) => setSeen(describePart(event.target));

  return (
    <div data-testid='parts-as-child' className={frame} onFocus={handleFocus}>
      <TabsRoot data-testid='parts-link-tabs' defaultValue='overview'>
        <TabsList aria-label='Help sections' className={list}>
          <TabsTrigger value='overview' className={trigger}>
            Overview
          </TabsTrigger>
          <TabsTrigger value='docs' asChild className={trigger}>
            <a href='#docs'>Docs</a>
          </TabsTrigger>
          <TabsIndicator className={indicator} />
        </TabsList>
        <TabsContent value='overview' className={panel}>
          Overview panel
        </TabsContent>
        <TabsContent value='docs' className={panel}>
          Docs panel
        </TabsContent>
      </TabsRoot>
      <output data-testid='parts-as-child-readout' className={readout}>
        {seen}
      </output>
    </div>
  );
};

/** Parts from your own `createParts(tabs, …)` call. Focus Daily, then press Right Arrow: Weekly is selected, and the line below shows `data-slot="segment"` and `data-testid="parts-segments--trigger"`: the test id keeps the slot's name. */
export const RenamedParts: StoryFn<typeof meta> = () => {
  const [seen, setSeen] = useState(NOTHING);

  const handleFocus = (event: FocusEvent) => setSeen(describePart(event.target));

  return (
    <div data-testid='parts-renamed' className={frame} onFocus={handleFocus}>
      <Segments data-testid='parts-segments' defaultValue='daily'>
        <SegmentList aria-label='Report period' className={list}>
          <Segment value='daily' className={trigger}>
            Daily
          </Segment>
          <Segment value='weekly' className={trigger}>
            Weekly
          </Segment>
        </SegmentList>
        <SegmentPanel value='daily' className={panel}>
          Daily report
        </SegmentPanel>
        <SegmentPanel value='weekly' className={panel}>
          Weekly report
        </SegmentPanel>
      </Segments>
      <output data-testid='parts-renamed-readout' className={readout}>
        {seen}
      </output>
    </div>
  );
};

const handOptions = { defaultValue: 'overview' };

/** The root is written by hand with `usePrimitive` and `usePart`; the parts inside are the shipped ones. Click Settings: the line in the root, read with `useSlotState`, changes to Settings. */
export const HandWrittenRoot: StoryFn<typeof meta> = () => {
  const handle = usePrimitive(tabs, handOptions);
  const value = useSlotState(handle, state => state.value, handOptions);

  const children = (
    <>
      <p data-testid='parts-hand-value' className='text-sm text-text-secondary'>
        Selected: {value}
      </p>
      <TabsList aria-label='Account sections' className={list}>
        <TabsTrigger value='overview' className={trigger}>
          Overview
        </TabsTrigger>
        <TabsTrigger value='settings' className={trigger}>
          Settings
        </TabsTrigger>
        <TabsIndicator className={indicator} />
      </TabsList>
      <TabsContent value='overview' className={panel}>
        Overview panel
      </TabsContent>
      <TabsContent value='settings' className={panel}>
        Settings panel
      </TabsContent>
    </>
  );

  const root = usePart(
    handle,
    'root',
    {},
    { 'data-testid': 'parts-hand', className: frame, children },
  );

  // `usePart` returns null while the slot isn't present; a story renders an element.
  return <>{root}</>;
};
