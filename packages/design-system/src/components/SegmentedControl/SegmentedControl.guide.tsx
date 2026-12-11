// Do / Don't instances for the docs site (SegmentedControl.guide.md). Not stories and not published.
import { SegmentedControl } from './SegmentedControl';
import { SegmentedControlItem } from './SegmentedControlItem';

export const FewSegments = () => (
  <SegmentedControl defaultValue='day' aria-label='Period'>
    <SegmentedControlItem value='day'>Day</SegmentedControlItem>
    <SegmentedControlItem value='week'>Week</SegmentedControlItem>
    <SegmentedControlItem value='month'>Month</SegmentedControlItem>
  </SegmentedControl>
);

export const TooManySegments = () => (
  <SegmentedControl defaultValue='hour' aria-label='Period'>
    <SegmentedControlItem value='hour'>Hour</SegmentedControlItem>
    <SegmentedControlItem value='day'>Day</SegmentedControlItem>
    <SegmentedControlItem value='week'>Week</SegmentedControlItem>
    <SegmentedControlItem value='month'>Month</SegmentedControlItem>
    <SegmentedControlItem value='quarter'>Quarter</SegmentedControlItem>
    <SegmentedControlItem value='year'>Year</SegmentedControlItem>
    <SegmentedControlItem value='all'>All time</SegmentedControlItem>
  </SegmentedControl>
);
