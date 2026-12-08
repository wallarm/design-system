// Lab-only checks; the DS tests run unchanged on the twin as `*.ds.test.tsx`.
import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsStories from '../../components/InlineEdit/InlineEdit.stories';
import { labStory, renderStory } from '../testing/labStory';
import { lookParity } from '../testing/lookParity';
import * as LabStories from './InlineEdit.stories';
import { InlineEdit, InlineEditControl, InlineEditInput, InlineEditPreview } from './index';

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
  it.each(['TextEditor', 'NumberEditor', 'TextareaEditor', 'NonEditable'] as const)(
    '%s at rest looks the same',
    async name => {
      const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
      expect(
        await lookParity(labStory(LabStories[name]), <Ds />, { ignoreSlots: ['tooltip-trigger'] }),
      ).toBe('');
    },
  );

  it('TextEditor editing looks the same', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('text--preview'));
    };
    expect(
      await lookParity(labStory(LabStories.TextEditor), <DsText />, {
        prepare,
        ignoreSlots: ['tooltip-trigger'],
      }),
    ).toBe('');
  });
});

const DsText = DsStories.TextEditor as unknown as FC;
