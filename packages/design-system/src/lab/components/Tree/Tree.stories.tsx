import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { CircleCheck, Search, Settings } from '../../../icons';
import * as DS from '../../../index';
import { Tree, TreeItem, TreeItemContent, TreeItemHeader, type TreeProps } from './index';

const DESCRIPTION = [
  'The lab Tree (behaviors `collapsible` primitive on each collapsible item) above, today’s DS `Tree` story below, in the same state.',
  'Same API and look; differences: a collapsible header’s button has `aria-expanded` and `aria-controls`, and a closed item’s content is `hidden` once its closing transition ends, so Tab skips what it holds.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Tree',
  component: Tree,
  args: { 'data-testid': 'tree' },
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof Tree>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: StoryFn<TreeProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-240'>
      <p className={label}>Lab</p>
      <Tree {...args}>
        <TreeItem>
          <TreeItemHeader>Item 1</TreeItemHeader>
        </TreeItem>
        <TreeItem>
          <TreeItemHeader>Item 2</TreeItemHeader>
        </TreeItem>
        <TreeItem>
          <TreeItemHeader>Item 3</TreeItemHeader>
        </TreeItem>
      </Tree>
    </div>
    {/* DS: Basic (from components/Tree/Tree.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='w-240'>
        <DS.Tree {...args}>
          <DS.TreeItem>
            <DS.TreeItemHeader>Item 1</DS.TreeItemHeader>
          </DS.TreeItem>
          <DS.TreeItem>
            <DS.TreeItemHeader>Item 2</DS.TreeItemHeader>
          </DS.TreeItem>
          <DS.TreeItem>
            <DS.TreeItemHeader>Item 3</DS.TreeItemHeader>
          </DS.TreeItem>
        </DS.Tree>
      </div>
    </div>
  </DS.VStack>
);

/** `collapsible` on an item turns its header into a toggle, open by default. */
export const Collapsible: StoryFn<TreeProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className='w-320'>
      <p className={label}>Lab</p>
      <Tree gap={8} {...args}>
        <TreeItem collapsible defaultOpen>
          <TreeItemHeader>
            <Text size='xs' color='secondary'>
              Thought for 5s
            </Text>
          </TreeItemHeader>
          <TreeItemContent>
            <div className='flex flex-col gap-8'>
              <Text size='xs' color='secondary'>
                I'll fetch your custom rules so I can pick one and explain it to you.
              </Text>
              <Text size='xs' color='secondary'>
                Great! I found several custom rules. Let me pick one and explain it in detail. I'll
                go with rule ID 59133856 — it's a good example of a scoped rule with clear intent.
              </Text>
            </div>
          </TreeItemContent>
        </TreeItem>
        <TreeItem collapsible defaultOpen={false}>
          <TreeItemHeader icon={<Search size='md' className='text-text-secondary' />}>
            <Text size='xs' color='secondary'>
              Searched for ABC
            </Text>
          </TreeItemHeader>
          <TreeItemContent>
            <Text size='xs' color='secondary'>
              Search results...
            </Text>
          </TreeItemContent>
        </TreeItem>
        <TreeItem collapsible defaultOpen={false}>
          <TreeItemHeader icon={<Settings size='md' className='text-text-secondary' />}>
            <Text size='xs' color='secondary'>
              Created ABC
            </Text>
          </TreeItemHeader>
          <TreeItemContent>
            <Text size='xs' color='secondary'>
              Details about the created resource...
            </Text>
          </TreeItemContent>
        </TreeItem>
        <TreeItem>
          <TreeItemHeader icon={<CircleCheck size='md' className='text-text-secondary' />}>
            <Text size='xs' color='secondary'>
              Worked for 3m 45s
            </Text>
          </TreeItemHeader>
        </TreeItem>
      </Tree>
    </div>
    {/* DS: Collapsible (from components/Tree/Tree.stories.tsx) with args */}
    <div data-testid='ds' className='w-320'>
      <p className={label}>DS</p>
      <div className='w-320'>
        <DS.Tree gap={8} {...args}>
          <DS.TreeItem collapsible defaultOpen>
            <DS.TreeItemHeader>
              <DS.Text size='xs' color='secondary'>
                Thought for 5s
              </DS.Text>
            </DS.TreeItemHeader>
            <DS.TreeItemContent>
              <div className='flex flex-col gap-8'>
                <DS.Text size='xs' color='secondary'>
                  I'll fetch your custom rules so I can pick one and explain it to you.
                </DS.Text>
                <DS.Text size='xs' color='secondary'>
                  Great! I found several custom rules. Let me pick one and explain it in detail.
                  I'll go with rule ID 59133856 — it's a good example of a scoped rule with clear
                  intent.
                </DS.Text>
              </div>
            </DS.TreeItemContent>
          </DS.TreeItem>
          <DS.TreeItem collapsible defaultOpen={false}>
            <DS.TreeItemHeader icon={<Search size='md' className='text-text-secondary' />}>
              <DS.Text size='xs' color='secondary'>
                Searched for ABC
              </DS.Text>
            </DS.TreeItemHeader>
            <DS.TreeItemContent>
              <DS.Text size='xs' color='secondary'>
                Search results...
              </DS.Text>
            </DS.TreeItemContent>
          </DS.TreeItem>
          <DS.TreeItem collapsible defaultOpen={false}>
            <DS.TreeItemHeader icon={<Settings size='md' className='text-text-secondary' />}>
              <DS.Text size='xs' color='secondary'>
                Created ABC
              </DS.Text>
            </DS.TreeItemHeader>
            <DS.TreeItemContent>
              <DS.Text size='xs' color='secondary'>
                Details about the created resource...
              </DS.Text>
            </DS.TreeItemContent>
          </DS.TreeItem>
          <DS.TreeItem>
            <DS.TreeItemHeader icon={<CircleCheck size='md' className='text-text-secondary' />}>
              <DS.Text size='xs' color='secondary'>
                Worked for 3m 45s
              </DS.Text>
            </DS.TreeItemHeader>
          </DS.TreeItem>
        </DS.Tree>
      </div>
    </div>
  </DS.VStack>
);
