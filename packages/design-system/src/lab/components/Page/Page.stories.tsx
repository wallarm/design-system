import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Badge } from '../../../components/Badge';
import { NumericBadge } from '../../../components/NumericBadge';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary p-8';
const ROWS = Array.from({ length: 40 }, (_, i) => `Content row ${i + 1}`);

/** The whole frame (title, count, actions, content), lab above and DS below. */
export const Basic: StoryFn<PageProps> = () => (
  <DS.VStack gap={0} align='stretch'>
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
    {/* DS: Basic (from components/Page/Page.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Page name='full-featured' fullSize fixedHeight>
        <DS.PageHeader>
          <DS.PageTitle>Page title</DS.PageTitle>
          <DS.Badge>1000</DS.Badge>
          <DS.PageActions>
            <DS.Button variant='secondary' color='neutral' size='small'>
              Export
            </DS.Button>
            <DS.Button size='small'>Settings</DS.Button>
          </DS.PageActions>
        </DS.PageHeader>
        <DS.PageContent>
          <p>
            Full-featured page with header actions, tabs (including disabled), and content area.
          </p>
        </DS.PageContent>
      </DS.Page>
    </div>
  </DS.VStack>
);

/** A `contained` page with a `sticky` header, lab above and DS below. */
export const StickyHeader: StoryFn<PageProps> = () => (
  <DS.VStack gap={0} align='stretch'>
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
    {/* DS: StickyHeader (from components/Page/Page.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Page name='sticky-header' contained>
        <DS.PageHeader sticky>
          <DS.PageTitle>Sticky header</DS.PageTitle>
          <DS.PageActions>
            <DS.Button variant='secondary' color='neutral' size='small'>
              Export
            </DS.Button>
            <DS.Button size='small'>Settings</DS.Button>
          </DS.PageActions>
        </DS.PageHeader>
        <DS.PageContent>
          {Array.from({ length: 40 }, (_, i) => (
            <p key={`row-${i + 1}`} className='py-8'>
              Content row {i + 1}
            </p>
          ))}
        </DS.PageContent>
      </DS.Page>
    </div>
  </DS.VStack>
);

/** A title with a description and a filter toolbar, lab above and DS below. */
export const WithDescriptionAndToolbar: StoryFn<PageProps> = () => {
  const [search, setSearch] = useState('');
  // DS: WithDescriptionAndToolbar (from components/Page/Page.stories.tsx)
  const [dsSearch, setDsSearch] = useState('');

  return (
    <DS.VStack gap={0} align='stretch'>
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
        <DS.Page name='with-description-and-toolbar' fixedHeight>
          <DS.PageHeader>
            <DS.PageHeaderGroup>
              <DS.PageTitle>Service accounts</DS.PageTitle>
              <DS.PageDescription>
                Identities for automation and API access — they sign in with keys or tokens instead
                of a password.
              </DS.PageDescription>
            </DS.PageHeaderGroup>
            <DS.PageActions>
              <DS.Button size='medium'>Create service account</DS.Button>
            </DS.PageActions>
          </DS.PageHeader>
          <DS.PageToolbar>
            <DS.SearchInput
              value={dsSearch}
              onChange={setDsSearch}
              placeholder='Search name'
              className='w-[320px]'
            />
            <DS.SegmentedTabs defaultValue='all'>
              <DS.SegmentedTabsList>
                <DS.SegmentedTabsTrigger value='all'>
                  All <DS.NumericBadge>2</DS.NumericBadge>
                </DS.SegmentedTabsTrigger>
                <DS.SegmentedTabsTrigger value='active'>
                  Active <DS.NumericBadge>1</DS.NumericBadge>
                </DS.SegmentedTabsTrigger>
                <DS.SegmentedTabsTrigger value='deactivated'>
                  Deactivated <DS.NumericBadge>1</DS.NumericBadge>
                </DS.SegmentedTabsTrigger>
              </DS.SegmentedTabsList>
            </DS.SegmentedTabs>
          </DS.PageToolbar>
          <DS.PageContent>
            <p>Table goes here.</p>
          </DS.PageContent>
        </DS.Page>
      </div>
    </DS.VStack>
  );
};
