// Do / Don't instances for the docs site (Tabs.guide.md). Not stories and not published.
import { SegmentedTabs } from '../SegmentedTabs/SegmentedTabs';
import { SegmentedTabsList } from '../SegmentedTabs/SegmentedTabsList';
import { SegmentedTabsTrigger } from '../SegmentedTabs/SegmentedTabsTrigger';
import { Tabs } from './Tabs';
import { TabsContent } from './TabsContent';
import { TabsList } from './TabsList';
import { TabsTrigger } from './TabsTrigger';

export const PillsUnderTabs = () => (
  <div className='w-320'>
    <Tabs defaultValue='activity'>
      <TabsList>
        <TabsTrigger value='overview'>Overview</TabsTrigger>
        <TabsTrigger value='activity'>Activity</TabsTrigger>
        <TabsTrigger value='settings'>Settings</TabsTrigger>
      </TabsList>
      <TabsContent value='activity'>
        <div className='px-24 pt-12'>
          <SegmentedTabs defaultValue='attacks'>
            <SegmentedTabsList>
              <SegmentedTabsTrigger value='attacks'>Attacks</SegmentedTabsTrigger>
              <SegmentedTabsTrigger value='incidents'>Incidents</SegmentedTabsTrigger>
            </SegmentedTabsList>
          </SegmentedTabs>
        </div>
      </TabsContent>
    </Tabs>
  </div>
);

export const TabsUnderTabs = () => (
  <div className='w-320'>
    <Tabs defaultValue='activity'>
      <TabsList>
        <TabsTrigger value='overview'>Overview</TabsTrigger>
        <TabsTrigger value='activity'>Activity</TabsTrigger>
        <TabsTrigger value='settings'>Settings</TabsTrigger>
      </TabsList>
      <TabsContent value='activity'>
        <Tabs defaultValue='attacks'>
          <TabsList>
            <TabsTrigger value='attacks'>Attacks</TabsTrigger>
            <TabsTrigger value='incidents'>Incidents</TabsTrigger>
          </TabsList>
        </Tabs>
      </TabsContent>
    </Tabs>
  </div>
);
