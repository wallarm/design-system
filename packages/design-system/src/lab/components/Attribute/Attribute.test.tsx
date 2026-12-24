// Lab-only checks; the DS tests run unchanged on the twin as `*.ds.test.tsx`.
import { describe, expect, it } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsStories from '../../../components/Attribute/Attribute.stories';
import { defined } from '../../testing/dom';
import { labStory, renderStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { LAB_CONTROL_CLASSES } from '../InlineEdit/InlineEditControl';
import * as LabStories from './Attribute.stories';
import {
  Attribute,
  AttributeActions,
  AttributeActionsContent,
  AttributeActionsItem,
  AttributeActionsTarget,
  AttributeLabel,
  AttributeValue,
} from './index';

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

describe('Attribute (lab)', () => {
  it('AttributeLabelInfo opens the lab Tooltip on hover and keeps the consumer attributes', async () => {
    renderStory(LabStories.WithInfo);
    const info = screen.getByTestId('info--label-info');
    expect(info).toHaveAttribute('data-analytics-id', 'attr-info');
    expect(info).toHaveAttribute('data-slot', 'attribute-label-info');
    await userEvent.hover(info);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Unique identifier assigned to each incoming request',
    );
  });

  it('the actions target opens the menu by click and by keyboard, and keeps its attributes', async () => {
    let selected = 0;
    const handleSelect = () => {
      selected += 1;
    };
    render(
      <Attribute data-testid='a'>
        <AttributeLabel>Source IP</AttributeLabel>
        <AttributeValue>
          <AttributeActions>
            <AttributeActionsTarget tabIndex={0} data-analytics-id='attr-target'>
              142.198.167.52
            </AttributeActionsTarget>
            <AttributeActionsContent>
              <AttributeActionsItem onSelect={handleSelect}>Copy value</AttributeActionsItem>
            </AttributeActionsContent>
          </AttributeActions>
        </AttributeValue>
      </Attribute>,
    );
    const target = screen.getByTestId('a--target');
    expect(target).toHaveAttribute('data-analytics-id', 'attr-target');
    expect(target).toHaveAttribute('aria-haspopup', 'menu');
    await userEvent.click(target);
    await userEvent.click(within(screen.getByRole('menu')).getByText('Copy value'));
    expect(selected).toBe(1);
    await flush();
    expect(screen.queryByRole('menu')).toBe(null);
    act(() => target.focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(screen.queryByRole('menu')).toBe(null);
    expect(target).toHaveFocus();
  });

  it('a link inside the target follows itself and does not open the menu', async () => {
    renderStory(LabStories.HorizontalWithActions);
    const link = within(screen.getByTestId('attr-link--target')).getByText('View full report');
    await userEvent.click(link);
    expect(screen.queryByRole('menu')).toBe(null);
  });

  it('Editable attributes: the select, date and time editors commit inside an Attribute', async () => {
    renderStory(LabStories.EditableAttributes);

    await userEvent.click(screen.getByTestId('attr-role--preview'));
    await userEvent.click(screen.getByRole('option', { name: 'Admin' }));
    await flush();
    expect(screen.getByTestId('attr-role--preview')).toHaveTextContent('Admin');

    await userEvent.click(screen.getByTestId('attr-date--preview'));
    const grid = await screen.findByRole('grid');
    await userEvent.click(within(grid).getByText('20'));
    await flush();
    expect(screen.getByTestId('attr-date--preview')).toHaveTextContent('20 Jun, 2026');

    await userEvent.click(screen.getByTestId('attr-time--preview'));
    await userEvent.click(defined(screen.getAllByRole('spinbutton', { name: 'hour' })[0]));
    await userEvent.keyboard('9');
    await userEvent.click(document.body);
    await flush();
    expect(screen.getByTestId('attr-time--preview')).toHaveTextContent(/^9:30$/); // 24-hour cycle: the hour typed
  });
});

describe('Look parity with components/Attribute', () => {
  it.each([
    'Default',
    'WithDescription',
    'WithInfo',
    'WithLink',
    'Empty',
    'Loading',
    'Horizontal',
    'HorizontalTruncation',
    'Composition',
    'WithActions',
    'HorizontalComposition',
    'HorizontalWithActions',
    'HorizontalWithActionsMenuOnly',
    'AgentValue',
    'HorizontalLoading',
    'HorizontalEmpty',
    'WithInlineEdit',
    'HorizontalWithInlineEdit',
    'Mixed',
    'HorizontalMixed',
  ] as const)('%s looks the same', async name => {
    const Ds = storyComponent(DsStories, name);
    // The lab Link carries the `button` primitive's data-slot, which the DS Link lacks (Link/API.md).
    expect(
      await lookParity(labStory(Reflect.get(LabStories, name)), <Ds />, {
        ignoreSlots: ['tooltip-trigger', 'button'],
      }),
    ).toBe('');
  });

  it('WithInlineEdit editing looks the same', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('attr--preview'));
    };
    const Ds = storyComponent(DsStories, 'WithInlineEdit');
    expect(
      await lookParity(labStory(LabStories.WithInlineEdit), <Ds />, {
        prepare,
        ignoreSlots: ['tooltip-trigger'],
        labOnlyClasses: { 'inline-edit-control': LAB_CONTROL_CLASSES },
      }),
    ).toBe('');
  });
});
