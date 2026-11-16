import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Tabs',
  component: TabsRoot,
  parameters: {
    docs: {
      description: {
        component:
          'Unstyled Tabs primitive on the behaviors kernel (APG `tabs`): one tab stop, the selected tab (a `tabbable` trigger is one of its own), arrow keys move between tabs, Home/End jump, disabled tabs are skipped. `onValueChange(value, details)` can veto a switch with `details.cancel()`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof TabsRoot>;

export default meta;

const triggerClass =
  'px-12 py-6 border-b-2 border-transparent text-text-secondary data-[selected]:border-border-strong-primary data-[selected]:text-text-primary data-[disabled]:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';

export const Basic: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a'>
    <TabsList aria-label='Sections' className='flex gap-4'>
      <TabsTrigger value='a' className={triggerClass}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={triggerClass}>
        Settings
      </TabsTrigger>
      <TabsTrigger value='c' className={triggerClass}>
        Logs
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className='p-12'>
      Overview panel
    </TabsContent>
    <TabsContent value='b' className='p-12'>
      Settings panel
    </TabsContent>
    <TabsContent value='c' className='p-12'>
      Logs panel
    </TabsContent>
  </TabsRoot>
);

export const Vertical: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' orientation='vertical' className='flex gap-12'>
    <TabsList aria-label='Sections' className='flex flex-col gap-4'>
      <TabsTrigger value='a' className={triggerClass}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={triggerClass}>
        Settings
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className='p-12'>
      Overview panel (ArrowUp / ArrowDown)
    </TabsContent>
    <TabsContent value='b' className='p-12'>
      Settings panel (ArrowUp / ArrowDown)
    </TabsContent>
  </TabsRoot>
);

export const ManualActivation: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a' activationMode='manual'>
    <TabsList aria-label='Sections' className='flex gap-4'>
      <TabsTrigger value='a' className={triggerClass}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={triggerClass}>
        Settings
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className='p-12'>
      Arrows move focus only; Enter or Space selects.
    </TabsContent>
    <TabsContent value='b' className='p-12'>
      Settings panel
    </TabsContent>
  </TabsRoot>
);

export const DisabledTab: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue='a'>
    <TabsList aria-label='Sections' className='flex gap-4'>
      <TabsTrigger value='a' className={triggerClass}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' disabled className={triggerClass}>
        Settings (disabled)
      </TabsTrigger>
      <TabsTrigger value='c' className={triggerClass}>
        Logs
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className='p-12'>
      Arrow keys skip the disabled tab.
    </TabsContent>
    <TabsContent value='b' className='p-12'>
      Settings panel
    </TabsContent>
    <TabsContent value='c' className='p-12'>
      Logs panel
    </TabsContent>
  </TabsRoot>
);

export const Controlled: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState('a');

  const handleValueChange = (next: string) => setValue(next);

  return (
    <TabsRoot data-testid='tabs' value={value} onValueChange={handleValueChange}>
      <p data-testid='tabs-value'>Selected: {value}</p>
      <TabsList aria-label='Sections' className='flex gap-4'>
        <TabsTrigger value='a' className={triggerClass}>
          Overview
        </TabsTrigger>
        <TabsTrigger value='b' className={triggerClass}>
          Settings
        </TabsTrigger>
      </TabsList>
      <TabsContent value='a' className='p-12'>
        Overview panel
      </TabsContent>
      <TabsContent value='b' className='p-12'>
        Settings panel
      </TabsContent>
    </TabsRoot>
  );
};

export const NothingSelected: StoryFn<typeof meta> = () => (
  <TabsRoot data-testid='tabs' defaultValue={null}>
    <TabsList aria-label='Sections' className='flex gap-4'>
      <TabsTrigger value='a' className={triggerClass}>
        Overview
      </TabsTrigger>
      <TabsTrigger value='b' className={triggerClass}>
        Settings
      </TabsTrigger>
    </TabsList>
    <TabsContent value='a' className='p-12'>
      Overview panel
    </TabsContent>
    <TabsContent value='b' className='p-12'>
      Settings panel
    </TabsContent>
  </TabsRoot>
);

export const VetoChange: StoryFn<typeof meta> = () => {
  const [locked, setLocked] = useState(true);

  const handleLockedChange = () => setLocked(current => !current);
  const handleValueChange = (_next: string, details: ChangeDetails) => {
    if (locked) details.cancel();
  };

  return (
    <TabsRoot data-testid='tabs' defaultValue='a' onValueChange={handleValueChange}>
      <label className='flex gap-8 p-12'>
        <input
          type='checkbox'
          checked={locked}
          onChange={handleLockedChange}
          data-testid='tabs-locked'
        />
        Unsaved changes (cancel every switch)
      </label>
      <TabsList aria-label='Sections' className='flex gap-4'>
        <TabsTrigger value='a' className={triggerClass}>
          Overview
        </TabsTrigger>
        <TabsTrigger value='b' className={triggerClass}>
          Settings
        </TabsTrigger>
      </TabsList>
      <TabsContent value='a' className='p-12'>
        Overview panel
      </TabsContent>
      <TabsContent value='b' className='p-12'>
        Settings panel
      </TabsContent>
    </TabsRoot>
  );
};
