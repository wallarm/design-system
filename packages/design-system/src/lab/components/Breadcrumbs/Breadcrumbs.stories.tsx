import { type ReactNode, useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsBreadcrumbs from '../../../components/Breadcrumbs';
import { VStack } from '../../../components/Stack';
import { ChevronDown, CircleDashed, Home } from '../../../icons';
import * as DS from '../../../index';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  Breadcrumbs,
  BreadcrumbsEllipsis,
  BreadcrumbsItem,
  BreadcrumbsScopeSwitcher,
  type ScopeSwitcherItem,
} from './index';

const DESCRIPTION = [
  'The lab Breadcrumbs above, the DS `Breadcrumbs` story below, in the same state.',
  'Both trails share the layout, items, separators and manual ellipsis.',
  'The folded levels and scope switcher sit on the lab DropdownMenu, and the truncation story’s ellipsis tooltip on the lab Tooltip.',
].join(' ');

const onCurrentPageClick = fn().mockName('onCurrentPageClick');
const onCategoryClick = fn().mockName('onCategoryClick');
const onScopeSelect = fn().mockName('onScopeSelect');

const meta = {
  title: 'Behaviors/Components/Breadcrumbs',
  component: Breadcrumbs,
  subcomponents: { BreadcrumbsItem, BreadcrumbsEllipsis, BreadcrumbsScopeSwitcher },
  parameters: { layout: 'fullscreen', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;

type Story = StoryFn<typeof meta>;
const label = 'px-8 pt-8 text-xs text-text-secondary';
const frame = 'flex items-center justify-center w-full p-8 min-h-[400px]';

/** The plain trail: the root inserts the chevrons and marks the last item current. */
export const Basic: Story = () => {
  // DS: Basic (from components/Breadcrumbs/Breadcrumbs.stories.tsx)

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <Breadcrumbs data-testid='breadcrumbs'>
            <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
            <BreadcrumbsItem href='#products'>Products</BreadcrumbsItem>
            <BreadcrumbsItem href='#current'>Current Page</BreadcrumbsItem>
          </Breadcrumbs>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <DS.Breadcrumbs data-testid='breadcrumbs'>
            <DS.BreadcrumbsItem href='#home'>Home</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#products'>Products</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#current'>Current Page</DS.BreadcrumbsItem>
          </DS.Breadcrumbs>
        </div>
      </div>
    </VStack>
  );
};

/** One item, the current page. */
export const SingleItem: Story = () => {
  // DS: SingleItem (from components/Breadcrumbs/Breadcrumbs.stories.tsx)

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <Breadcrumbs>
            <BreadcrumbsItem href='#current'>Current Page</BreadcrumbsItem>
          </Breadcrumbs>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <DS.Breadcrumbs>
            <DS.BreadcrumbsItem href='#current'>Current Page</DS.BreadcrumbsItem>
          </DS.Breadcrumbs>
        </div>
      </div>
    </VStack>
  );
};

/** Icons before, after and on both sides of a label. */
export const WithIcons: Story = () => {
  // DS: WithIcons (from components/Breadcrumbs/Breadcrumbs.stories.tsx)

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <Breadcrumbs>
            <BreadcrumbsItem href='#home'>
              <Home size='md' />
              Home
            </BreadcrumbsItem>
            <BreadcrumbsItem href='#category'>
              <CircleDashed size='md' />
              Category
            </BreadcrumbsItem>
            <BreadcrumbsItem href='#subcategory'>
              Subcategory
              <CircleDashed size='md' />
            </BreadcrumbsItem>
            <BreadcrumbsItem onClick={onCurrentPageClick}>
              <CircleDashed size='md' />
              Current Page
              <CircleDashed size='md' />
            </BreadcrumbsItem>
          </Breadcrumbs>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <DS.Breadcrumbs>
            <DS.BreadcrumbsItem href='#home'>
              <Home size='md' />
              Home
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#category'>
              <CircleDashed size='md' />
              Category
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#subcategory'>
              Subcategory
              <CircleDashed size='md' />
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem onClick={onCurrentPageClick}>
              <CircleDashed size='md' />
              Current Page
              <CircleDashed size='md' />
            </DS.BreadcrumbsItem>
          </DS.Breadcrumbs>
        </div>
      </div>
    </VStack>
  );
};

/** An item that calls a handler instead of following an `href`. */
export const WithInteractiveItems: Story = () => {
  // DS: WithInteractiveItems (from components/Breadcrumbs/Breadcrumbs.stories.tsx)

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <Breadcrumbs>
            <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
            <BreadcrumbsItem onClick={onCategoryClick}>
              <CircleDashed size='md' />
              Category
              <ChevronDown size='md' />
            </BreadcrumbsItem>
            <BreadcrumbsItem href='#current'>Current Page</BreadcrumbsItem>
          </Breadcrumbs>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <DS.Breadcrumbs>
            <DS.BreadcrumbsItem href='#home'>Home</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem onClick={onCategoryClick}>
              <CircleDashed size='md' />
              Category
              <ChevronDown size='md' />
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#current'>Current Page</DS.BreadcrumbsItem>
          </DS.Breadcrumbs>
        </div>
      </div>
    </VStack>
  );
};

/** Icons with no text, each named by its own `aria-label`. */
export const IconsOnly: Story = () => {
  // DS: IconsOnly (from components/Breadcrumbs/Breadcrumbs.stories.tsx)

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <Breadcrumbs>
            <BreadcrumbsItem href='#home' aria-label='Home'>
              <Home size='md' />
            </BreadcrumbsItem>
            <BreadcrumbsItem href='#dashboard' aria-label='Dashboard'>
              <CircleDashed size='md' />
            </BreadcrumbsItem>
            <BreadcrumbsItem href='#projects' aria-label='Projects'>
              <CircleDashed size='md' />
            </BreadcrumbsItem>
            <BreadcrumbsItem href='#settings' aria-label='Settings'>
              <CircleDashed size='md' />
            </BreadcrumbsItem>
            <BreadcrumbsItem href='#security' aria-label='Security'>
              <CircleDashed size='md' />
            </BreadcrumbsItem>
            <BreadcrumbsItem aria-label='Current page' onClick={onCurrentPageClick}>
              <CircleDashed size='md' />
            </BreadcrumbsItem>
          </Breadcrumbs>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <DS.Breadcrumbs>
            <DS.BreadcrumbsItem href='#home' aria-label='Home'>
              <Home size='md' />
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#dashboard' aria-label='Dashboard'>
              <CircleDashed size='md' />
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#projects' aria-label='Projects'>
              <CircleDashed size='md' />
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#settings' aria-label='Settings'>
              <CircleDashed size='md' />
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#security' aria-label='Security'>
              <CircleDashed size='md' />
            </DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem aria-label='Current page' onClick={onCurrentPageClick}>
              <CircleDashed size='md' />
            </DS.BreadcrumbsItem>
          </DS.Breadcrumbs>
        </div>
      </div>
    </VStack>
  );
};

/** A long trail folded behind the ellipsis (its tooltip the lab Tooltip); a click expands it. */
export const WithTruncation: Story = () => {
  const [showAll, setShowAll] = useState(false);
  const handleExpand = () => setShowAll(true);
  // DS: WithTruncation (from components/Breadcrumbs/Breadcrumbs.stories.tsx)
  const [dsShowAll, setDsShowAll] = useState(false);
  const handleDsShowAll = () => setDsShowAll(true);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <Breadcrumbs>
            <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
            <BreadcrumbsItem href='#level1'>Level 1</BreadcrumbsItem>
            {!showAll ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <BreadcrumbsEllipsis onClick={handleExpand} />
                </TooltipTrigger>
                <TooltipContent>WIP</TooltipContent>
              </Tooltip>
            ) : (
              [
                <BreadcrumbsItem key='level2' href='#level2'>
                  Level 2
                </BreadcrumbsItem>,
                <BreadcrumbsItem key='level3' href='#level3'>
                  Level 3
                </BreadcrumbsItem>,
              ]
            )}
            <BreadcrumbsItem href='#penultimate'>Penultimate</BreadcrumbsItem>
            <BreadcrumbsItem href='#current'>Current Page</BreadcrumbsItem>
          </Breadcrumbs>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <DS.Breadcrumbs>
            <DS.BreadcrumbsItem href='#home'>Home</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#level1'>Level 1</DS.BreadcrumbsItem>
            {!dsShowAll ? (
              <DS.Tooltip>
                <DS.TooltipTrigger asChild>
                  <DS.BreadcrumbsEllipsis onClick={handleDsShowAll} />
                </DS.TooltipTrigger>
                <DS.TooltipContent>WIP</DS.TooltipContent>
              </DS.Tooltip>
            ) : (
              [
                <DS.BreadcrumbsItem key='level2' href='#level2'>
                  Level 2
                </DS.BreadcrumbsItem>,
                <DS.BreadcrumbsItem key='level3' href='#level3'>
                  Level 3
                </DS.BreadcrumbsItem>,
              ]
            )}
            <DS.BreadcrumbsItem href='#penultimate'>Penultimate</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#current'>Current Page</DS.BreadcrumbsItem>
          </DS.Breadcrumbs>
        </div>
      </div>
    </VStack>
  );
};

/** Open the ellipsis to reach the folded levels. */
export const Folded: Story = () => {
  // DS: Folded (from components/Breadcrumbs/Breadcrumbs.stories.tsx)

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <div className='w-[560px]'>
            <Breadcrumbs data-testid='breadcrumbs'>
              <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
              <BreadcrumbsItem href='#products'>Products & Services</BreadcrumbsItem>
              <BreadcrumbsItem href='#category'>Technology Category</BreadcrumbsItem>
              <BreadcrumbsItem href='#subcategory'>Software Development</BreadcrumbsItem>
              <BreadcrumbsItem href='#area'>Web Development Tools</BreadcrumbsItem>
              <BreadcrumbsItem onClick={onCurrentPageClick}>
                Frontend Frameworks and Libraries
              </BreadcrumbsItem>
            </Breadcrumbs>
          </div>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <div className='w-[560px]'>
            <DS.Breadcrumbs data-testid='breadcrumbs'>
              <DS.BreadcrumbsItem href='#home'>Home</DS.BreadcrumbsItem>
              <DS.BreadcrumbsItem href='#products'>Products & Services</DS.BreadcrumbsItem>
              <DS.BreadcrumbsItem href='#category'>Technology Category</DS.BreadcrumbsItem>
              <DS.BreadcrumbsItem href='#subcategory'>Software Development</DS.BreadcrumbsItem>
              <DS.BreadcrumbsItem href='#area'>Web Development Tools</DS.BreadcrumbsItem>
              <DS.BreadcrumbsItem onClick={onCurrentPageClick}>
                Frontend Frameworks and Libraries
              </DS.BreadcrumbsItem>
            </DS.Breadcrumbs>
          </div>
        </div>
      </div>
    </VStack>
  );
};

/** Resize the window to fold or restore the middle levels. */
export const LongBreadcrumbs: Story = () => {
  // DS: LongBreadcrumbs (from components/Breadcrumbs/Breadcrumbs.stories.tsx)

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className={frame}>
          <Breadcrumbs data-testid='breadcrumbs'>
            <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
            <BreadcrumbsItem href='#products'>Products & Services</BreadcrumbsItem>
            <BreadcrumbsItem href='#category'>Technology Category</BreadcrumbsItem>
            <BreadcrumbsItem href='#subcategory'>Software Development</BreadcrumbsItem>
            <BreadcrumbsItem href='#area'>Web Development Tools</BreadcrumbsItem>
            <BreadcrumbsItem onClick={onCurrentPageClick}>
              Frontend Frameworks and Libraries
            </BreadcrumbsItem>
          </Breadcrumbs>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='flex items-center justify-center w-full p-8 min-h-[400px]'>
          <DS.Breadcrumbs data-testid='breadcrumbs'>
            <DS.BreadcrumbsItem href='#home'>Home</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#products'>Products & Services</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#category'>Technology Category</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#subcategory'>Software Development</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem href='#area'>Web Development Tools</DS.BreadcrumbsItem>
            <DS.BreadcrumbsItem onClick={onCurrentPageClick}>
              Frontend Frameworks and Libraries
            </DS.BreadcrumbsItem>
          </DS.Breadcrumbs>
        </div>
      </div>
    </VStack>
  );
};

const SCOPES: ScopeSwitcherItem[] = [
  { id: 'eu', label: 'EU Cloud', description: 'eu1.api.wallarm.com', href: '#eu' },
  { id: 'us', label: 'US Cloud', description: 'us1.api.wallarm.com', href: '#us' },
  { id: 'local', label: 'On-premise', href: '#local' },
];

/**
 * A trail item that opens a menu of sibling scopes (RemoteShell's breadcrumb). No DS story shows it,
 * so the DS half is the DS component on its Ark DropdownMenu, in the same markup.
 */
export const ScopeSwitcher: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className={frame}>
        <Breadcrumbs data-testid='trail'>
          <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
          <BreadcrumbsScopeSwitcher value='eu' items={SCOPES} onSelect={onScopeSelect}>
            EU Cloud
          </BreadcrumbsScopeSwitcher>
          <BreadcrumbsItem href='#current'>Nodes</BreadcrumbsItem>
        </Breadcrumbs>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className={frame}>
        <DsBreadcrumbs.Breadcrumbs data-testid='trail'>
          <DsBreadcrumbs.BreadcrumbsItem href='#home'>Home</DsBreadcrumbs.BreadcrumbsItem>
          <DsBreadcrumbs.BreadcrumbsScopeSwitcher
            value='eu'
            items={SCOPES}
            onSelect={onScopeSelect}
          >
            EU Cloud
          </DsBreadcrumbs.BreadcrumbsScopeSwitcher>
          <DsBreadcrumbs.BreadcrumbsItem href='#current'>Nodes</DsBreadcrumbs.BreadcrumbsItem>
        </DsBreadcrumbs.Breadcrumbs>
      </div>
    </div>
  </VStack>
);
