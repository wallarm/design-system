import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as ArkStories from '../../../components/Tree/Tree.stories';
import { CircleCheck, Search, Settings } from '../../../icons';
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

// The DS stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<
  Exclude<keyof typeof ArkStories, 'default'>,
  FC<TreeProps>
>;

const label = 'text-xs text-text-secondary mb-8';

export const Basic: StoryFn<TreeProps> = args => (
  <VStack gap={32}>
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
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ark.Basic {...args} />
    </div>
  </VStack>
);

/** `collapsible` on an item turns its header into a toggle, open by default. */
export const Collapsible: StoryFn<TreeProps> = args => (
  <VStack gap={32}>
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
    <div data-testid='ark' className='w-320'>
      <p className={label}>DS</p>
      <Ark.Collapsible {...args} />
    </div>
  </VStack>
);
