// The lab PasswordComplexity against the DS: the DS exports are the twin's, each lab story's lab
// half renders its DS story's list, consumer attributes land on the list, and the Interactive
// story ticks rules off as the lab Inputs are typed into.

import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsIndex from '../../../components/PasswordComplexity';
import * as DsStories from '../../../components/PasswordComplexity/PasswordComplexity.stories';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { PasswordComplexity, type PasswordComplexityItem } from './index';
import * as LabStories from './PasswordComplexity.stories';

type Story = Exclude<keyof typeof DsStories, 'default'>;
const Ds = DsStories as unknown as Record<Story, FC>;
const Lab = LabStories as unknown as Record<Story, FC>;
const NAMES = Object.keys(Ds).filter(name => name !== 'default') as Story[];

/** The list of the lab half of a lab story, test ids cut, as HTML. */
const labList = (story: Story): string => {
  const LabStory = Lab[story];
  const { container, unmount } = render(<LabStory />);
  const html = container.querySelector('[data-testid="lab"] ul')?.outerHTML ?? '';
  unmount();
  return html.replaceAll(/ data-testid="[^"]*"/g, '');
};

/** The list of a DS story, as HTML. */
const dsList = (story: Story): string => {
  const DsStory = Ds[story];
  const { container, unmount } = render(<DsStory />);
  const html = container.querySelector('ul')?.outerHTML ?? '';
  unmount();
  return html;
};

const items: PasswordComplexityItem[] = [
  { id: 'length', label: 'At least 8 characters', met: true },
  { id: 'number', label: 'Contains a number', met: false },
];

describe('PasswordComplexity twin', () => {
  it('is the DS component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.PasswordComplexity).toBe(DsIndex.PasswordComplexity);
    expect(LabIndex.passwordValidators).toBe(DsIndex.passwordValidators);
  });

  it('has a lab story for every DS story', () => {
    expect(
      Object.keys(Lab)
        .filter(name => name !== 'default')
        .sort(),
    ).toEqual([...NAMES].sort());
  });

  it.each(NAMES)('%s: the lab half renders the DS story list', story => {
    expect(labList(story)).not.toBe('');
    expect(labList(story)).toBe(dsList(story));
  });

  it.each([4, 12] as const)('spacing %s has the DS look', async spacing => {
    expect(
      await lookParity(
        <PasswordComplexity items={items} spacing={spacing} />,
        <DsIndex.PasswordComplexity items={items} spacing={spacing} />,
      ),
    ).toBe('');
  });

  it('forwards consumer attributes and the ref to the list', () => {
    let node: HTMLElement | null = null;
    const ref = (el: HTMLElement | null) => {
      node = el;
    };
    render(
      <PasswordComplexity
        ref={ref}
        id='rules'
        items={items}
        data-testid='pwd'
        data-analytics-id='password-rules'
        data-analytics-props='{"a":1}'
        aria-label='Password rules'
      />,
    );
    const list = screen.getByTestId('pwd');
    expect(node).toBe(list);
    expect(list).toHaveAttribute('id', 'rules');
    expect(list).toHaveAttribute('data-analytics-id', 'password-rules');
    expect(list).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(list).toHaveAttribute('aria-label', 'Password rules');
  });

  it('Interactive: ticks rules off as the lab Inputs are typed into', async () => {
    const user = userEvent.setup();
    renderStory(LabStories.Interactive);
    const icons = () =>
      screen
        .getAllByTestId('password-complexity--item--icon')
        .map(icon => icon.classList.contains('text-text-success'));

    expect(icons()).toEqual([false, false, false, false, false, false]);

    await user.type(screen.getByTestId('password'), 'Abcdefg1!');
    expect(icons()).toEqual([true, true, true, true, true, false]);

    await user.type(screen.getByTestId('confirm-password'), 'Abcdefg1!');
    expect(icons()).toEqual([true, true, true, true, true, true]);
  });
});
