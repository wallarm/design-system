// The scenario of components/FilterInput/__tests__/FilterInputMenuPositioning.e2e.ts on the lab
// story, under the same title (R364). jsdom lays nothing out: the field is stubbed 900px wide and
// its text input sits 150px further right for every chip in front of it, so removing a chip moves
// it left; the menu's placed `--x` must follow.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { query } from '../../../testing/dom';
import { renderStory } from '../../../testing/labStory';
import * as Stories from '../stories/FilterInput.stories';

const rect = (left: number, top: number, width: number, height: number) =>
  new DOMRect(left, top, width, height);

const chips = () => screen.queryAllByTestId('filter-input--condition-chip');
const inputLeft = () => 40 + 150 * chips().length;

beforeEach(() => {
  Object.defineProperty(document.documentElement, 'clientWidth', {
    value: 1024,
    configurable: true,
  });
  Object.defineProperty(document.documentElement, 'clientHeight', {
    value: 768,
    configurable: true,
  });
  const original = HTMLElement.prototype.getBoundingClientRect;
  rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    // The positioning measures the bar it finds by data-slot (QUERY_BAR_SELECTOR); the stand-in
    // layout answers for the same element.
    // oxlint-disable-next-line wds/no-data-slot-locator -- the selector the component itself measures, not a test locator
    if (this.matches('[data-slot="filter-input"]')) return rect(0, 100, 900, 40);
    // oxlint-disable-next-line wds/no-data-slot-locator -- the selector the component itself measures, not a test locator
    if (this.matches('[data-slot="filter-input"] input[type="text"]')) {
      return rect(inputLeft(), 108, 120, 24);
    }
    return original.call(this);
  });
});
afterEach(() => {
  rs.restoreAllMocks();
  Reflect.deleteProperty(document.documentElement, 'clientWidth');
  Reflect.deleteProperty(document.documentElement, 'clientHeight');
});

describe('Interactions', () => {
  it('Should reposition dropdown to follow the input when a chip is removed via Backspace', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithMultiConditionPreset);
    const input = query(screen.getByTestId('filter-input'), 'input[type="text"]', HTMLInputElement);
    const fieldMenu = () => screen.queryByTestId('filter-input--field-menu');
    expect(chips()).toHaveLength(2);

    act(() => input.focus());
    fireEvent.click(input);
    await waitFor(() => expect(fieldMenu()).toBeVisible());

    // The gap between the menu's left edge and the input's.
    const menuOffset = () => {
      const x = Number.parseFloat(fieldMenu()?.parentElement?.style.getPropertyValue('--x') ?? '');
      return Number.isNaN(x) ? Number.POSITIVE_INFINITY : Math.abs(x - inputLeft());
    };

    await waitFor(() => expect(menuOffset()).toBeLessThan(8));
    const inputBefore = inputLeft();

    await user.keyboard('{Backspace}');
    await waitFor(() => expect(chips()).toHaveLength(1));
    expect(fieldMenu()).toBeVisible();

    expect(inputLeft()).toBeLessThan(inputBefore - 5);
    await waitFor(() => expect(menuOffset()).toBeLessThan(8));
  });
});
