// The lab Tag is the DS file re-exported. This pins the oracle (same exports), look parity for
// every DS story (the Selectable one on the lab Select), and the lab half's Select behavior.
import { describe, expect, it } from '@rstest/core';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsIndex from '../../../components/Tag';
import * as DsStories from '../../../components/Tag/Tag.stories';
import { defined } from '../../testing/dom';
import { labStory, renderStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { Tag } from './index';
import * as Stories from './Tag.stories';

const DsSelectable = storyComponent(DsStories, 'Selectable');

describe('Public API', () => {
  it('exports what the DS index exports, the same components', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Tag).toBe(DsIndex.Tag);
    expect(LabIndex.TagClose).toBe(DsIndex.TagClose);
  });

  it('forwards data-analytics-id and the ref to the root', () => {
    let node: HTMLElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <Tag ref={ref} data-testid='tag' data-analytics-id='TAG_HOST'>
        host
      </Tag>,
    );
    expect(screen.getByTestId('tag')).toHaveAttribute('data-analytics-id', 'TAG_HOST');
    expect(node).toBe(screen.getByTestId('tag'));
  });
});

// The lab Select draws its hidden native select with the kernel's slot (lab/components/Select/API.md → Look).
const SELECT_PARITY = { ignoreSlots: ['select-hidden-select'] };

describe('Look parity with components/Tag stories', () => {
  const names = [
    'Basic',
    'Sizes',
    'Disabled',
    'Closable',
    'WithIcons',
    'Agent',
    'WithOnClick',
  ] as const;
  it.each(names)('%s', async name => {
    const Story = storyComponent(DsStories, name);
    expect(await lookParity(labStory(Reflect.get(Stories, name)), <Story />)).toBe('');
  });

  it('Selectable: the lab Select triggers look as the DS ones', async () => {
    expect(await lookParity(labStory(Stories.Selectable), <DsSelectable />, SELECT_PARITY)).toBe(
      '',
    );
  });
});

describe('Selectable (lab Select)', () => {
  it('picks a timezone into the tag trigger; the disabled one stays out', async () => {
    renderStory(Stories.Selectable);
    // The DS story gives its Selects no test id, so neither does the lab half: find the trigger by role.
    const trigger = defined(screen.getAllByRole('combobox')[0], 'the first trigger');
    expect(trigger).toHaveAttribute('data-slot', 'tag');
    expect(trigger).toHaveAttribute('role', 'combobox');
    expect(trigger).toHaveTextContent('Timezone');

    await userEvent.click(trigger);
    const list = screen.getByRole('listbox');
    expect(within(list).getByRole('option', { name: 'UTC+2' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(within(list).getByRole('option', { name: 'UTC+3' }));
    expect(trigger).toHaveTextContent('UTC+3');
  });
});
