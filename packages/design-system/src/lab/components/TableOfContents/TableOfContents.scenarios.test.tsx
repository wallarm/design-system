// The scenarios of components/TableOfContents/TableOfContents.e2e.ts on the lab stories, under the
// same titles (its Visual block is screenshots only). The three scroll-spy ones need real layout
// and scrolling: lab:a11y runs them in a browser.
import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory, runFor, withFakeTimers } from '../../testing/labStory';
import * as Stories from './TableOfContents.stories';

const item = (name: string, scope: HTMLElement = screen.getByTestId('toc')) =>
  defined(
    within(scope)
      .getAllByTestId('toc--item')
      .find(el => el.textContent?.includes(name)),
    `item ${name}`,
  );
const expectActive = (name: string, scope?: HTMLElement) =>
  expect(item(name, scope)).toHaveAttribute('aria-current', 'location');
const popover = () => screen.queryByTestId('toc--popover');
const openPopover = () => screen.getByTestId('toc--popover');
// The behaviors layer attaches a frame after the popover opens.
const frame = () => act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
const tap = async () => {
  const dashes = screen.getByTestId('toc--dashes');
  fireEvent.pointerDown(dashes, { pointerType: 'touch', isPrimary: true });
  fireEvent.click(dashes);
  await frame();
  await frame();
};

describe('Interactions', () => {
  it('Should move the active item when an item is clicked', async () => {
    renderStory(Stories.Basic);
    expectActive('Findings');
    await userEvent.click(item('Remediation'));
    expectActive('Remediation');
    expect(item('Findings')).not.toHaveAttribute('aria-current');
  });

  it('Should keep the active item when the view is toggled', async () => {
    renderStory(Stories.Basic);
    await userEvent.click(item('Impact'));
    await userEvent.click(screen.getByTestId('toc--toggle'));
    expect(screen.getByTestId('toc')).toHaveAttribute('data-view', 'minimized');
    expect(screen.queryByTestId('toc--list')).toBeNull();
    await userEvent.click(screen.getByTestId('toc--toggle'));
    expectActive('Impact');
  });

  describe('hover', () => {
    withFakeTimers();

    it('Should open the popover when the dashes are hovered', async () => {
      renderStory(Stories.Minimized);
      const dashes = screen.getByTestId('toc--dashes');
      fireEvent.pointerEnter(dashes, { pointerType: 'mouse' });
      await runFor(100);
      const content = openPopover();
      expect(content).toBeVisible();
      expectActive('Findings', content);
      fireEvent.pointerLeave(dashes, { pointerType: 'mouse' });
      await runFor(300);
      await frame();
      expect(popover()).toBeNull();
    });
  });

  it('Should open the popover when the dashes are tapped', async () => {
    renderStory(Stories.Minimized);
    await tap();
    expect(popover()).toBeVisible();
    expectActive('Findings', openPopover());
    await tap();
    expect(popover()).toBeNull();
  });

  it('Should close the popover when an item in it is clicked', async () => {
    renderStory(Stories.Minimized);
    await tap();
    await userEvent.click(item('Impact', openPopover()));
    await frame();
    expect(popover()).toBeNull();
    await userEvent.click(screen.getByTestId('toc--toggle'));
    expectActive('Impact');
  });
});

describe('Accessibility', () => {
  it('Should be announced as a named nav landmark via its roles in full view', () => {
    renderStory(Stories.Basic);
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(5);
    expect(within(nav).getByRole('link', { name: 'Findings' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    const toggle = within(nav).getByRole('button', { name: 'On this page' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', screen.getByTestId('toc--list').id);
  });

  it('Should hide the dashes from assistive tech via aria-hidden in minimized view', () => {
    renderStory(Stories.Minimized);
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    expect(screen.getByTestId('toc--dashes')).toHaveAttribute('aria-hidden', 'true');
    expect(within(nav).queryAllByRole('link')).toHaveLength(0);
    expect(within(nav).getByRole('button', { name: 'On this page' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('Should be focusable via Tab key', async () => {
    renderStory(Stories.Basic);
    await userEvent.tab();
    expect(screen.getByTestId('toc--toggle')).toHaveFocus();
    await userEvent.tab();
    expect(item('TL;DR')).toHaveFocus();
  });
});
