// TimelineConnector (the rail column), TimelineContent and the text parts are layout and type with
// no behavior: the DS ones, re-exported. The primitive's connector, title, time and description
// parts are not used, so DS events stay unnamed (`aria-labelledby` would name them by their title).
export {
  TimelineConnector,
  type TimelineConnectorProps,
} from '../../../components/Timeline/TimelineConnector';
export {
  TimelineContent,
  type TimelineContentProps,
} from '../../../components/Timeline/TimelineContent';
export {
  TimelineDescription,
  type TimelineDescriptionProps,
} from '../../../components/Timeline/TimelineDescription';
export { TimelineTitle, type TimelineTitleProps } from '../../../components/Timeline/TimelineTitle';
export { Timeline, type TimelineProps } from './Timeline';
export { TimelineIndicator, type TimelineIndicatorProps } from './TimelineIndicator';
export { TimelineItem, type TimelineItemProps } from './TimelineItem';
export { TimelineSeparator, type TimelineSeparatorProps } from './TimelineSeparator';
