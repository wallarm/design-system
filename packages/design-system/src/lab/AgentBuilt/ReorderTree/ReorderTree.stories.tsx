import { useState } from 'react';

import type { ChangeDetails } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  ReorderTree,
  ReorderTreeHandle,
  ReorderTreeItem,
  type ReorderTreeMove,
  type ReorderTreeNode,
  type ReorderTreeReason,
  type ReorderTreeRow,
  ReorderTreeToggle,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/ReorderTree',
  component: ReorderTree,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A tree of folders and rules people reorder and move between folders. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on `createTreeReorder`, the way UI SDK reorders a tree: an APG tree with one tab stop, where Space or Enter picks up the focused row with everything in it, Up and Down move it between the rows that show, Left and Right take it out a level and into the folder above (mirrored right to left), Space or Enter drops it and Escape puts it back. A pointer drags a row by its handle: a copy follows the pointer, the rows make room where it would land, and dragging sideways changes its level by one per indent. Only the drop changes the value, once, and the folder it lands in opens. Screen readers hear each step, as "Picked up `<row>`, level N in `<folder>`, position N of M." and "Dropped …". The tree is the value; the root renders the rows that show through a function child.',
      },
    },
  },
} satisfies Meta<typeof ReorderTree>;

export default meta;

const POLICY: ReorderTreeNode[] = [
  {
    value: 'block',
    label: 'Block',
    children: [
      { value: 'sqli', label: 'SQL injection in query params' },
      { value: 'rce', label: 'Remote code execution via headers' },
      { value: 'bola', label: 'BOLA on /api/v2/orders/{id}' },
    ],
  },
  {
    value: 'monitor',
    label: 'Monitor only',
    children: [
      { value: 'xss', label: 'Reflected XSS in /search' },
      { value: 'scanner', label: 'Known scanner user agents' },
    ],
  },
  { value: 'review', label: 'Needs review', children: [] },
  { value: 'rate', label: 'Rate limit /login to 10 req/min' },
  { value: 'allow', label: 'Allowlist 10.0.0.0/8 office range' },
];

const HOSTS: ReorderTreeNode[] = [
  {
    value: 'prod',
    label: 'Production',
    children: [
      {
        value: 'prod-eu',
        label: 'eu-west-1',
        children: [
          { value: 'api-eu', label: 'api.example.com' },
          { value: 'pay-eu', label: 'payments.example.com' },
        ],
      },
      {
        value: 'prod-us',
        label: 'us-east-1',
        children: [{ value: 'api-us', label: 'api.us.example.com' }],
      },
    ],
  },
  {
    value: 'staging',
    label: 'Staging',
    children: [{ value: 'api-stg', label: 'api.staging.example.com' }],
  },
  { value: 'legacy', label: 'legacy-admin.example.com' },
];
/** A rule policy: rules run top to bottom, and the folder sets what a match does. */
export const Basic: StoryFn<typeof meta> = () => {
  const [policy, setPolicy] = useState(POLICY);
  const [last, setLast] = useState('');
  const handleValueChange = (
    next: ReorderTreeNode[],
    details: ChangeDetails<ReorderTreeReason> & ReorderTreeMove,
  ) => {
    setPolicy(next);
    setLast(
      `${details.key} to ${details.parent ?? 'the top level'}, position ${details.index + 1}, by ${details.reason}`,
    );
  };
  return (
    <div className='flex w-400 flex-col gap-12'>
      <ReorderTree
        aria-label='Rule policy'
        value={policy}
        onValueChange={handleValueChange}
        defaultExpanded={['block', 'monitor']}
        data-testid='reorder-tree'
      >
        {(rows: ReorderTreeRow[]) =>
          rows.map(row => (
            <ReorderTreeItem key={row.item.value} value={row.item.value}>
              <ReorderTreeToggle />
              <span className='truncate'>{row.item.label}</span>
              <ReorderTreeHandle />
            </ReorderTreeItem>
          ))
        }
      </ReorderTree>
      <p className='text-sm text-text-secondary' data-testid='reorder-tree--value'>
        {last
          ? `Moved ${last}`
          : 'Drag a rule by its grip, or focus it, press Space, move it with the arrows and press Space again.'}
      </p>
    </div>
  );
};

/** Three levels deep and uncontrolled: picking up a region carries its hosts, and the copy counts them. */
export const NestedHosts: StoryFn<typeof meta> = () => (
  <div className='w-400'>
    <ReorderTree
      aria-label='Protected hosts'
      defaultValue={HOSTS}
      defaultExpanded={['prod', 'prod-eu', 'prod-us', 'staging']}
      data-testid='reorder-tree'
    >
      {(rows: ReorderTreeRow[]) =>
        rows.map(row => (
          <ReorderTreeItem key={row.item.value} value={row.item.value}>
            <ReorderTreeToggle />
            <span className='truncate'>{row.item.label}</span>
            <ReorderTreeHandle />
          </ReorderTreeItem>
        ))
      }
    </ReorderTree>
  </div>
);

/** Folders start closed: a row moved in under one lands last inside it, and the folder opens on drop. */
export const Collapsed: StoryFn<typeof meta> = () => (
  <div className='w-400'>
    <ReorderTree aria-label='Rule policy' defaultValue={POLICY} data-testid='reorder-tree'>
      {(rows: ReorderTreeRow[]) =>
        rows.map(row => (
          <ReorderTreeItem key={row.item.value} value={row.item.value}>
            <ReorderTreeToggle />
            <span className='truncate'>{row.item.label}</span>
            <ReorderTreeHandle />
          </ReorderTreeItem>
        ))
      }
    </ReorderTree>
  </div>
);

/** No handles: rows move by keyboard only, with Space, the arrows and Space again. */
export const KeyboardOnly: StoryFn<typeof meta> = () => (
  <div className='w-400'>
    <ReorderTree
      aria-label='Rule policy'
      defaultValue={POLICY}
      defaultExpanded={['block', 'monitor']}
      data-testid='reorder-tree'
    >
      {(rows: ReorderTreeRow[]) =>
        rows.map(row => (
          <ReorderTreeItem key={row.item.value} value={row.item.value}>
            <ReorderTreeToggle />
            <span className='truncate'>{row.item.label}</span>
          </ReorderTreeItem>
        ))
      }
    </ReorderTree>
  </div>
);

/** Right to left: indentation, the chevron and the sideways drag mirror, and ArrowLeft takes a picked-up row into a folder. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl' className='w-400'>
    <ReorderTree
      aria-label='Rule policy'
      defaultValue={POLICY}
      defaultExpanded={['block']}
      data-testid='reorder-tree'
    >
      {(rows: ReorderTreeRow[]) =>
        rows.map(row => (
          <ReorderTreeItem key={row.item.value} value={row.item.value}>
            <ReorderTreeToggle />
            <span className='truncate'>{row.item.label}</span>
            <ReorderTreeHandle />
          </ReorderTreeItem>
        ))
      }
    </ReorderTree>
  </div>
);
