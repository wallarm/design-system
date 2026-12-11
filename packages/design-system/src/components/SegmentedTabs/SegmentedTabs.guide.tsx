// Do / Don't instances for the docs site (SegmentedTabs.guide.md). Not stories and not published.
import { Ellipsis } from '../../icons/Ellipsis';
import { SegmentedTabs } from './SegmentedTabs';
import { SegmentedTabsButton } from './SegmentedTabsButton';
import { SegmentedTabsList } from './SegmentedTabsList';
import { SegmentedTabsSeparator } from './SegmentedTabsSeparator';
import { SegmentedTabsTrigger } from './SegmentedTabsTrigger';

export const ShortRow = () => (
  <div className='w-320'>
    <SegmentedTabs defaultValue='all'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='all'>All</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='active'>Active</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='blocked'>Blocked</SegmentedTabsTrigger>
        <SegmentedTabsSeparator />
        <SegmentedTabsButton>
          <Ellipsis />
          More
        </SegmentedTabsButton>
      </SegmentedTabsList>
    </SegmentedTabs>
  </div>
);

export const LongRow = () => (
  <div className='w-320'>
    <SegmentedTabs defaultValue='all'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='all'>All</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='active'>Active</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='blocked'>Blocked</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='monitored'>Monitored</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='resolved'>Resolved</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='ignored'>Ignored</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='archived'>Archived</SegmentedTabsTrigger>
      </SegmentedTabsList>
    </SegmentedTabs>
  </div>
);
