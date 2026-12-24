// The scenarios of components/FilterInput/__tests__/FilterInput.e2e.ts on the lab stories, under
// the same titles (R364). jsdom lays nothing out, so a click the e2e places by coordinate lands on
// the element under that point, and a size check reads the classes and style that give the size.
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined } from '../../../testing/dom';
import { renderStory } from '../../../testing/labStory';
import meta, * as Stories from '../stories/FilterInput.stories';

type Story = { args?: object };
const show = (story: Story) => renderStory(story, { ...meta.args, ...story.args });

const findMenuitem = (name: RegExp) => screen.findByRole('menuitem', { name }, { timeout: 5000 });
const field = () => screen.getByTestId('filter-input');
const input = () => defined(within(field()).getAllByRole('combobox')[0]);
const chips = () => screen.queryAllByTestId('filter-input--condition-chip');
const chip = () => screen.getByTestId('filter-input--condition-chip');
const part = (el: HTMLElement, name: string) =>
  within(el).getAllByTestId(`filter-input--condition-chip--${name}`);
/** A click outside the field, which takes focus to the body (the e2e's click at 2,2). */
const clickOutside = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(document.body);
};

describe('Interactions', () => {
  it('Should focus the input when the field is clicked', async () => {
    const user = userEvent.setup();
    show(Stories.WithPresetValue);
    await user.click(field());
    expect(input()).toHaveFocus();
  });

  it('Should display preset chips', () => {
    show(Stories.WithPresetValue);
    expect(chips()).toHaveLength(1);
  });

  it('Should display multiple preset chips', () => {
    show(Stories.WithMultiConditionPreset);
    expect(chips().length).toBeGreaterThan(1);
  });

  it('Should propagate error state to the input with value', () => {
    show(Stories.ErrorWithValue);
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(chips()[0]).toBeVisible();
  });

  it('Should reveal the second value after the first when building a paired field', async () => {
    const user = userEvent.setup();
    show(Stories.PairedField);
    await user.click(field());
    await user.click(await findMenuitem(/^Context Param$/));
    await user.click(await findMenuitem(/^is =$/));
    await user.click(await findMenuitem(/^header$/));

    await waitFor(() => expect(part(chip(), 'separator')[0]).toBeVisible());
    expect(chip()).toHaveAttribute('data-building');
    expect(chip()).toHaveTextContent('Value');
  });

  it('Should render a preset paired condition as one chip', () => {
    show(Stories.PairedFieldPreset);
    const first = defined(chips()[0]);
    expect(part(first, 'separator')[0]).toBeVisible();
    expect(part(first, 'attribute')).toHaveLength(2);
    expect(part(first, 'value')).toHaveLength(2);
  });
});

describe('Accessibility', () => {
  it('Should focus the input via Tab key', async () => {
    const user = userEvent.setup();
    show(Stories.Default);
    await user.tab();
    expect(input()).toHaveFocus();
  });

  it('Should have aria-invalid when error is true', () => {
    show(Stories.ErrorEmpty);
    expect(input()).toHaveAttribute('aria-invalid', 'true');
  });

  it('Should expose the combobox role on the input', () => {
    show(Stories.Default);
    expect(input()).toHaveAttribute('role', 'combobox');
  });

  it('Should have keyboard hint with proper aria labels', () => {
    show(Stories.WithKeyboardHint);
    expect(field().ownerDocument.querySelector('kbd')).toBeVisible();
  });
});

describe('AS-1022 wrapper-click commit', () => {
  const setupMultiSelectBuilding = async () => {
    const user = userEvent.setup();
    show(Stories.HTTPStatusCodeSuggestions);
    await user.click(input());
    await user.click(await findMenuitem(/^status code$/i));
    await user.click(await findMenuitem(/^in IN$/i));
    await user.click(await findMenuitem(/^1XX$/));
    await user.click(await findMenuitem(/^3XX$/));
    await waitFor(() => expect(chip()).toHaveTextContent('1XX, 3XX'));
    expect(chip()).toHaveAttribute('data-building');
    return user;
  };

  it('Should preserve checked multi-select values when wrapper is clicked', async () => {
    const user = await setupMultiSelectBuilding();
    // The field's own padding band: the click lands on the field, not on a chip.
    await user.click(field());
    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));
    expect(chip()).toHaveTextContent('1XX, 3XX');
  });

  it('Should commit checked multi-select values when focus leaves the field', async () => {
    const user = await setupMultiSelectBuilding();
    await clickOutside(user);
    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));
    expect(chip()).toHaveTextContent('1XX, 3XX');
  });
});

describe('AS-1179 paired chip', () => {
  const buildBase = async (key: string) => {
    const user = userEvent.setup();
    show(Stories.PairedField);
    await user.click(field());
    await user.click(await findMenuitem(/^Context Param$/));
    await user.click(await findMenuitem(/^is =$/));
    await user.click(await findMenuitem(new RegExp(`^${key}$`)));
    await waitFor(() => expect(part(chip(), 'attribute')[1]).toBeVisible());
    return user;
  };

  const buildFullPair = async (key: string, value: string) => {
    const user = await buildBase(key);
    await user.click(await findMenuitem(/^is =$/));
    await user.type(await screen.findByRole('combobox', { name: 'Filter value' }), value);
    await user.keyboard('{Enter}');
    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));
    return user;
  };

  it('Should commit an errored chip when focus leaves with the paired value empty', async () => {
    const user = await buildBase('header');
    await user.click(await findMenuitem(/^is =$/));
    await clickOutside(user);

    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));
    expect(chip()).toBeVisible();
    expect(chip()).toHaveTextContent('header');
    expect(screen.getByRole('alert')).toHaveTextContent('Value is required');
  });

  it('Should resume an incomplete paired chip and clear the error when a value is entered', async () => {
    const user = await buildBase('header');
    await user.click(await findMenuitem(/^is =$/));
    await clickOutside(user);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Value is required'));

    await user.click(defined(part(chip(), 'attribute')[1]));
    const value = await screen.findByRole('combobox', { name: 'Filter value' });
    await user.type(value, 'Mozilla');
    await user.keyboard('{Enter}');
    await clickOutside(user);

    await waitFor(() => expect(screen.queryAllByRole('alert')).toHaveLength(0));
    expect(chip()).toHaveTextContent('Mozilla');
  });

  it('Should open the pair operator menu from the label when the operator is unset', async () => {
    const user = await buildBase('header');
    // An in-field area click past the chip force-commits the incomplete chip.
    await user.click(field());

    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));
    expect(screen.getByRole('alert')).toHaveTextContent('Value is required');

    await user.click(defined(part(chip(), 'attribute')[1]));
    expect(await findMenuitem(/^is =$/)).toBeVisible();
    expect(await findMenuitem(/^is not !=$/)).toBeVisible();
  });

  it('Should edit the clicked segment (not resume) on an incomplete paired chip', async () => {
    const user = await buildBase('header');
    await user.click(await findMenuitem(/^is =$/));
    await clickOutside(user);
    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));

    await user.click(defined(part(chip(), 'operator')[1]));
    expect(await findMenuitem(/^like ~$/)).toBeVisible();

    await clickOutside(user);
    await user.click(defined(part(chip(), 'value')[0]));
    expect(await findMenuitem(/^cookie$/)).toBeVisible();
  });

  it('Should not delete the chip when clicking the empty paired value to fill it', async () => {
    const user = await buildBase('header');
    await user.click(await findMenuitem(/^is =$/));
    await clickOutside(user);
    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));

    // The idle empty value is a real target: a minimum width, the chip's full height.
    await user.hover(chip());
    const pairValue = defined(part(chip(), 'value')[1]);
    expect(pairValue).toHaveClass('min-w-[4px]', 'self-stretch');

    await user.click(pairValue);
    expect(chips()).toHaveLength(1);
    expect(within(field()).getAllByRole('combobox').length).toBeGreaterThan(0);
  });

  it('Should keep the chip and its value when the parameter key is changed', async () => {
    const user = await buildFullPair('header', 'authorization');
    expect(chip()).toHaveTextContent('header');
    expect(chip()).toHaveTextContent('authorization');

    await user.click(defined(part(chip(), 'value')[0]));
    await user.click(await findMenuitem(/^cookie$/));

    await waitFor(() => expect(chip()).toHaveTextContent('cookie'));
    expect(chips()).toHaveLength(1);
    expect(chip()).toHaveTextContent('authorization');
  });

  it('Should surface the required-value error when "is not set" is switched to "is"', async () => {
    const user = userEvent.setup();
    show(Stories.PairedFieldValueIsSet);
    expect(screen.queryAllByRole('alert')).toHaveLength(0);

    await user.click(defined(part(chip(), 'operator')[1]));
    await user.click(await findMenuitem(/^is =$/));
    await clickOutside(user);

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Value is required'));
  });

  it('Should cap the paired chip width when the value is very long', async () => {
    const user = await buildFullPair('header', `Mozilla-5.0-${'x'.repeat(200)}`);
    await clickOutside(user);
    // The paired chip caps its whole box at 500px.
    expect(chip()).toHaveStyle({ maxWidth: '500px' });
  });
});

describe('AS-1192 standalone chip', () => {
  it('Should not delete the chip when clicking the empty value to fill it', async () => {
    const user = userEvent.setup();
    show(Stories.Default);
    await user.click(field());
    await user.click(await findMenuitem(/^Application ID$/));
    await user.click(await findMenuitem(/^is =$/));

    // Force-commit the incomplete chip with an in-field area click past it.
    await user.click(field());
    await waitFor(() => expect(chip()).not.toHaveAttribute('data-building'));
    expect(screen.getByRole('alert')).toBeVisible();

    await user.hover(chip());
    const value = defined(part(chip(), 'value')[0]);
    expect(value).toHaveClass('min-w-[4px]', 'self-stretch');
    await user.click(value);
    expect(chips()).toHaveLength(1);
    expect(await screen.findByRole('combobox', { name: 'Filter value' })).toBeVisible();
  });
});

describe('WDS-156 remove button beside a sibling', () => {
  it('reveals and removes the left chip via its × when a sibling follows', async () => {
    const user = userEvent.setup();
    show(Stories.WithMultiConditionPreset);
    expect(chips()).toHaveLength(2);

    const leftChip = defined(chips()[0]);
    const remove = within(leftChip).getByTestId('filter-input--condition-chip--remove-button');
    // Revealed by the chip's hover (group-hover/chip), not covered by the gap that follows.
    expect(leftChip).toHaveClass('group/chip');
    expect(remove).toHaveClass(
      'group-hover/chip:opacity-100',
      'group-hover/chip:pointer-events-auto',
    );
    await user.hover(leftChip);
    await user.hover(remove);

    await user.click(remove);
    await waitFor(() => expect(chips()).toHaveLength(1));
  });
});
