import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Attribute, AttributeLabel, AttributeValue } from '../../../components/Attribute';
import { AgentItem, AvatarContent, AvatarName } from '../../../components/Avatar';
import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import * as DSDialog from '../../../components/Dialog';
import * as DSDrawer from '../../../components/Drawer';
import { DRAWER_SIZES } from '../../../components/Drawer/constants';
import { Input } from '../../../components/Input';
import * as DSOverflowList from '../../../components/OverflowList';
import { OverflowList } from '../../../components/OverflowList';
import { HStack, VStack } from '../../../components/Stack';
import { Switch, SwitchControl, SwitchLabel } from '../../../components/Switch';
import { Tag } from '../../../components/Tag';
import { Text } from '../../../components/Text';
import { PanelRight } from '../../../icons';
import * as DS from '../../../index';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../Dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../Tabs';
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerFooterControls,
  DrawerHeader,
  DrawerResizeHandle,
  DrawerTitle,
  DrawerTrigger,
} from './index';

const DESCRIPTION = [
  'The lab Drawer (behaviors `drawer` primitive and the shared lab panel core) above, the DS `Drawer` story below, each closed until its trigger is pressed.',
  'Look and behavior are meant to be the same: focus moves to the header close (the resize handle when there is one), Tab stays inside a modal drawer, Escape, the backdrop and the close buttons close it, a nested drawer pushes its parent back, and the handle resizes it with the mouse.',
  'What differs: `onOpenChange(open, details)` with `details.cancel()`, `defaultOpen`, `closeOnInteractOutside` (was `closeOnOutsideClick`), `defaultWidth` (today’s read-once `width`) with a controlled `width`, `onWidthChange` and `onWidthCommit`, the handle named “Resize”, the page made `inert`, and only overlays opened inside it close with it.',
  'Its stories hold lab overlays only: an Ark popup inside a lab modal is inert and cannot be clicked.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Drawer',
  component: Drawer,
  subcomponents: {
    DrawerTrigger,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerDescription,
    DrawerBody,
    DrawerFooter,
    DrawerFooterControls,
    DrawerClose,
    DrawerResizeHandle,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Drawer>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
// The DS stories' ContentPlaceholder, as classes (no wrapper component).
const fill = 'w-full rounded-12 bg-bg-surface-5 flex-1 min-h-0';
const placeholder = 'w-full rounded-12 bg-bg-surface-5 h-[200px]';
const placeholder150 = 'w-full rounded-12 bg-bg-surface-5 h-[150px]';
const placeholder300 = 'w-full rounded-12 bg-bg-surface-5 h-[300px]';
const placeholder1600 = 'w-full rounded-12 bg-bg-surface-5 h-[1600px]';

const TWENTY = Array.from({ length: 20 }, (_, i) => i);

const frameworks = createListCollection({
  items: [
    { label: 'React', value: 'react' },
    { label: 'Vue', value: 'vue' },
    { label: 'Angular', value: 'angular' },
  ],
});

const DRAWER_TAGS = [
  'api-abuse',
  'account-takeover',
  'credential-stuffing',
  'XSS',
  'SQL Injection',
  'CSRF',
  'scanner',
  'brute-force',
  'data-exfiltration',
];

const ContentPlaceholder = ({
  fillHeight = false,
  height,
}: {
  fillHeight?: boolean;
  height?: number;
}) => (
  <div
    className={DS.cn('w-full rounded-12 bg-bg-surface-5', fillHeight && 'min-h-0 flex-1')}
    style={height ? { height: `${height}px` } : fillHeight ? undefined : { height: '200px' }}
  />
);

export const Basic: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Drawer
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Drawer Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <div className={fill} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: Basic (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer data-testid='drawer'>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Drawer
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Drawer Title</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <ContentPlaceholder fillHeight />
          </DS.DrawerBody>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

export const WithFooter: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Drawer
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Drawer's title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <div className={fill} />
          </DrawerBody>
          <DrawerFooter>
            <DrawerFooterControls>
              <Button variant='ghost' color='neutral' size='large'>
                Button
              </Button>
              <Button variant='primary' color='brand' size='large'>
                Button
              </Button>
            </DrawerFooterControls>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: WithFooter (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Drawer
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Drawer's title</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <ContentPlaceholder fillHeight />
          </DS.DrawerBody>
          <DS.DrawerFooter>
            <DS.DrawerFooterControls>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Button
              </DS.Button>
              <DS.Button variant='primary' color='brand' size='large'>
                Button
              </DS.Button>
            </DS.DrawerFooterControls>
          </DS.DrawerFooter>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

export const WithDescription: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Drawer
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Drawer's title</DrawerTitle>
            <DrawerDescription>Description TBD</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            <div className={fill} />
          </DrawerBody>
          <DrawerFooter>
            <DrawerFooterControls>
              <Button variant='ghost' color='neutral' size='large'>
                Button
              </Button>
              <Button variant='primary' color='brand' size='large'>
                Button
              </Button>
            </DrawerFooterControls>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: WithDescription (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Drawer
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Drawer's title</DS.DrawerTitle>
            <DSDrawer.DrawerDescription>Description TBD</DSDrawer.DrawerDescription>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <ContentPlaceholder fillHeight />
          </DS.DrawerBody>
          <DS.DrawerFooter>
            <DS.DrawerFooterControls>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Button
              </DS.Button>
              <DS.Button variant='primary' color='brand' size='large'>
                Button
              </DS.Button>
            </DS.DrawerFooterControls>
          </DS.DrawerFooter>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

export const WithAgent: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer defaultWidth={DRAWER_SIZES.medium} data-testid='agent-drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Agent Drawer
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>
              Attack spike{' '}
              <span className='font-mono font-normal text-text-secondary'>
                GET shop.acme.internal/search
              </span>
            </DrawerTitle>
            <DrawerDescription>
              <HStack
                gap={8}
                align='center'
                wrap='wrap'
                className='mt-4'
                data-testid='agent-drawer-meta'
              >
                <Badge color='amber' type='outline'>
                  Needs approval
                </Badge>
                <span aria-hidden='true'>·</span>
                <Text size='sm' weight='medium' color='primary'>
                  Malicious anomaly
                </Text>
                <span aria-hidden='true'>·</span>
                <Text size='sm' color='secondary'>
                  Found by{' '}
                  <AgentItem agent='radar' data-testid='agent-drawer-found-by'>
                    <AvatarContent>
                      <AvatarName className='font-medium'>Radar</AvatarName>
                    </AvatarContent>
                  </AgentItem>
                  , updated by{' '}
                  <AgentItem agent='sift' data-testid='agent-drawer-updated-by'>
                    <AvatarContent>
                      <AvatarName className='font-medium'>Sift</AvatarName>
                    </AvatarContent>
                  </AgentItem>{' '}
                  <Text asChild size='sm' decoration='dashed'>
                    <span>5 min ago</span>
                  </Text>
                </Text>
              </HStack>
            </DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            <div className={fill} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: WithAgent (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer width={DRAWER_SIZES.medium} data-testid='agent-drawer'>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Agent Drawer
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>
              Attack spike{' '}
              <span className='font-mono font-normal text-text-secondary'>
                GET shop.acme.internal/search
              </span>
            </DS.DrawerTitle>
            <DSDrawer.DrawerDescription>
              <DS.HStack
                gap={8}
                align='center'
                wrap='wrap'
                className='mt-4'
                data-testid='agent-drawer-meta'
              >
                <DS.Badge color='amber' type='outline'>
                  Needs approval
                </DS.Badge>
                <span aria-hidden='true'>·</span>
                <DS.Text size='sm' weight='medium' color='primary'>
                  Malicious anomaly
                </DS.Text>
                <span aria-hidden='true'>·</span>
                {/* AgentItem is inline: it sits on the text line, so the comma follows the name as in a sentence */}
                <DS.Text size='sm' color='secondary'>
                  Found by{' '}
                  <DS.AgentItem agent='radar' data-testid='agent-drawer-found-by'>
                    <DS.AvatarContent>
                      <DS.AvatarName className='font-medium'>Radar</DS.AvatarName>
                    </DS.AvatarContent>
                  </DS.AgentItem>
                  , updated by{' '}
                  <DS.AgentItem agent='sift' data-testid='agent-drawer-updated-by'>
                    <DS.AvatarContent>
                      <DS.AvatarName className='font-medium'>Sift</DS.AvatarName>
                    </DS.AvatarContent>
                  </DS.AgentItem>{' '}
                  <DS.Text asChild size='sm' decoration='dashed'>
                    <span>5 min ago</span>
                  </DS.Text>
                </DS.Text>
              </DS.HStack>
            </DSDrawer.DrawerDescription>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <ContentPlaceholder fillHeight />
          </DS.DrawerBody>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

export const WithFooterLeftActions: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open with Footer Actions
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Footer with Left Actions</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <div className={fill} />
          </DrawerBody>
          <DrawerFooter>
            <DrawerFooterControls placement='left'>
              <Switch>
                <SwitchControl />
                <SwitchLabel>Remember choice</SwitchLabel>
              </Switch>
            </DrawerFooterControls>
            <DrawerClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Cancel
              </Button>
            </DrawerClose>
            <Button variant='primary' color='brand' size='large'>
              Apply
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: WithFooterLeftActions (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open with Footer Actions
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Footer with Left Actions</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <ContentPlaceholder fillHeight />
          </DS.DrawerBody>
          <DS.DrawerFooter>
            <DS.DrawerFooterControls placement='left'>
              <DS.Switch>
                <DS.SwitchControl />
                <DS.SwitchLabel>Remember choice</DS.SwitchLabel>
              </DS.Switch>
            </DS.DrawerFooterControls>
            <DS.DrawerClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Cancel
              </DS.Button>
            </DS.DrawerClose>
            <DS.Button variant='primary' color='brand' size='large'>
              Apply
            </DS.Button>
          </DS.DrawerFooter>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

export const Sizes: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8} justify='center'>
        <Drawer data-testid='small' defaultWidth={DRAWER_SIZES.small}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Small ({DRAWER_SIZES.small}px)
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Small Drawer ({DRAWER_SIZES.small}px)</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className={fill} />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Drawer data-testid='medium' defaultWidth={DRAWER_SIZES.medium}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Medium ({DRAWER_SIZES.medium}px)
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Medium Drawer ({DRAWER_SIZES.medium}px)</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className={fill} />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Drawer data-testid='large' defaultWidth={DRAWER_SIZES.large}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Large ({DRAWER_SIZES.large}px)
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Large Drawer ({DRAWER_SIZES.large}px)</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className={fill} />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </HStack>
    </div>
    {/* DS: Sizes (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8} justify='center'>
        <DS.Drawer width={DRAWER_SIZES.small}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Small ({DRAWER_SIZES.small}px)
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>Small Drawer ({DRAWER_SIZES.small}px)</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <ContentPlaceholder fillHeight />
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
        <DS.Drawer width={DRAWER_SIZES.medium}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Medium ({DRAWER_SIZES.medium}px)
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>Medium Drawer ({DRAWER_SIZES.medium}px)</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <ContentPlaceholder fillHeight />
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
        <DS.Drawer width={DRAWER_SIZES.large}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Large ({DRAWER_SIZES.large}px)
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>Large Drawer ({DRAWER_SIZES.large}px)</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <ContentPlaceholder fillHeight />
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
      </DS.HStack>
    </div>
  </DS.VStack>
);

export const CustomSizes: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={8} justify='center'>
        <Drawer data-testid='half' defaultWidth='50%'>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              50% Width
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>50% Width Drawer</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className='py-12'>
                <p>This drawer takes 50% of the viewport width.</p>
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Drawer data-testid='fixed' defaultWidth={1000}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              1000px Width
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>1000px Width Drawer</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className='py-12'>
                <p>This drawer has a fixed width of 1000px.</p>
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </HStack>
    </div>
    {/* DS: CustomSizes (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={8} justify='center'>
        <DS.Drawer width='50%'>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              50% Width
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>50% Width Drawer</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <div className='py-12'>
                <p>This drawer takes 50% of the viewport width.</p>
              </div>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
        <DS.Drawer width={1000}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              1000px Width
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>1000px Width Drawer</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <div className='py-12'>
                <p>This drawer has a fixed width of 1000px.</p>
              </div>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** `defaultWidth` as a number, `'900px'` and `'50%'`: a string becomes px on the first move. */
export const Resizable: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12}>
        <Drawer data-testid='drawer' defaultWidth={800}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Resizable Drawer (as number)
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerResizeHandle />
            <DrawerHeader>
              <DrawerTitle>Resizable Drawer</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>Drag the left edge to resize this drawer.</p>
                <div className={placeholder300} />
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Drawer data-testid='drawer-px' defaultWidth='900px'>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Resizable Drawer (900px)
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerResizeHandle />
            <DrawerHeader>
              <DrawerTitle>Resizable Drawer with "900px" width</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>
                  Width is set as "900px" string. Drag the left edge to resize.
                </p>
                <div className={placeholder300} />
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Drawer data-testid='drawer-percent' defaultWidth='50%'>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Resizable Drawer (50%)
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerResizeHandle />
            <DrawerHeader>
              <DrawerTitle>Resizable Drawer with 50% width</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>
                  Width is set as "50%". Drag the left edge to resize - it will convert to pixels.
                </p>
                <div className={placeholder300} />
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </VStack>
    </div>
    {/* DS: Resizable (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12}>
        <DS.Drawer width={800}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Resizable Drawer (as number)
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerResizeHandle />
            <DS.DrawerHeader>
              <DS.DrawerTitle>Resizable Drawer</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>Drag the left edge to resize this drawer.</p>
                <ContentPlaceholder height={300} />
              </div>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
        <DS.Drawer width='900px'>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Resizable Drawer (900px)
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerResizeHandle />
            <DS.DrawerHeader>
              <DS.DrawerTitle>Resizable Drawer with "900px" width</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>
                  Width is set as "900px" string. Drag the left edge to resize.
                </p>
                <ContentPlaceholder height={300} />
              </div>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
        <DS.Drawer width='50%'>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Resizable Drawer (50%)
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerResizeHandle />
            <DS.DrawerHeader>
              <DS.DrawerTitle>Resizable Drawer with 50% width</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>
                  Width is set as "50%". Drag the left edge to resize - it will convert to pixels.
                </p>
                <ContentPlaceholder height={300} />
              </div>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
      </DS.VStack>
    </div>
  </DS.VStack>
);

export const ResizableWithOverflowList: Story = () => {
  const [open, setOpen] = useState(false);
  const renderTag = (item: string) => (
    <Tag key={item} data-testid='tag'>
      {item}
    </Tag>
  );
  // DS: ResizableWithOverflowList (from components/Drawer/Drawer.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Drawer data-testid='drawer' defaultWidth={480} open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Resizable Drawer with OverflowList
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerResizeHandle />
            <DrawerHeader>
              <DrawerTitle>Resizable Drawer with OverflowList</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <p className='mb-16'>Drag the left edge — the tag list reflows live.</p>
              <Attribute>
                <AttributeLabel>Attack types</AttributeLabel>
                <AttributeValue>
                  <OverflowList
                    data-testid='tags-overflow-list'
                    className='gap-4'
                    items={DRAWER_TAGS}
                    itemRenderer={renderTag}
                  />
                </AttributeValue>
              </Attribute>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Drawer data-testid='drawer' width={480} open={dsOpen} onOpenChange={setDsOpen}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Resizable Drawer with OverflowList
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerResizeHandle />
            <DS.DrawerHeader>
              <DS.DrawerTitle>Resizable Drawer with OverflowList</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <p className='mb-16'>Drag the left edge — the tag list reflows live.</p>
              <DS.Attribute>
                <DS.AttributeLabel>Attack types</DS.AttributeLabel>
                <DS.AttributeValue>
                  <DSOverflowList.OverflowList
                    data-testid='tags-overflow-list'
                    className='gap-4'
                    items={DRAWER_TAGS}
                    itemRenderer={item => (
                      <DS.Tag key={item} data-testid='tag'>
                        {item}
                      </DS.Tag>
                    )}
                  />
                </DS.AttributeValue>
              </DS.Attribute>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};

export const LongValues: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Drawer with Long Values
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Long values</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <VStack gap={16}>
              <Attribute data-testid='url-attribute' orientation='horizontal'>
                <AttributeLabel width={120}>URL</AttributeLabel>
                <AttributeValue>
                  <Text data-testid='url-text' size='sm' truncate>
                    https://cdn.example.com/microfrontends/a-very-long-application-name/0.1.0-build.2469/mf-manifest.json
                  </Text>
                </AttributeValue>
              </Attribute>
              <Input data-testid='notes-input' placeholder='Notes' />
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: LongValues (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer data-testid='drawer'>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Drawer with Long Values
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Long values</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <DS.VStack gap={16}>
              <DS.Attribute data-testid='url-attribute' orientation='horizontal'>
                <DS.AttributeLabel width={120}>URL</DS.AttributeLabel>
                <DS.AttributeValue>
                  <DS.Text data-testid='url-text' size='sm' truncate>
                    https://cdn.example.com/microfrontends/a-very-long-application-name/0.1.0-build.2469/mf-manifest.json
                  </DS.Text>
                </DS.AttributeValue>
              </DS.Attribute>
              <DS.Input data-testid='notes-input' placeholder='Notes' />
            </DS.VStack>
          </DS.DrawerBody>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

export const Scrollable: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Drawer with Scroll
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Scrollable Content</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <div className='flex flex-col gap-16 py-12 text-sm text-text-primary'>
              {TWENTY.map(i => (
                <p key={i}>
                  Rule {i + 1} blocks requests that match the signature on the listed endpoints. It
                  applies to every environment of the application and takes effect after the next
                  node synchronization.
                </p>
              ))}
            </div>
          </DrawerBody>
          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Close
              </Button>
            </DrawerClose>
            <Button variant='primary' color='brand' size='large'>
              Confirm
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: Scrollable (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer data-testid='scrollable-drawer'>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Drawer with Scroll
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Scrollable Content</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <div className='flex flex-col gap-16 py-12 text-sm text-text-primary'>
              {Array.from({ length: 20 }).map((_, i) => (
                <p key={i}>
                  Rule {i + 1} blocks requests that match the signature on the listed endpoints. It
                  applies to every environment of the application and takes effect after the next
                  node synchronization.
                </p>
              ))}
            </div>
          </DS.DrawerBody>
          <DS.DrawerFooter>
            <DS.DrawerClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Close
              </DS.Button>
            </DS.DrawerClose>
            <DS.Button variant='primary' color='brand' size='large'>
              Confirm
            </DS.Button>
          </DS.DrawerFooter>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

/** Owning `open`: the button outside opens it; every close path goes through `onOpenChange`. */
export const Controlled: Story = () => {
  const [open, setOpen] = useState(false);
  const handleOpen = () => setOpen(true);
  // DS: Controlled (from components/Drawer/Drawer.stories.tsx)
  const [dsOpen, setDsOpen] = useState(false);
  const handleDsOpen = () => setDsOpen(true);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Button
          variant='outline'
          color='neutral'
          data-testid='open-controlled'
          onClick={handleOpen}
        >
          Open Controlled Drawer
        </Button>
        <Drawer data-testid='drawer' open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Controlled Drawer</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>This drawer is controlled externally.</p>
                <div className={placeholder} />
              </div>
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose asChild>
                <Button variant='ghost' color='neutral' size='large'>
                  Cancel
                </Button>
              </DrawerClose>
              <Button variant='primary' color='brand' size='large'>
                Save Changes
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Button variant='outline' color='neutral' onClick={handleDsOpen}>
          Open Controlled Drawer
        </DS.Button>
        <DS.Drawer open={dsOpen} onOpenChange={setDsOpen}>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>Controlled Drawer</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <div className='py-12'>
                <p className='mb-16'>This drawer is controlled externally.</p>
                <ContentPlaceholder />
              </div>
            </DS.DrawerBody>
            <DS.DrawerFooter>
              <DS.DrawerClose asChild>
                <DS.Button variant='ghost' color='neutral' size='large'>
                  Cancel
                </DS.Button>
              </DS.DrawerClose>
              <DS.Button variant='primary' color='brand' size='large'>
                Save Changes
              </DS.Button>
            </DS.DrawerFooter>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};

/**
 * `onExitComplete`, for work that must wait until the panel is fully gone: it fires once the
 * panel and its backdrop have finished animating out.
 */
export const ExitComplete: Story = () => {
  const [exits, setExits] = useState(0);
  const handleExitComplete = () => setExits(count => count + 1);
  // DS: ExitComplete (from components/Drawer/Drawer.stories.tsx)
  const [dsExits, setDsExits] = useState(0);
  const handleDsExitComplete = () => setDsExits(count => count + 1);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={12} align='start'>
          <Drawer data-testid='drawer' onExitComplete={handleExitComplete}>
            <DrawerTrigger asChild>
              <Button variant='outline' color='neutral'>
                Open Drawer
              </Button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Drawer Title</DrawerTitle>
              </DrawerHeader>
              <DrawerBody>
                <div className={fill} />
              </DrawerBody>
            </DrawerContent>
          </Drawer>
          <Text data-testid='exit-count'>Exits finished: {exits}</Text>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={12} align='start'>
          <DS.Drawer data-testid='drawer' onExitComplete={handleDsExitComplete}>
            <DS.DrawerTrigger asChild>
              <DS.Button variant='outline' color='neutral'>
                Open Drawer
              </DS.Button>
            </DS.DrawerTrigger>
            <DS.DrawerContent>
              <DS.DrawerHeader>
                <DS.DrawerTitle>Drawer Title</DS.DrawerTitle>
              </DS.DrawerHeader>
              <DS.DrawerBody>
                <ContentPlaceholder fillHeight />
              </DS.DrawerBody>
            </DS.DrawerContent>
          </DS.Drawer>
          <DS.Text data-testid='exit-count'>Exits finished: {dsExits}</DS.Text>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const NoClosableOnEsc: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer' closeOnEscape={false}>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open Drawer
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Drawer Title</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <div className={fill} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: NoClosableOnEsc (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer closeOnEscape={false}>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open Drawer
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Drawer Title</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <ContentPlaceholder fillHeight />
          </DS.DrawerBody>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

export const NoOverlay: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer' overlay={false}>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open without Overlay
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>No Overlay</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <div className='py-12'>
              <p>This drawer has no overlay backdrop.</p>
            </div>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: NoOverlay (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer overlay={false}>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open without Overlay
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>No Overlay</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <div className='py-12'>
              <p>This drawer has no overlay backdrop.</p>
            </div>
          </DS.DrawerBody>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

/** `modal={false}` with no overlay: the page scrolls and clicks; closing returns focus without scrolling. */
export const NonModal: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={16} align='start'>
        <Drawer data-testid='drawer' modal={false} overlay={false}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Non-Modal Drawer
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Non-modal drawer</DrawerTitle>
              <DrawerClose />
            </DrawerHeader>
            <DrawerBody>
              <div className='py-12'>
                <p>The page behind stays usable while this drawer is open.</p>
              </div>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <div className={placeholder1600} />
      </VStack>
    </div>
    {/* DS: NonModal (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={16} align='start'>
        <DS.Drawer data-testid='drawer' modal={false} overlay={false}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Non-Modal Drawer
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>Non-modal drawer</DS.DrawerTitle>
              <DS.DrawerClose />
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <div className='py-12'>
                <p>The page behind stays usable while this drawer is open.</p>
              </div>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
        <ContentPlaceholder height={1600} />
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Three levels: each open level pushes the drawers under it back (scale, then translate). */
export const WithNested: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='level-1'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            1st level drawer
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>[Level 1] Main Drawer</DrawerTitle>
            <Drawer data-testid='level-2'>
              <DrawerTrigger asChild>
                <Button variant='ghost' color='neutral' size='small'>
                  <PanelRight />
                  2nd level drawer
                </Button>
              </DrawerTrigger>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>[Level 2] Detail View</DrawerTitle>
                  <Drawer data-testid='level-3'>
                    <DrawerTrigger asChild>
                      <Button variant='ghost' color='neutral' size='small'>
                        <PanelRight />
                        3nd level drawer
                      </Button>
                    </DrawerTrigger>
                    <DrawerContent>
                      <DrawerHeader>
                        <DrawerTitle>[Level 3] Deep Nested</DrawerTitle>
                      </DrawerHeader>
                      <DrawerBody>
                        <VStack gap={12} align='start'>
                          <Text>Level 3! Unlimited nesting works.</Text>
                          <div className={placeholder150} />
                        </VStack>
                      </DrawerBody>
                      <DrawerFooter>
                        <DrawerClose asChild>
                          <Button size='large' variant='ghost' color='neutral'>
                            Back
                          </Button>
                        </DrawerClose>
                      </DrawerFooter>
                    </DrawerContent>
                  </Drawer>
                </DrawerHeader>
                <DrawerBody>
                  <VStack gap={12} align='start'>
                    <Text>
                      This is Level 2 drawer. Main drawer is pushed back. You can go deeper:
                    </Text>
                    <div className={placeholder150} />
                  </VStack>
                </DrawerBody>
                <DrawerFooter>
                  <DrawerClose asChild>
                    <Button variant='ghost' color='neutral' size='large'>
                      Back
                    </Button>
                  </DrawerClose>
                  <Button variant='primary' color='brand' size='large'>
                    Apply
                  </Button>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>
          </DrawerHeader>
          <DrawerBody>
            <VStack gap={12} align='start'>
              <Text>This is Level 1 drawer. Click below to open nested drawers:</Text>
              <div className={placeholder300} />
            </VStack>
          </DrawerBody>
          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant='ghost' color='neutral' size='large'>
                Cancel
              </Button>
            </DrawerClose>
            <Button variant='primary' color='brand' size='large'>
              Save
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: WithNested (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            1st level drawer
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>[Level 1] Main Drawer</DS.DrawerTitle>
            {/* Level 2 drawer */}
            <DS.Drawer>
              <DS.DrawerTrigger asChild>
                <DS.Button variant='ghost' color='neutral' size='small'>
                  <PanelRight />
                  2nd level drawer
                </DS.Button>
              </DS.DrawerTrigger>
              <DS.DrawerContent>
                <DS.DrawerHeader>
                  <DS.DrawerTitle>[Level 2] Detail View</DS.DrawerTitle>
                  {/* Level 3 drawer */}
                  <DS.Drawer>
                    <DS.DrawerTrigger asChild>
                      <DS.Button variant='ghost' color='neutral' size='small'>
                        <PanelRight />
                        3nd level drawer
                      </DS.Button>
                    </DS.DrawerTrigger>
                    <DS.DrawerContent>
                      <DS.DrawerHeader>
                        <DS.DrawerTitle>[Level 3] Deep Nested</DS.DrawerTitle>
                      </DS.DrawerHeader>
                      <DS.DrawerBody>
                        <DS.VStack gap={12} align='start'>
                          <DS.Text>Level 3! Unlimited nesting works.</DS.Text>
                          <ContentPlaceholder height={150} />
                        </DS.VStack>
                      </DS.DrawerBody>
                      <DS.DrawerFooter>
                        <DS.DrawerClose asChild>
                          <DS.Button size='large' variant='ghost' color='neutral'>
                            Back
                          </DS.Button>
                        </DS.DrawerClose>
                      </DS.DrawerFooter>
                    </DS.DrawerContent>
                  </DS.Drawer>
                </DS.DrawerHeader>
                <DS.DrawerBody>
                  <DS.VStack gap={12} align='start'>
                    <DS.Text>
                      This is Level 2 drawer. Main drawer is pushed back. You can go deeper:
                    </DS.Text>
                    <ContentPlaceholder height={150} />
                  </DS.VStack>
                </DS.DrawerBody>
                <DS.DrawerFooter>
                  <DS.DrawerClose asChild>
                    <DS.Button variant='ghost' color='neutral' size='large'>
                      Back
                    </DS.Button>
                  </DS.DrawerClose>
                  <DS.Button variant='primary' color='brand' size='large'>
                    Apply
                  </DS.Button>
                </DS.DrawerFooter>
              </DS.DrawerContent>
            </DS.Drawer>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <DS.VStack gap={12} align='start'>
              <DS.Text>This is Level 1 drawer. Click below to open nested drawers:</DS.Text>
              <ContentPlaceholder height={300} />
            </DS.VStack>
          </DS.DrawerBody>
          <DS.DrawerFooter>
            <DS.DrawerClose asChild>
              <DS.Button variant='ghost' color='neutral' size='large'>
                Cancel
              </DS.Button>
            </DS.DrawerClose>
            <DS.Button variant='primary' color='brand' size='large'>
              Save
            </DS.Button>
          </DS.DrawerFooter>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

/** A lab Dialog from a lab Drawer: a different kind, so the drawer does not push back. */
export const WithNestedDialog: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Drawer data-testid='drawer'>
        <DrawerTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open drawer with dialog inside
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Drawer stays in place</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>
            <VStack gap={12} align='start'>
              <Text>Opening the dialog below must not scale or shift this drawer.</Text>
              <Dialog data-testid='dialog'>
                <DialogTrigger asChild>
                  <Button variant='outline' color='neutral'>
                    Open dialog
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Dialog over a drawer</DialogTitle>
                  </DialogHeader>
                  <DialogBody>
                    <div className={placeholder150} />
                  </DialogBody>
                </DialogContent>
              </Dialog>
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
    {/* DS: WithNestedDialog (from components/Drawer/Drawer.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Drawer>
        <DS.DrawerTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open drawer with dialog inside
          </DS.Button>
        </DS.DrawerTrigger>
        <DS.DrawerContent>
          <DS.DrawerHeader>
            <DS.DrawerTitle>Drawer stays in place</DS.DrawerTitle>
          </DS.DrawerHeader>
          <DS.DrawerBody>
            <DS.VStack gap={12} align='start'>
              <DS.Text>Opening the dialog below must not scale or shift this drawer.</DS.Text>
              <DSDialog.Dialog>
                <DSDialog.DialogTrigger asChild>
                  <DS.Button variant='outline' color='neutral'>
                    Open dialog
                  </DS.Button>
                </DSDialog.DialogTrigger>
                <DSDialog.DialogContent>
                  <DSDialog.DialogHeader>
                    <DSDialog.DialogTitle>Dialog over a drawer</DSDialog.DialogTitle>
                  </DSDialog.DialogHeader>
                  <DSDialog.DialogBody>
                    <ContentPlaceholder height={150} />
                  </DSDialog.DialogBody>
                </DSDialog.DialogContent>
              </DSDialog.Dialog>
            </DS.VStack>
          </DS.DrawerBody>
        </DS.DrawerContent>
      </DS.Drawer>
    </div>
  </DS.VStack>
);

/** A lab Select and DropdownMenu in a nested drawer: their popups open above it and work. */
export const WithNestedSelect: Story = () => {
  // DS: WithNestedSelect (from components/Drawer/Drawer.stories.tsx)
  const collection = DS.createListCollection({
    items: [
      { label: 'React', value: 'react' },
      { label: 'Vue', value: 'vue' },
      { label: 'Angular', value: 'angular' },
    ],
  });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Drawer data-testid='drawer'>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open drawer with nested select
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>[Level 1] Main Drawer</DrawerTitle>
              <Drawer data-testid='nested-drawer'>
                <DrawerTrigger asChild>
                  <Button variant='ghost' color='neutral' size='small'>
                    <PanelRight />
                    Open nested drawer
                  </Button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>[Level 2] With Select</DrawerTitle>
                  </DrawerHeader>
                  <DrawerBody>
                    <VStack gap={12} align='start'>
                      <Select collection={frameworks} data-testid='nested-select'>
                        <SelectButton />
                        <SelectPositioner>
                          <SelectContent>
                            {frameworks.items.map(item => (
                              <SelectOption key={item.value} item={item}>
                                <SelectOptionText>{item.label}</SelectOptionText>
                                <SelectOptionIndicator />
                              </SelectOption>
                            ))}
                          </SelectContent>
                        </SelectPositioner>
                      </Select>
                      <DropdownMenu data-testid='nested-dropdown'>
                        <DropdownMenuTrigger asChild>
                          <Button variant='outline' color='neutral'>
                            Open menu
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem>First action</DropdownMenuItem>
                          <DropdownMenuItem>Second action</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </VStack>
                  </DrawerBody>
                </DrawerContent>
              </Drawer>
            </DrawerHeader>
            <DrawerBody>
              <div className={placeholder} />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Drawer>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open drawer with nested select
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>[Level 1] Main Drawer</DS.DrawerTitle>
              <DS.Drawer>
                <DS.DrawerTrigger asChild>
                  <DS.Button variant='ghost' color='neutral' size='small'>
                    <PanelRight />
                    Open nested drawer
                  </DS.Button>
                </DS.DrawerTrigger>
                <DS.DrawerContent>
                  <DS.DrawerHeader>
                    <DS.DrawerTitle>[Level 2] With Select</DS.DrawerTitle>
                  </DS.DrawerHeader>
                  <DS.DrawerBody>
                    <DS.VStack gap={12} align='start'>
                      <DS.Select collection={collection} data-testid='nested-select'>
                        <DS.SelectButton />
                        <DS.SelectPositioner>
                          <DS.SelectContent>
                            {collection.items.map(item => (
                              <DS.SelectOption key={item.value} item={item}>
                                <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                                <DS.SelectOptionIndicator />
                              </DS.SelectOption>
                            ))}
                          </DS.SelectContent>
                        </DS.SelectPositioner>
                      </DS.Select>
                      <DS.DropdownMenu data-testid='nested-dropdown'>
                        <DS.DropdownMenuTrigger asChild>
                          <DS.Button variant='outline' color='neutral'>
                            Open menu
                          </DS.Button>
                        </DS.DropdownMenuTrigger>
                        <DS.DropdownMenuContent>
                          <DS.DropdownMenuItem>First action</DS.DropdownMenuItem>
                          <DS.DropdownMenuItem>Second action</DS.DropdownMenuItem>
                        </DS.DropdownMenuContent>
                      </DS.DropdownMenu>
                    </DS.VStack>
                  </DS.DrawerBody>
                </DS.DrawerContent>
              </DS.Drawer>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <ContentPlaceholder height={200} />
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};

/**
 * The lab Tabs around the header, list, body and footer. DS `Tabs asChild` renders no element
 * there; the lab Tabs root is `display: contents`, so they stay the content's own flex items.
 */
export const WithTabs: Story = () => {
  const [activeTab, setActiveTab] = useState<string | null>('tab1');
  // DS: WithTabs (from components/Drawer/Drawer.stories.tsx)
  const [dsActiveTab, setDsActiveTab] = useState('tab1');

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Drawer data-testid='drawer' defaultWidth={960}>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open Drawer with Tabs
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className='contents'>
              <DrawerHeader>
                <DrawerTitle>Tabbed Content</DrawerTitle>
              </DrawerHeader>
              <TabsList>
                <TabsTrigger value='tab1'>General</TabsTrigger>
                <TabsTrigger value='tab2'>Settings</TabsTrigger>
                <TabsTrigger value='tab3'>Advanced</TabsTrigger>
              </TabsList>
              <DrawerBody>
                <div className='pt-12'>
                  <TabsContent value='tab1'>
                    <h3 className='mb-8 text-lg font-medium'>General Settings</h3>
                    <div className={placeholder300} />
                  </TabsContent>
                  <TabsContent value='tab2'>
                    <h3 className='mb-8 text-lg font-medium'>Configuration</h3>
                    <div className={placeholder300} />
                  </TabsContent>
                  <TabsContent value='tab3'>
                    <h3 className='mb-8 text-lg font-medium'>Advanced Options</h3>
                    <div className={placeholder300} />
                  </TabsContent>
                </div>
              </DrawerBody>
              <DrawerFooter>
                <DrawerClose asChild>
                  <Button variant='ghost' color='neutral' size='large'>
                    Cancel
                  </Button>
                </DrawerClose>
                <Button variant='primary' color='brand' size='large'>
                  Apply Settings
                </Button>
              </DrawerFooter>
            </Tabs>
          </DrawerContent>
        </Drawer>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Drawer width={960}>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Drawer with Tabs
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.Tabs value={dsActiveTab} onChange={setDsActiveTab} asChild>
              <DS.DrawerHeader>
                <DS.DrawerTitle>Tabbed Content</DS.DrawerTitle>
              </DS.DrawerHeader>
              <DS.TabsList>
                <DS.TabsTrigger value='tab1'>General</DS.TabsTrigger>
                <DS.TabsTrigger value='tab2'>Settings</DS.TabsTrigger>
                <DS.TabsTrigger value='tab3'>Advanced</DS.TabsTrigger>
              </DS.TabsList>
              <DS.DrawerBody>
                <div className='pt-12'>
                  <DS.TabsContent value='tab1'>
                    <h3 className='mb-8 text-lg font-medium'>General Settings</h3>
                    <ContentPlaceholder height={300} />
                  </DS.TabsContent>
                  <DS.TabsContent value='tab2'>
                    <h3 className='mb-8 text-lg font-medium'>Configuration</h3>
                    <ContentPlaceholder height={300} />
                  </DS.TabsContent>
                  <DS.TabsContent value='tab3'>
                    <h3 className='mb-8 text-lg font-medium'>Advanced Options</h3>
                    <ContentPlaceholder height={300} />
                  </DS.TabsContent>
                </div>
              </DS.DrawerBody>
              <DS.DrawerFooter>
                <DS.DrawerClose asChild>
                  <DS.Button variant='ghost' color='neutral' size='large'>
                    Cancel
                  </DS.Button>
                </DS.DrawerClose>
                <DS.Button variant='primary' color='brand' size='large'>
                  Apply Settings
                </DS.Button>
              </DS.DrawerFooter>
            </DS.Tabs>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};
