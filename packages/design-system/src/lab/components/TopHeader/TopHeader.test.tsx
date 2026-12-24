// The lab TopHeader (the DS one, re-exported): the same look for every part, the test-id cascade,
// consumer attributes and refs on the real nodes, asChild on the logo, and the same public API as
// components/TopHeader.

import { describe, expect, it } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';

import * as DsIndex from '../../../components/TopHeader';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import {
  TopHeader,
  TopHeaderActions,
  type TopHeaderActionsProps,
  TopHeaderLogo,
  type TopHeaderLogoProps,
  type TopHeaderProps,
  TopHeaderSeparator,
} from './index';
import * as Stories from './TopHeader.stories';

describe('look parity with components/TopHeader', () => {
  it('header, logo, actions and separator', async () => {
    expect(
      await lookParity(
        <TopHeader data-testid='h'>
          <TopHeaderLogo href='#home'>Wallarm</TopHeaderLogo>
          <TopHeaderActions>
            <span>a</span>
            <TopHeaderSeparator />
            <span>b</span>
          </TopHeaderActions>
        </TopHeader>,
        <DsIndex.TopHeader data-testid='h'>
          <DsIndex.TopHeaderLogo href='#home'>Wallarm</DsIndex.TopHeaderLogo>
          <DsIndex.TopHeaderActions>
            <span>a</span>
            <DsIndex.TopHeaderSeparator />
            <span>b</span>
          </DsIndex.TopHeaderActions>
        </DsIndex.TopHeader>,
      ),
    ).toBe('');
  });

  it('logo asChild', async () => {
    expect(
      await lookParity(
        <TopHeaderLogo asChild className='ml-4'>
          <button type='button'>Wallarm</button>
        </TopHeaderLogo>,
        <DsIndex.TopHeaderLogo asChild className='ml-4'>
          <button type='button'>Wallarm</button>
        </DsIndex.TopHeaderLogo>,
      ),
    ).toBe('');
  });
});

describe('TopHeader', () => {
  it('cascades the test id to the logo and the actions', () => {
    renderStory(Stories.Basic);
    const header = screen.getByTestId('top-header');
    expect(header).toHaveAttribute('data-slot', 'top-header');
    expect(screen.getByTestId('top-header--logo')).toHaveAttribute('href', '#home');
    const actions = screen.getByTestId('top-header--actions');
    expect(within(actions).getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(screen.getByTestId('top-header-separator')).toHaveAttribute('role', 'none');
  });

  it('renders no derived test ids when the header has none', () => {
    render(
      <TopHeader>
        <TopHeaderLogo href='#home'>Wallarm</TopHeaderLogo>
        <TopHeaderActions />
      </TopHeader>,
    );
    expect(document.querySelector('[data-testid]')).toBeNull();
  });

  it('forwards consumer attributes, className and ref to each part', () => {
    const nodes: Record<string, Element | null> = {};
    render(
      <TopHeader
        ref={el => {
          nodes.header = el;
        }}
        data-testid='top-header'
        data-analytics-id='header'
        className='border-b'
      >
        <TopHeaderLogo
          ref={el => {
            nodes.logo = el;
          }}
          href='#home'
          data-analytics-id='header-logo'
          data-analytics-props='{"place":"top"}'
          aria-label='Home'
        >
          Wallarm
        </TopHeaderLogo>
        <TopHeaderActions
          ref={el => {
            nodes.actions = el;
          }}
          data-analytics-id='header-actions'
        >
          <TopHeaderSeparator data-testid='sep' data-analytics-id='header-sep' />
        </TopHeaderActions>
      </TopHeader>,
    );
    const header = screen.getByTestId('top-header');
    const logo = screen.getByTestId('top-header--logo');
    const actions = screen.getByTestId('top-header--actions');
    expect(header).toHaveAttribute('data-analytics-id', 'header');
    expect(header).toHaveClass('border-b', 'flex');
    expect(logo).toHaveAttribute('data-analytics-id', 'header-logo');
    expect(logo).toHaveAttribute('data-analytics-props', '{"place":"top"}');
    expect(logo).toHaveAccessibleName('Home');
    expect(actions).toHaveAttribute('data-analytics-id', 'header-actions');
    expect(screen.getByTestId('sep')).toHaveAttribute('data-analytics-id', 'header-sep');
    expect(nodes).toEqual({ header, logo, actions });
  });

  it('renders the logo as its child with asChild', () => {
    render(
      <TopHeader data-testid='top-header'>
        <TopHeaderLogo asChild>
          <button type='button'>Wallarm</button>
        </TopHeaderLogo>
      </TopHeader>,
    );
    const logo = screen.getByTestId('top-header--logo');
    expect(logo.tagName).toBe('BUTTON');
    expect(logo).toHaveAttribute('data-slot', 'top-header-logo');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.TopHeader).toBe(DsIndex.TopHeader);
    const same: [
      Equals<TopHeaderProps, DsIndex.TopHeaderProps>,
      Equals<TopHeaderLogoProps, DsIndex.TopHeaderLogoProps>,
      Equals<TopHeaderActionsProps, DsIndex.TopHeaderActionsProps>,
    ] = [true, true, true];
    expect(same).toEqual([true, true, true]);
  });
});
