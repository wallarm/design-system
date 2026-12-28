import { type SubmitEvent, useState } from 'react';

import {
  type FileInputChangeDetails,
  type FileRejection,
  formatFileSize,
} from '@wallarm-org/behaviors';
import {
  FileInputDropzone,
  FileInputHiddenInput,
  FileInputItem,
  FileInputItemName,
  FileInputItemRemove,
  FileInputItemSize,
  FileInputList,
  FileInputRejections,
  FileInputRoot,
  FileInputTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { File as FileIcon, OctagonAlert, Share, X } from './icons';

const meta = {
  title: 'Behaviors/Primitives/FileInput',
  component: FileInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof FileInputRoot>;

export default meta;

const rejectionLine = (rejection: FileRejection) =>
  `${rejection.file.name}: ${rejection.reasons.join(', ')}`;

/** Click the area and pick up to three `.txt` files of at most 1 KB: each shows as a row with its size, and its × removes it. A file of another type or a larger one is listed in red with its reasons, like `file-type`. You can drop files on the area too. Tab to the list: one stop, the arrows move between files, Backspace removes one. */
export const Basic: StoryFn<typeof meta> = () => (
  <FileInputRoot accept='.txt' maxFiles={3} maxSize={1024} name='notes' data-testid='file-input'>
    <FileInputHiddenInput />
    <FileInputDropzone>
      <Share />
      Drop .txt files or click
    </FileInputDropzone>
    <FileInputRejections data-testid='rejected'>
      {rejection => (
        <p>
          <OctagonAlert />
          {rejectionLine(rejection)}
        </p>
      )}
    </FileInputRejections>
    <FileInputList aria-label='Notes'>
      <FileInputItem>
        <FileIcon />
        <FileInputItemName />
        <FileInputItemSize />
        <FileInputItemRemove>
          <X />
        </FileInputItemRemove>
      </FileInputItem>
    </FileInputList>
  </FileInputRoot>
);

/** Click Select file and pick a file: its name shows below. Pick another and it replaces the first, since `maxFiles` is 1 by default. The page owns the files: `details` names what the change added and removed. */
export const Trigger: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [change, setChange] = useState('—');

  const handleValueChange = (next: File[], details: FileInputChangeDetails) => {
    setFiles(next);
    setChange(
      `${details.reason}: +${details.added.map(file => file.name).join(', ') || 'nothing'}, −${details.removed.map(file => file.name).join(', ') || 'nothing'}`,
    );
  };

  return (
    <FileInputRoot value={files} onValueChange={handleValueChange} data-testid='file-input-trigger'>
      <FileInputHiddenInput />
      <FileInputTrigger>
        <Share />
        Select file
      </FileInputTrigger>
      <output data-testid='file-input-picked'>
        {files[0] ? `${files[0].name} (${formatFileSize(files[0].size)})` : 'No file'}
        <br />
        Last change: {change}
      </output>
    </FileInputRoot>
  );
};

/** Copy a screenshot and paste it while the message has focus: it joins the list below (a text paste stays text). Drag an image over the area: its border turns green (`data-drag-accept`); a PDF turns it red (`data-drag-reject`). */
export const Attachments: StoryFn<typeof meta> = () => (
  <FileInputRoot maxFiles={5} accept='image/*' data-testid='file-input-attachments'>
    <FileInputHiddenInput />
    <FileInputDropzone pasteTarget='#attachments-prompt'>
      <Share />
      Drop images, or paste them into the message
    </FileInputDropzone>
    <textarea
      id='attachments-prompt'
      aria-label='Message'
      placeholder='Write a message, paste a screenshot'
    />
    <FileInputList aria-label='Attachments'>
      <FileInputItem>
        <FileIcon />
        <FileInputItemName />
        <FileInputItemSize />
        <FileInputItemRemove>
          <X />
        </FileInputItemRemove>
      </FileInputItem>
    </FileInputList>
  </FileInputRoot>
);

/** The area takes drops only (`disableClick`): Tab skips it, and a click does nothing. Browse opens the picker. */
export const DropsOnly: StoryFn<typeof meta> = () => (
  <FileInputRoot maxFiles={10} data-testid='file-input-drops'>
    <FileInputHiddenInput />
    <FileInputDropzone disableClick>
      <Share />
      Drop logs here
    </FileInputDropzone>
    <FileInputTrigger>Browse</FileInputTrigger>
    <FileInputList aria-label='Logs'>
      <FileInputItem>
        <FileIcon />
        <FileInputItemName />
        <FileInputItemSize />
        <FileInputItemRemove>
          <X />
        </FileInputItemRemove>
      </FileInputItem>
    </FileInputList>
  </FileInputRoot>
);

// A rule of your own: a file whose name has a space is refused with your reason.
const noSpaces = (file: File) => (/\s/.test(file.name) ? ['name-has-space'] : null);

/** Pick files: an empty one is refused as `file-too-small` (`minSize`), one whose name has a space as `name-has-space` (`validate`), and the same file twice as `file-exists`. The page hears each with `onReject`. */
export const CustomRules: StoryFn<typeof meta> = () => {
  const [rejected, setRejected] = useState<FileRejection[]>([]);

  const handleReject = (next: FileRejection[]) => setRejected(next);

  return (
    <FileInputRoot
      maxFiles={5}
      minSize={1}
      validate={noSpaces}
      onReject={handleReject}
      data-testid='file-input-rules'
    >
      <FileInputHiddenInput />
      <FileInputDropzone>
        <Share />
        Drop files without spaces in their names
      </FileInputDropzone>
      <output data-testid='file-input-rejected'>
        {rejected.length ? rejected.map(rejectionLine).join('; ') : 'Nothing refused'}
      </output>
      <FileInputList aria-label='Files'>
        <FileInputItem>
          <FileIcon />
          <FileInputItemName />
          <FileInputItemSize />
          <FileInputItemRemove>
            <X />
          </FileInputItemRemove>
        </FileInputItem>
      </FileInputList>
    </FileInputRoot>
  );
};

const report = new File(['scan results'], 'report.txt', { type: 'text/plain' });

/** Disabled: Tab skips the area and the trigger, and a click, a key or a drop does nothing. Read-only keeps report.txt but blocks the same ways, and removes nothing. */
export const States: StoryFn<typeof meta> = () => (
  <>
    <FileInputRoot disabled data-testid='file-input-disabled'>
      <FileInputHiddenInput />
      <FileInputDropzone>
        <Share />
        Uploads are off
      </FileInputDropzone>
    </FileInputRoot>
    <FileInputRoot readOnly defaultValue={[report]} data-testid='file-input-readonly'>
      <FileInputHiddenInput />
      <FileInputTrigger>Select file</FileInputTrigger>
      <FileInputList aria-label='Read-only files'>
        <FileInputItem>
          <FileIcon />
          <FileInputItemName />
          <FileInputItemSize />
          <FileInputItemRemove>
            <X />
          </FileInputItemRemove>
        </FileInputItem>
      </FileInputList>
    </FileInputRoot>
  </>
);

/** Press Upload with no file: `required` stops the submit. Pick a file and press Upload: the line shows what the form sent under `name`. Reset empties it. */
export const InForm: StoryFn<typeof meta> = () => {
  const [sent, setSent] = useState('nothing yet');

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get('evidence');
    setSent(file instanceof File ? file.name : 'nothing');
  };

  return (
    <form onSubmit={handleSubmit} data-testid='file-input-form'>
      <FileInputRoot name='evidence' required>
        <FileInputHiddenInput />
        <FileInputTrigger>
          <Share />
          Select evidence
        </FileInputTrigger>
        <FileInputList aria-label='Evidence'>
          <FileInputItem>
            <FileIcon />
            <FileInputItemName />
            <FileInputItemSize />
            <FileInputItemRemove>
              <X />
            </FileInputItemRemove>
          </FileInputItem>
        </FileInputList>
      </FileInputRoot>
      <div>
        <button type='reset'>Reset</button>
        <button type='submit'>Upload</button>
      </div>
      <output data-testid='file-input-sent'>Sent: {sent}</output>
    </form>
  );
};
