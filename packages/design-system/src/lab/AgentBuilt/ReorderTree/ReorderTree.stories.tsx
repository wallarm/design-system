import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { ChangeDetails } from '@wallarm-org/behaviors';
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
  title: 'Behaviors/Lab/Agent-built/ReorderTree',
  component: ReorderTree,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A tree of folders and rules people reorder and move between folders. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes: an APG tree with one tab stop, where Alt+ArrowUp/Down move the focused row among its siblings, Alt+ArrowRight moves it into the folder above and Alt+ArrowLeft moves it out (mirrored right to left). A pointer drags a row by its handle: a copy floats just below the pointer, so the drop mark under it stays in view, the row stays as a dashed slot, and a line before or after a row, or a highlighted folder, shows where it lands; Escape puts it back. Every move is announced as "<row> moved in <folder>, position N of M". The tree is the value; the root renders the rows that show through a function child.',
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

const renderRows = (rows: ReorderTreeRow[]) =>
  rows.map(row => (
    <ReorderTreeItem key={row.item.value} value={row.item.value}>
      <ReorderTreeToggle />
      <span className='truncate'>{row.item.label}</span>
      <ReorderTreeHandle />
    </ReorderTreeItem>
  ));

const renderRowsWithoutHandles = (rows: ReorderTreeRow[]) =>
  rows.map(row => (
    <ReorderTreeItem key={row.item.value} value={row.item.value}>
      <ReorderTreeToggle />
      <span className='truncate'>{row.item.label}</span>
    </ReorderTreeItem>
  ));

/** A rule policy: rules run top to bottom, and the folder sets what a match does. */
export const Basic: StoryFn<typeof meta> = () => {
  const [policy, setPolicy] = useState(POLICY);
  const [last, setLast] = useState('');
  const handleValueChange = (
    next: ReorderTreeNode[],
    details: ChangeDetails<ReorderTreeReason> & ReorderTreeMove,
  ) => {
    setPolicy(next);
    setLast(`${details.id} ${details.position} ${details.target} by ${details.reason}`);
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
        {renderRows}
      </ReorderTree>
      <p className='text-sm text-text-secondary' data-testid='reorder-tree--value'>
        {last
          ? `Moved ${last}`
          : 'Drag a rule by its grip, or focus it and press Alt and an arrow.'}
      </p>
    </div>
  );
};

/** Three levels deep and uncontrolled: hosts grouped by environment and region. */
export const NestedHosts: StoryFn<typeof meta> = () => (
  <div className='w-400'>
    <ReorderTree
      aria-label='Protected hosts'
      defaultValue={HOSTS}
      defaultExpanded={['prod', 'prod-eu', 'prod-us', 'staging']}
      data-testid='reorder-tree'
    >
      {renderRows}
    </ReorderTree>
  </div>
);

/** Folders start closed: a drop into the middle of a folder row opens it. */
export const Collapsed: StoryFn<typeof meta> = () => (
  <div className='w-400'>
    <ReorderTree aria-label='Rule policy' defaultValue={POLICY} data-testid='reorder-tree'>
      {renderRows}
    </ReorderTree>
  </div>
);

/** No handles: rows move by keyboard only. */
export const KeyboardOnly: StoryFn<typeof meta> = () => (
  <div className='w-400'>
    <ReorderTree
      aria-label='Rule policy'
      defaultValue={POLICY}
      defaultExpanded={['block', 'monitor']}
      data-testid='reorder-tree'
    >
      {renderRowsWithoutHandles}
    </ReorderTree>
  </div>
);

/** Right to left: indentation and the chevron mirror, and Alt+ArrowLeft moves into a folder. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl' className='w-400'>
    <ReorderTree
      aria-label='Rule policy'
      defaultValue={POLICY}
      defaultExpanded={['block']}
      data-testid='reorder-tree'
    >
      {renderRows}
    </ReorderTree>
  </div>
);
