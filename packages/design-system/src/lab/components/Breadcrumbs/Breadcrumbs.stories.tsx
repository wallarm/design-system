import { type FC, type ReactNode, useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsBreadcrumbs from '../../../components/Breadcrumbs';
import * as DsStories from '../../../components/Breadcrumbs/Breadcrumbs.stories';
import { VStack } from '../../../components/Stack';
import { ChevronDown, CircleDashed, Home } from '../../../icons';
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
  'The trail, items, separators and ellipsis are the DS files re-exported (native nav, links and buttons), so they match by construction.',
  'The scope switcher sits on the lab DropdownMenu, and the truncation story’s ellipsis tooltip on the lab Tooltip.',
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

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;
const label = 'px-8 pt-8 text-xs text-text-secondary';

const side = (lab: ReactNode, ds: ReactNode) => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </VStack>
);

const frame = 'flex items-center justify-center w-full p-8 min-h-[400px]';

/** The plain trail: the root inserts the chevrons and marks the last item current. */
export const Basic: Story = () =>
  side(
    <div className={frame}>
      <Breadcrumbs data-testid='breadcrumbs'>
        <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
        <BreadcrumbsItem href='#products'>Products</BreadcrumbsItem>
        <BreadcrumbsItem href='#current'>Current Page</BreadcrumbsItem>
      </Breadcrumbs>
    </div>,
    <Ds.Basic />,
  );

/** One item, the current page. */
export const SingleItem: Story = () =>
  side(
    <div className={frame}>
      <Breadcrumbs>
        <BreadcrumbsItem href='#current'>Current Page</BreadcrumbsItem>
      </Breadcrumbs>
    </div>,
    <Ds.SingleItem />,
  );

/** Icons before, after and on both sides of a label. */
export const WithIcons: Story = () =>
  side(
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
    </div>,
    <Ds.WithIcons />,
  );

/** An item that calls a handler instead of following an `href`. */
export const WithInteractiveItems: Story = () =>
  side(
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
    </div>,
    <Ds.WithInteractiveItems />,
  );

/** Icons with no text, each named by its own `aria-label`. */
export const IconsOnly: Story = () =>
  side(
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
    </div>,
    <Ds.IconsOnly />,
  );

/** A long trail folded behind the ellipsis (its tooltip the lab Tooltip); a click expands it. */
export const WithTruncation: Story = () => {
  const [showAll, setShowAll] = useState(false);
  const handleExpand = () => setShowAll(true);

  return side(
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
    </div>,
    <Ds.WithTruncation />,
  );
};

/** Long labels run on: per-item truncation is not shipped. */
export const LongBreadcrumbs: Story = () =>
  side(
    <div className={frame}>
      <Breadcrumbs>
        <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
        <BreadcrumbsItem href='#products'>Products & Services</BreadcrumbsItem>
        <BreadcrumbsItem href='#category'>Technology Category</BreadcrumbsItem>
        <BreadcrumbsItem href='#subcategory'>Software Development</BreadcrumbsItem>
        <BreadcrumbsItem href='#area'>Web Development Tools</BreadcrumbsItem>
        <BreadcrumbsItem onClick={onCurrentPageClick}>
          Frontend Frameworks and Libraries
        </BreadcrumbsItem>
      </Breadcrumbs>
    </div>,
    <Ds.LongBreadcrumbs />,
  );

const SCOPES: ScopeSwitcherItem[] = [
  { id: 'eu', label: 'EU Cloud', description: 'eu1.api.wallarm.com', href: '#eu' },
  { id: 'us', label: 'US Cloud', description: 'us1.api.wallarm.com', href: '#us' },
  { id: 'local', label: 'On-premise', href: '#local' },
];

/**
 * A trail item that opens a menu of sibling scopes (RemoteShell's breadcrumb). No DS story shows it,
 * so the DS half is the DS component on its Ark DropdownMenu, in the same markup.
 */
export const ScopeSwitcher: Story = () =>
  side(
    <div className={frame}>
      <Breadcrumbs data-testid='trail'>
        <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
        <BreadcrumbsScopeSwitcher value='eu' items={SCOPES} onSelect={onScopeSelect}>
          EU Cloud
        </BreadcrumbsScopeSwitcher>
        <BreadcrumbsItem href='#current'>Nodes</BreadcrumbsItem>
      </Breadcrumbs>
    </div>,
    <div className={frame}>
      <DsBreadcrumbs.Breadcrumbs data-testid='trail'>
        <DsBreadcrumbs.BreadcrumbsItem href='#home'>Home</DsBreadcrumbs.BreadcrumbsItem>
        <DsBreadcrumbs.BreadcrumbsScopeSwitcher value='eu' items={SCOPES} onSelect={onScopeSelect}>
          EU Cloud
        </DsBreadcrumbs.BreadcrumbsScopeSwitcher>
        <DsBreadcrumbs.BreadcrumbsItem href='#current'>Nodes</DsBreadcrumbs.BreadcrumbsItem>
      </DsBreadcrumbs.Breadcrumbs>
    </div>,
  );
