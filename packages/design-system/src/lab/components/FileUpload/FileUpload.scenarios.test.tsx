// The scenarios of components/FileUpload/FileUpload.e2e.ts on the lab stories, under the same
// titles (R364).
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined, ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './FileUpload.stories';
import { byTestId, dragOver, drop, installDataTransfer, makeFile } from './FileUpload.test.helpers';

const story = (Story: unknown) => renderStory(Story, Stories.default.args);
const input = () => ofType(byTestId('file-upload--hidden-input'), HTMLInputElement);
const dropzone = () => byTestId('file-upload--dropzone');
const pick = (file: File) => {
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input().files = transfer.files;
  fireEvent.input(input());
};
const names = () =>
  screen.queryAllByTestId('file-upload--item-name').map(({ textContent }) => textContent);

/** What a browser opens the file chooser on. */
const watchChooser = () => {
  const opened = rs.fn();
  input().addEventListener('click', opened);
  return opened;
};

// jsdom has none, and the hidden input takes the accepted files through it.
let restore: () => void;
beforeEach(() => {
  restore = installDataTransfer();
});
afterEach(() => restore());

describe('Interactions', () => {
  it('Should list a file when it is picked', () => {
    story(Stories.Basic);
    pick(makeFile('policy.wasm'));
    expect(names()).toEqual(['policy.wasm']);
    expect(dropzone()).toBeVisible();
  });

  it('Should list a file when it is dropped', () => {
    story(Stories.Basic);
    const file = makeFile('dropped.wasm');
    dragOver(dropzone(), file);
    expect(dropzone()).toHaveAttribute('data-dragging', '');
    drop(dropzone(), file);
    expect(names()).toEqual(['dropped.wasm']);
    expect(dropzone()).not.toHaveAttribute('data-dragging');
  });

  it('Should reject a file when its type is not accepted', () => {
    story(Stories.Validation);
    pick(makeFile('policy.txt'));
    expect(byTestId('file-upload--rejections')).toHaveTextContent(
      /^policy\.txt — Not a \.so \/ \.dylib file$/,
    );
    expect(names()).toEqual([]);
  });

  it('Should reject a file when it is over the size limit', () => {
    story(Stories.Validation);
    pick(makeFile('big.so', 40 * 1024));
    expect(byTestId('file-upload--rejections')).toHaveTextContent(
      /^big\.so — Too large: 40 KB; the limit is 32 KB$/,
    );
  });

  it('Should remove a file when delete is clicked', async () => {
    story(Stories.Multiple);
    await userEvent.click(
      defined(screen.getAllByTestId('file-upload--item-delete-trigger')[0], 'the first delete'),
    );
    expect(names()).toEqual(['headers.lua']);
  });

  it('Should swap the file when replace is used in single mode', async () => {
    story(Stories.SingleFileChosen);
    const opened = watchChooser();
    await userEvent.click(byTestId('file-upload--item-replace-trigger'));
    expect(opened).toHaveBeenCalledTimes(1);
    pick(makeFile('replacement.wasm'));
    expect(names()).toEqual(['replacement.wasm']);
  });

  it('Should replace the file when another is picked in single mode', () => {
    story(Stories.SingleFileChosen);
    pick(makeFile('another.wasm'));
    expect(names()).toEqual(['another.wasm']);
  });

  it('Should submit the held file with the form when saved', async () => {
    story(Stories.FormSubmission);
    pick(makeFile('artifact.so', 2048));
    await userEvent.click(byTestId('submit'));
    expect(byTestId('submitted')).toHaveTextContent(/^Submitted: artifact\.so \(2 KB\)$/);
  });
});

describe('Accessibility', () => {
  it('Should be operable via keyboard on the drop area', async () => {
    const user = userEvent.setup();
    story(Stories.Basic);
    await user.tab();
    expect(dropzone()).toHaveFocus();
    const opened = watchChooser();
    await user.keyboard('{Enter}');
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('Should be named by the field label via aria-labelledby', () => {
    story(Stories.InField);
    expect(
      screen.getByRole('button', { name: 'WASM module * Choose a .wasm module or drop it here' }),
    ).toBeVisible();
  });

  it('Should be reachable via keyboard for row actions', async () => {
    const user = userEvent.setup();
    story(Stories.SingleFileChosen);
    for (const part of ['dropzone', 'item-replace-trigger', 'item-delete-trigger']) {
      await user.tab();
      expect(byTestId(`file-upload--${part}`)).toHaveFocus();
    }
  });
});
