import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  DashboardGrid,
  type DashboardGridChangeDetails,
  type DashboardLayout,
  DashboardWidget,
  DashboardWidgetHandle,
  DashboardWidgetResize,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/DashboardGrid',
  component: DashboardGrid,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "A dashboard of widgets on a column grid. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own that moves widgets the way UI SDK's `createReorder` moves items. Drag a widget by its grip: it stays under the pointer while the grid draws a dashed slot where it would land and the widgets in the way move down. Drag its corner to resize it, a cell at a time. From the keyboard, focus the grip or the corner, press Space or Enter to pick the widget up, move or resize it with the arrows (Left and Right swap in right to left), and press Space or Enter to drop it; Escape or Tab puts it back. Only the drop changes the layout, as one change, and every step is announced. `value` is each widget's box in cells by its id; `columns` defaults to 12.",
      },
    },
  },
} satisfies Meta<typeof DashboardGrid>;

export default meta;

interface Widget {
  title: string;
  body: string[];
}

const WIDGETS: Record<string, Widget> = {
  attacks: {
    title: 'Attacks, last 24h',
    body: ['12,480 blocked', 'SQLi 41% · XSS 22% · RCE 9%', '+18% vs. yesterday'],
  },
  incidents: {
    title: 'Open incidents',
    body: [
      'BOLA on /orders/{id} — critical',
      'SSRF via webhook URL — high',
      'Credential stuffing — medium',
    ],
  },
  hosts: {
    title: 'Top attacked hosts',
    body: ['api.acme.io — 6,210', 'login.acme.io — 3,904', 'cdn.acme.io — 1,122'],
  },
  rules: {
    title: 'Rule hits',
    body: ['r-1042 block anomalous logins — 812', 'r-0977 rate limit /graphql — 430'],
  },
  nodes: {
    title: 'Filtering nodes',
    body: ['14 of 15 online', 'eu-west-2 node 3 offline'],
  },
};

const LAYOUT: DashboardLayout = {
  attacks: { x: 0, y: 0, w: 8, h: 2 },
  incidents: { x: 8, y: 0, w: 4, h: 2 },
  hosts: { x: 0, y: 2, w: 4, h: 2 },
  rules: { x: 4, y: 2, w: 5, h: 2 },
  nodes: { x: 9, y: 2, w: 3, h: 2 },
};

/**
 * A security overview: the layout is controlled, and the last change shows below the grid. Drag a
 * grip to move a widget or the corner to resize it, or focus either, press Space, use the arrows and
 * press Space again. Escape mid-move puts the widget back.
 */
export const Basic: StoryFn<typeof meta> = () => {
  const [layout, setLayout] = useState(LAYOUT);
  const [last, setLast] = useState('');
  const handleValueChange = (next: DashboardLayout, details: DashboardGridChangeDetails) => {
    setLayout(next);
    const box = details.widget ? next[details.widget] : undefined;
    if (details.widget && box) {
      setLast(
        `${WIDGETS[details.widget]?.title}: ${details.action} by ${details.reason} to column ${box.x + 1}, row ${box.y + 1}, ${box.w}×${box.h}`,
      );
    }
  };
  return (
    <div className='flex flex-col gap-12'>
      <DashboardGrid
        aria-label='Security overview'
        value={layout}
        onValueChange={handleValueChange}
        data-testid='dashboard'
      >
        {Object.entries(WIDGETS).map(([id, widget]) => (
          <DashboardWidget key={id} value={id} label={widget.title}>
            <div className='flex items-center gap-4'>
              <DashboardWidgetHandle />
              <h3 className='text-sm font-medium text-text-primary'>{widget.title}</h3>
            </div>
            <ul className='flex flex-col gap-4 ps-8 text-sm text-text-secondary'>
              {widget.body.map(line => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <DashboardWidgetResize />
          </DashboardWidget>
        ))}
      </DashboardGrid>
      <p className='text-sm text-text-secondary' data-testid='dashboard--last'>
        {last ? `Last change: ${last}` : 'No changes yet'}
      </p>
    </div>
  );
};

const COMPACT: DashboardLayout = {
  attacks: { x: 0, y: 0, w: 4, h: 2 },
  incidents: { x: 4, y: 0, w: 2, h: 2 },
  hosts: { x: 0, y: 2, w: 3, h: 2 },
};

/** `columns={6}`: a narrower grid, e.g. a side panel; widgets never go past the last column. */
export const SixColumns: StoryFn<typeof meta> = () => (
  <div className='max-w-[720px]'>
    <DashboardGrid
      aria-label='Incident summary'
      columns={6}
      defaultValue={COMPACT}
      data-testid='dashboard'
    >
      {Object.keys(COMPACT).map(id => (
        <DashboardWidget key={id} value={id} label={WIDGETS[id]?.title ?? id}>
          <div className='flex items-center gap-4'>
            <DashboardWidgetHandle />
            <h3 className='text-sm font-medium text-text-primary'>{WIDGETS[id]?.title}</h3>
          </div>
          <p className='ps-8 text-sm text-text-secondary'>{WIDGETS[id]?.body[0]}</p>
          <DashboardWidgetResize />
        </DashboardWidget>
      ))}
    </DashboardGrid>
  </div>
);

const TALL: DashboardLayout = {
  attacks: { x: 0, y: 0, w: 6, h: 2 },
  incidents: { x: 6, y: 0, w: 6, h: 2 },
  hosts: { x: 0, y: 2, w: 6, h: 2 },
  rules: { x: 6, y: 2, w: 6, h: 2 },
  nodes: { x: 0, y: 4, w: 12, h: 2 },
};

/**
 * `preview`: a dashboard taller than its panel. A copy of the dragged widget floats above the page while
 * the widget stays as the dashed slot it lands in, and a drag near the panel's top or bottom edge
 * scrolls it. Without `preview` the widget itself rides the pointer, which a scroller would grow under.
 */
export const ScrollingPanel: StoryFn<typeof meta> = () => (
  <div className='max-h-[320px] overflow-auto rounded-12 border border-border-primary-light p-12'>
    <DashboardGrid
      aria-label='Security overview'
      preview
      defaultValue={TALL}
      data-testid='dashboard'
    >
      {Object.entries(WIDGETS).map(([id, widget]) => (
        <DashboardWidget key={id} value={id} label={widget.title}>
          <div className='flex items-center gap-4'>
            <DashboardWidgetHandle />
            <h3 className='text-sm font-medium text-text-primary'>{widget.title}</h3>
          </div>
          <p className='ps-8 text-sm text-text-secondary'>{widget.body[0]}</p>
          <DashboardWidgetResize />
        </DashboardWidget>
      ))}
    </DashboardGrid>
  </div>
);

/** `disabled`: a read-only dashboard, e.g. for a viewer role; grips and corners leave the tab order. */
export const Disabled: StoryFn<typeof meta> = () => (
  <DashboardGrid
    aria-label='Shared security overview'
    disabled
    defaultValue={LAYOUT}
    data-testid='dashboard'
  >
    {Object.entries(WIDGETS).map(([id, widget]) => (
      <DashboardWidget key={id} value={id} label={widget.title}>
        <div className='flex items-center gap-4'>
          <DashboardWidgetHandle />
          <h3 className='text-sm font-medium text-text-primary'>{widget.title}</h3>
        </div>
        <p className='ps-8 text-sm text-text-secondary'>{widget.body[0]}</p>
        <DashboardWidgetResize />
      </DashboardWidget>
    ))}
  </DashboardGrid>
);

/** Right to left: columns run from the right, Left and Right swap while a widget is picked up, and the corner mirrors. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl'>
    <DashboardGrid aria-label='Security overview' defaultValue={LAYOUT} data-testid='dashboard'>
      {Object.entries(WIDGETS).map(([id, widget]) => (
        <DashboardWidget key={id} value={id} label={widget.title}>
          <div className='flex items-center gap-4'>
            <DashboardWidgetHandle />
            <h3 className='text-sm font-medium text-text-primary'>
              <bdi>{widget.title}</bdi>
            </h3>
          </div>
          {/* English text in a right-to-left page: isolated, so its numbers stay in place. */}
          <p className='ps-8 text-sm text-text-secondary'>
            <bdi>{widget.body[0]}</bdi>
          </p>
          <DashboardWidgetResize />
        </DashboardWidget>
      ))}
    </DashboardGrid>
  </div>
);
