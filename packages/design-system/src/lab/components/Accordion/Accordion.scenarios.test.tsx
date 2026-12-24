// The scenarios of components/Accordion/Accordion.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './Accordion.stories';

const trigger = (name: string) => screen.getByRole('button', { name });
const firstTitle = () => defined(screen.getAllByRole('button', { name: /Title/ })[0]);

describe('Interactions', () => {
  it('Should expand item when trigger is clicked', async () => {
    renderStory(Stories.Primary);
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(firstTitle());
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'true');
  });

  it('Should collapse expanded item on second click', async () => {
    renderStory(Stories.Section);
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(firstTitle());
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('Should not toggle accordion when action button is clicked', async () => {
    renderStory(Stories.SectionWithActions);
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(defined(screen.getAllByRole('button', { name: 'Delete' })[0]));
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'true');
  });

  it('Should not nest interactive elements inside the trigger button', () => {
    renderStory(Stories.SectionWithActions);
    const triggers = screen.getAllByTestId(/^accordion-section-actions--item-.+--trigger$/);
    expect(triggers).toHaveLength(2);
    for (const each of triggers) expect(within(each).queryByRole('button')).toBeNull();
  });

  it('Should keep disabled item collapsed when clicked', async () => {
    renderStory(Stories.Disabled);
    expect(trigger('Disabled item')).toBeDisabled();
    await userEvent.click(trigger('Disabled item'));
    expect(trigger('Disabled item')).toHaveAttribute('aria-expanded', 'false');
  });

  it('Should allow multiple items open when multiple is true', () => {
    renderStory(Stories.Multiple);
    expect(trigger('Section A')).toHaveAttribute('aria-expanded', 'true');
    expect(trigger('Section B')).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('Accessibility', () => {
  it('Should toggle via keyboard Enter key', async () => {
    renderStory(Stories.Primary);
    act(() => firstTitle().focus());
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard('{Enter}');
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'true');
  });

  it('Should toggle via keyboard Space key', async () => {
    renderStory(Stories.Primary);
    act(() => firstTitle().focus());
    await userEvent.keyboard(' ');
    expect(firstTitle()).toHaveAttribute('aria-expanded', 'true');
  });

  it('Should expose aria-controls referencing content region', () => {
    renderStory(Stories.Primary);
    const region = document.getElementById(firstTitle().getAttribute('aria-controls') ?? '');
    expect(region).toHaveAttribute('role', 'region');
  });

  it('Should move focus across triggers with ArrowDown/ArrowUp/Home/End', async () => {
    const user = userEvent.setup();
    renderStory(Stories.Multiple);
    act(() => trigger('Section A').focus());
    for (const [key, name] of [
      ['ArrowDown', 'Section B'],
      ['ArrowDown', 'Section C'],
      ['ArrowUp', 'Section B'],
      ['End', 'Section C'],
      ['Home', 'Section A'],
    ] as const) {
      await user.keyboard(`{${key}}`);
      expect(trigger(name)).toHaveFocus();
    }
  });
});
