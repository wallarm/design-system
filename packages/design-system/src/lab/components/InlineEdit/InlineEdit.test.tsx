// Lab-only checks; the DS tests run unchanged on the twin as `*.ds.test.tsx`.
import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsStories from '../../../components/InlineEdit/InlineEdit.stories';
import { labStory, renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { CalendarBody, CalendarContent, CalendarGrids, CalendarTrigger } from '../Calendar';
import * as LabStories from './InlineEdit.stories';
import { LAB_CONTROL_CLASSES } from './InlineEditControl';
import {
  InlineEdit,
  InlineEditControl,
  InlineEditDate,
  InlineEditInput,
  InlineEditPreview,
} from './index';

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

describe('InlineEdit (lab)', () => {
  it('returns focus to the value after Enter and after Escape (DS leaves it on the body)', async () => {
    renderStory(LabStories.TextEditor);
    await userEvent.click(screen.getByTestId('text--preview'));
    await userEvent.keyboard('{Enter}');
    await flush();
    expect(screen.getByTestId('text--preview')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('text--input')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(screen.getByTestId('text--preview')).toHaveFocus();
  });

  it('under activationMode focus, Enter and Escape leave focus alone, so editing does not start again', async () => {
    render(
      <InlineEdit defaultValue='a' activationMode='focus' data-testid='f'>
        <InlineEditPreview>a</InlineEditPreview>
        <InlineEditControl>
          <InlineEditInput aria-label='Name' />
        </InlineEditControl>
      </InlineEdit>,
    );
    await userEvent.tab();
    expect(screen.getByTestId('f--input')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await flush();
    expect(screen.queryByTestId('f--input')).toBe(null);
    await userEvent.click(screen.getByTestId('f--preview'));
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(screen.queryByTestId('f--input')).toBe(null);
  });

  it('keeps consumer data-analytics-id on the preview and the input', async () => {
    renderStory(LabStories.TextEditor);
    expect(screen.getByTestId('text--preview')).toHaveAttribute(
      'data-analytics-id',
      'inline-edit-name',
    );
    await userEvent.click(screen.getByTestId('text--preview'));
    expect(screen.getByTestId('text--input')).toHaveAttribute(
      'data-analytics-id',
      'inline-edit-name-input',
    );
  });

  it('popup editors: focus goes into the popup, back to the value on close', async () => {
    renderStory(LabStories.SelectEditor);
    await userEvent.click(screen.getByTestId('select--preview'));
    expect(screen.getByRole('listbox')).toHaveFocus();
    await userEvent.click(screen.getByRole('option', { name: 'Admin' }));
    await flush();
    expect(screen.getByTestId('select--preview')).toHaveFocus();
  });

  it('Escape on the trigger of an open calendar closes it first, which commits (DS: zag took the key)', async () => {
    const commits: unknown[] = [];
    const reverts: unknown[] = [];
    const handleCommit = (value: unknown) => {
      commits.push(value);
    };
    const handleRevert = (value: unknown) => {
      reverts.push(value);
    };
    render(
      <InlineEdit
        defaultValue='2026-06-15'
        onValueCommit={handleCommit}
        onValueRevert={handleRevert}
        data-testid='d'
      >
        <InlineEditPreview>15 Jun</InlineEditPreview>
        <InlineEditControl>
          <InlineEditDate>
            <CalendarTrigger>
              <button type='button' data-testid='date-button'>
                Date
              </button>
            </CalendarTrigger>
            <CalendarContent>
              <CalendarBody>
                <CalendarGrids />
              </CalendarBody>
            </CalendarContent>
          </InlineEditDate>
        </InlineEditControl>
      </InlineEdit>,
    );
    await userEvent.click(screen.getByTestId('d--preview'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    // The popup's layer is set up a tick after it opens.
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));
    act(() => screen.getByTestId('date-button').focus());
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(screen.queryByRole('dialog')).toBe(null);
    expect(commits).toEqual(['2026-06-15']);
    expect(reverts).toEqual([]);
  });

  it('a commit under a pending guard ignores the blur', async () => {
    let resolve: (ok: boolean) => void = () => undefined;
    const guard = () => new Promise<boolean>(done => (resolve = done));
    render(
      <>
        <InlineEdit defaultValue='a' onBeforeValueCommit={guard} data-testid='e'>
          <InlineEditPreview>a</InlineEditPreview>
          <InlineEditControl>
            <InlineEditInput aria-label='Name' />
          </InlineEditControl>
        </InlineEdit>
        <button type='button'>elsewhere</button>
      </>,
    );
    await userEvent.click(screen.getByTestId('e--preview'));
    await userEvent.type(screen.getByTestId('e--input'), 'b');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(screen.getByText('elsewhere'));
    expect(screen.getByTestId('e--input')).toBeInTheDocument();
    await act(async () => resolve(true));
    expect(screen.queryByTestId('e--input')).toBe(null);
  });
});

describe('Look parity with components/InlineEdit', () => {
  it.each([
    'TextEditor',
    'NumberEditor',
    'TextareaEditor',
    'NonEditable',
    'SelectEditor',
    'MultiSelectEditor',
    'TagsEditor',
    'DateEditor',
    'TimeEditor',
    'DateTimeEditor',
  ] as const)('%s at rest looks the same', async name => {
    const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
    expect(
      await lookParity(labStory(LabStories[name]), <Ds />, { ignoreSlots: ['tooltip-trigger'] }),
    ).toBe('');
  });

  it('SelectEditor editing: the control looks the same (its Select trigger selectors)', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('select--preview'));
    };
    // Only the control: the open list is the Select twin's to compare.
    const diff = await lookParity(labStory(LabStories.SelectEditor), <DsSelect />, {
      prepare,
      ignoreSlots: ['tooltip-trigger'],
      labOnlyClasses: { 'inline-edit-control': LAB_CONTROL_CLASSES },
    });
    expect(diff.split('\n').filter(line => line.startsWith('inline-edit-control'))).toEqual([]);
  });

  it('TextEditor editing looks the same', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('text--preview'));
    };
    expect(
      await lookParity(labStory(LabStories.TextEditor), <DsText />, {
        prepare,
        ignoreSlots: ['tooltip-trigger'],
        labOnlyClasses: { 'inline-edit-control': LAB_CONTROL_CLASSES },
      }),
    ).toBe('');
  });

  it('NumberEditor editing looks the same', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('number--preview'));
    };
    expect(
      await lookParity(labStory(LabStories.NumberEditor), <DsNumber />, {
        prepare,
        ignoreSlots: ['tooltip-trigger'],
        labOnlyClasses: { 'inline-edit-control': LAB_CONTROL_CLASSES },
      }),
    ).toBe('');
  });

  // The control pads its editor by descendant selectors (DS: Ark's `data-scope` / `data-part`),
  // so equal class lists alone do not show the NumberInput's input gets the preview's px-6.
  it.each([
    ['lab', () => labStory(LabStories.NumberEditor)],
    ['DS', () => <DsNumber />],
  ] as const)(
    'NumberEditor editing: a px-6 selector of the control reaches the %s input',
    async (_, el) => {
      render(el());
      await userEvent.click(screen.getByTestId('number--preview'));
      const control = screen.getByTestId('number--control');
      const input = screen.getByRole('spinbutton');
      const padded = control.className
        .split(/\s+/)
        .filter(token => token.startsWith('[&_') && token.endsWith(']:px-6'))
        .map(token => token.slice(3, -6).replaceAll('_', ' '));
      expect(padded.some(selector => [...control.querySelectorAll(selector)].includes(input))).toBe(
        true,
      );
    },
  );
});

const DsText = DsStories.TextEditor as unknown as FC;
const DsNumber = DsStories.NumberEditor as unknown as FC;
const DsSelect = DsStories.SelectEditor as unknown as FC;
