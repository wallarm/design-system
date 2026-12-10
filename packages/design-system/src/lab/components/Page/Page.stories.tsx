import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Badge } from '../../../components/Badge';
import { NumericBadge } from '../../../components/NumericBadge';
import * as DsStories from '../../../components/Page/Page.stories';
import { VStack } from '../../../components/Stack';
import { Button } from '../Button';
import { SearchInput } from '../SearchInput';
import { SegmentedTabs, SegmentedTabsList, SegmentedTabsTrigger } from '../SegmentedTabs';
import {
  Page,
  PageActions,
  PageContent,
  PageDescription,
  PageHeader,
  PageHeaderGroup,
  type PageProps,
  PageTitle,
  PageToolbar,
} from './index';

const DESCRIPTION = [
  'The lab Page above, the DS `Page` story below.',
  'The twin re-exports the DS `Page` and its parts (a layout frame with a host context, no Ark and no behavior), so markup, classes and look are the same code; the lab half’s actions and filters are the lab `Button`, `SearchInput` and `SegmentedTabs`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Page',
  component: Page,
  subcomponents: {
    PageActions,
    PageContent,
    PageDescription,
    PageHeader,
    PageHeaderGroup,
    PageTitle,
    PageToolbar,
  },
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Page>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary p-8';
const ROWS = Array.from({ length: 40 }, (_, i) => `Content row ${i + 1}`);

/** The whole frame (title, count, actions, content), lab above and DS below. */
export const Basic: StoryFn<PageProps> = () => (
  <VStack gap={0} align='stretch'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Page name='full-featured' fullSize fixedHeight data-testid='page'>
        <PageHeader>
          <PageTitle>Page title</PageTitle>

          <Badge>1000</Badge>

          <PageActions>
            <Button variant='secondary' color='neutral' size='small' data-testid='page-export'>
              Export
            </Button>
            <Button size='small'>Settings</Button>
          </PageActions>
        </PageHeader>

        <PageContent>
          <p>
            Full-featured page with header actions, tabs (including disabled), and content area.
          </p>
        </PageContent>
      </Page>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** A `contained` page with a `sticky` header, lab above and DS below. */
export const StickyHeader: StoryFn<PageProps> = () => (
  <VStack gap={0} align='stretch'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Page name='sticky-header' contained data-testid='page'>
        <PageHeader sticky>
          <PageTitle>Sticky header</PageTitle>

          <PageActions>
            <Button variant='secondary' color='neutral' size='small'>
              Export
            </Button>
            <Button size='small'>Settings</Button>
          </PageActions>
        </PageHeader>

        <PageContent>
          {ROWS.map(row => (
            <p key={row} className='py-8'>
              {row}
            </p>
          ))}
        </PageContent>
      </Page>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.StickyHeader />
    </div>
  </VStack>
);

/** A title with a description and a filter toolbar, lab above and DS below. */
export const WithDescriptionAndToolbar: StoryFn<PageProps> = () => {
  const [search, setSearch] = useState('');

  return (
    <VStack gap={0} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Page name='with-description-and-toolbar' fixedHeight data-testid='page'>
          <PageHeader>
            <PageHeaderGroup>
              <PageTitle>Service accounts</PageTitle>
              <PageDescription>
                Identities for automation and API access — they sign in with keys or tokens instead
                of a password.
              </PageDescription>
            </PageHeaderGroup>

            <PageActions>
              <Button size='medium'>Create service account</Button>
            </PageActions>
          </PageHeader>

          <PageToolbar>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder='Search name'
              className='w-[320px]'
              data-testid='page-search'
            />
            <SegmentedTabs defaultValue='all'>
              <SegmentedTabsList>
                <SegmentedTabsTrigger value='all'>
                  All <NumericBadge>2</NumericBadge>
                </SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='active'>
                  Active <NumericBadge>1</NumericBadge>
                </SegmentedTabsTrigger>
                <SegmentedTabsTrigger value='deactivated'>
                  Deactivated <NumericBadge>1</NumericBadge>
                </SegmentedTabsTrigger>
              </SegmentedTabsList>
            </SegmentedTabs>
          </PageToolbar>

          <PageContent>
            <p>Table goes here.</p>
          </PageContent>
        </Page>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.WithDescriptionAndToolbar />
      </div>
    </VStack>
  );
};
