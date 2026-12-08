import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { tabs } from '@wallarm-org/behaviors';
import { createParts, usePart, usePrimitive } from '@wallarm-org/behaviors/react';
import {
  cn,
  focusRingClasses,
  tabsIndicatorRecipe,
  tabsListRecipe,
  tabsTriggerRecipe,
} from '../../../../recipes';

// The shipped `TabsRoot`, `TabsTrigger`… are `createParts(tabs, …)` too. This set renames the
// parts and gives the trigger a `data-slot` of its own with a `{ as, slot }` spec.
const {
  Root: Sections,
  List: SectionList,
  Trigger: SectionTab,
  Indicator: SectionLine,
  Content: SectionPanel,
} = createParts(tabs, {
  root: 'div',
  list: 'div',
  trigger: { as: 'button', slot: 'section-tab' },
  indicator: 'span',
  content: 'div',
});

const meta = {
  title: 'Behaviors/Examples/Core/Render a primitive',
  component: Sections,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Sections>;

export default meta;

const list = tabsListRecipe({ size: 'medium' });
const tab = tabsTriggerRecipe({ size: 'medium' });
const line = cn(
  'absolute transition-[left,width] duration-150 motion-reduce:transition-none',
  tabsIndicatorRecipe({ variant: 'default' }),
);
const panel = cn(focusRingClasses, 'py-12 text-sm text-text-primary');
const root = 'w-600';

/** Focus Overview, then press Right Arrow: Settings is selected and its panel shows, as with `TabsTrigger`. Each tab is a `button` with `data-slot="section-tab"` and `data-testid="sections--trigger"`. */
export const RenamedParts: StoryFn<typeof meta> = () => (
  <Sections data-testid='sections' defaultValue='overview' className={root}>
    <SectionList aria-label='Sections' className={list}>
      <SectionTab value='overview' className={tab}>
        Overview
      </SectionTab>
      <SectionTab value='settings' className={tab}>
        Settings
      </SectionTab>
      <SectionTab value='logs' className={tab}>
        Logs
      </SectionTab>
      <SectionLine className={line} />
    </SectionList>
    <SectionPanel value='overview' className={panel}>
      Overview panel
    </SectionPanel>
    <SectionPanel value='settings' className={panel}>
      Settings panel
    </SectionPanel>
    <SectionPanel value='logs' className={panel}>
      Logs panel
    </SectionPanel>
  </Sections>
);

/** The root here is `usePrimitive` plus `usePart`, not `Sections`. Click Logs or press the arrows: the generated parts inside find this instance and work as before. */
export const HandWrittenRoot: StoryFn<typeof meta> = () => {
  const handle = usePrimitive(tabs, { defaultValue: 'logs' });
  const children = (
    <>
      <SectionList aria-label='Sections' className={list}>
        <SectionTab value='overview' className={tab}>
          Overview
        </SectionTab>
        <SectionTab value='logs' className={tab}>
          Logs
        </SectionTab>
        <SectionLine className={line} />
      </SectionList>
      <SectionPanel value='overview' className={panel}>
        Overview panel
      </SectionPanel>
      <SectionPanel value='logs' className={panel}>
        Logs panel
      </SectionPanel>
    </>
  );
  const rendered = usePart(
    handle,
    'root',
    {},
    { children, className: root, 'data-testid': 'sections' },
  );
  return <>{rendered}</>;
};
