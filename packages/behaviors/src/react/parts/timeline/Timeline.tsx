// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { type ComponentProps, useId } from 'react';

import { timeline } from '../../../primitives/timeline/timelinePrimitive';
import { createParts } from '../../createParts';

const parts = createParts(timeline, {
  root: 'div',
  item: 'div',
  marker: 'div',
  connector: 'div',
  time: 'time',
  title: 'div',
  description: 'div',
});

/**
 * Unstyled Timeline parts on the behaviors kernel; published from `./react` as `TimelineRoot` (a
 * list of events, or a feed with `feed`; `asChild` renders an `<ol>`), `TimelineMarker` (the dot or
 * icon on the line, hidden from assistive technology unless `decorative={false}`),
 * `TimelineConnector` (the line to the next event, hidden), `TimelineTime` (a `<time>`; pass
 * `dateTime`; it describes its event), `TimelineTitle` (names its event) and `TimelineDescription`
 * (describes it).
 * @experimental
 */
export const { Root, Marker, Connector, Time, Title, Description } = parts;

/**
 * One event, published as `TimelineItem`: one tab stop with arrow keys between events (unless the
 * root is `interactive={false}`); links and buttons inside stay in the tab order. `value` names it
 * for the controller's `focus()`; one is generated when left out.
 * @experimental
 */
export function Item(props: ComponentProps<typeof parts.Item>) {
  const generated = useId();
  return <parts.Item {...props} value={props.value ?? generated} />;
}
Item.displayName = 'TimelineItem';
