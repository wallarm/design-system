// The lab Page (the DS one, re-exported): the same look, the test-id cascade over the parts, the
// consumer attributes and ref on the root, the layout reported to the host, the lab controls in the
// stories, and the same public API as components/Page. DS Page has no e2e spec, so no scenarios.

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsIndex from '../../../components/Page';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import {
  Page,
  PageActions,
  PageContent,
  PageDescription,
  PageHeader,
  PageHeaderGroup,
  PageHostProvider,
  type PageProps,
  PageTitle,
  PageToolbar,
} from './index';
import * as Stories from './Page.stories';

const frame = (parts: typeof LabIndex | typeof DsIndex) => (
  <parts.Page name='p' fixedHeight contained className='mt-4' data-testid='page'>
    <parts.PageHeader sticky>
      <parts.PageHeaderGroup>
        <parts.PageTitle>Title</parts.PageTitle>
        <parts.PageDescription>Description</parts.PageDescription>
      </parts.PageHeaderGroup>
      <parts.PageActions>
        <span>Action</span>
      </parts.PageActions>
    </parts.PageHeader>
    <parts.PageToolbar>
      <span>Filter</span>
    </parts.PageToolbar>
    <parts.PageContent>Content</parts.PageContent>
  </parts.Page>
);

describe('look parity with components/Page', () => {
  it('the whole frame', async () => {
    expect(await lookParity(frame(LabIndex), frame(DsIndex))).toBe('');
  });

  it('a bare page', async () => {
    expect(
      await lookParity(
        <Page>
          <PageContent>Content</PageContent>
        </Page>,
        <DsIndex.Page>
          <DsIndex.PageContent>Content</DsIndex.PageContent>
        </DsIndex.Page>,
      ),
    ).toBe('');
  });
});

describe('Page', () => {
  it('cascades the test id to every part', () => {
    render(frame(LabIndex));
    const page = screen.getByTestId('page');
    expect(page).toHaveAttribute('data-slot', 'page');
    for (const slot of [
      'header',
      'header-group',
      'title',
      'description',
      'actions',
      'toolbar',
      'content',
    ]) {
      expect(screen.getByTestId(`page--${slot}`)).toHaveAttribute('data-slot', `page-${slot}`);
    }
    expect(screen.getByTestId('page--title').tagName).toBe('H1');
  });

  it('renders no derived test ids without a root one', () => {
    const { container } = render(
      <Page>
        <PageHeader>
          <PageTitle>Title</PageTitle>
        </PageHeader>
      </Page>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('forwards consumer attributes, className and ref to the root', () => {
    let node: HTMLDivElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <Page
        ref={ref}
        id='accounts'
        className='mt-4'
        data-analytics-id='accounts-page'
        data-testid='page'
      />,
    );
    const page = screen.getByTestId('page');
    expect(page).toHaveAttribute('id', 'accounts');
    expect(page).toHaveAttribute('data-analytics-id', 'accounts-page');
    expect(page).toHaveClass('mt-4');
    expect(node).toBe(page);
  });

  it('reports its layout to the host', () => {
    const setLayout = rs.fn();
    render(
      <PageHostProvider value={{ setLayout }}>
        <Page name='accounts' fullSize fixedHeight />
      </PageHostProvider>,
    );
    expect(setLayout).toHaveBeenCalledWith({ name: 'accounts', fullSize: true, fixedHeight: true });
  });

  it('renders the document title', () => {
    render(<Page title='Accounts' />);
    expect(document.querySelector('title')).toHaveTextContent('Accounts');
  });
});

describe('stories', () => {
  it('Basic has the lab buttons in the actions', () => {
    renderStory(Stories.Basic);
    expect(screen.getByTestId('page--actions')).toContainElement(screen.getByTestId('page-export'));
    expect(screen.getByTestId('page-export').tagName).toBe('BUTTON');
  });

  it('StickyHeader is contained with a sticky header', () => {
    renderStory(Stories.StickyHeader);
    expect(screen.getByTestId('page')).toHaveClass('overflow-auto');
    expect(screen.getByTestId('page--header')).toHaveClass('sticky');
  });

  it('WithDescriptionAndToolbar types into the lab search and switches the tab', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithDescriptionAndToolbar);
    const search = screen.getByTestId('page-search').querySelector('input');
    if (!search) throw new Error('no search field');
    await user.type(search, 'bot');
    expect(search).toHaveValue('bot');
    const active = screen.getByRole('tab', { name: /Active/ });
    await user.click(active);
    expect(active).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Page).toBe(DsIndex.Page);
    expect(LabIndex.PageToolbar).toBe(DsIndex.PageToolbar);
    expect(LabIndex.PageHeaderGroup).toBe(DsIndex.PageHeaderGroup);
    expect(LabIndex.PageDescription).toBe(DsIndex.PageDescription);
    expect(LabIndex.PageActions).toBe(DsIndex.PageActions);
    const same: Equals<PageProps, DsIndex.PageProps> = true;
    expect(same).toBe(true);
  });
});
