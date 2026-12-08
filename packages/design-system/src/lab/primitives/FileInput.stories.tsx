import { type MouseEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { type FileRejection, formatFileSize } from '@wallarm-org/behaviors';
import {
  FileInputDropzone,
  FileInputHiddenInput,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputRoot,
  FileInputTrigger,
} from '@wallarm-org/behaviors/react';
import { File as FileIcon, OctagonAlert, Share, X } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fileDropzoneRecipe,
  fileErrorClasses,
  fileItemActionsClasses,
  fileItemDescriptionClasses,
  fileItemIconClasses,
  fileItemNameClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/FileInput',
  component: FileInputRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof FileInputRoot>;

export default meta;

// The DS FileUpload look, from its recipes. The row keeps its own classes: the DS row uses
// physical `pl`/`pr`, and these are logical sides for right to left.
const root = 'flex w-360 min-w-0 flex-col gap-8 [&>[data-slot=file-upload-trigger]]:self-start';
const zone = fileDropzoneRecipe();
const list = 'flex empty:hidden w-full min-w-0 flex-col gap-8';
const row =
  'group/item flex w-full min-w-0 items-start gap-8 rounded-12 bg-bg-primary py-8 pe-6 ps-10';
const rowIcon = fileItemIconClasses;
const rowName = fileItemNameClasses;
const rowDescription = fileItemDescriptionClasses;
const rowActions = fileItemActionsClasses;
const errors = cn(fileErrorClasses, 'empty:hidden text-sm');
const error = 'flex gap-4';
const errorIcon = 'my-2 shrink-0 self-start';
const remove = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: true, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
);
const trigger = cn(
  buttonBaseRecipe({ size: 'large', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'primary', color: 'brand' }),
);
const note = 'text-sm text-text-secondary';

const fileKey = (file: File) => `${file.name}-${file.lastModified}`;
const rejectionLine = (rejection: FileRejection) =>
  `${rejection.file.name}: ${rejection.reasons.join(', ')}`;

/** Click the area and pick up to three `.txt` files of at most 1 KB: each shows as a row with its size, and its X removes it. A file of another type or a larger one is listed in red with its reasons, like `file-type`. You can drop files on the area too. */
export const Basic: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [rejected, setRejected] = useState<FileRejection[]>([]);
  const handleValueChange = (next: File[]) => {
    setFiles(next);
    setRejected([]);
  };
  const handleReject = (next: FileRejection[]) => setRejected(next);
  const handleRemove = (event: MouseEvent<HTMLButtonElement>) => {
    const name = event.currentTarget.value;
    setFiles(files.filter(file => file.name !== name));
  };
  return (
    <FileInputRoot
      value={files}
      onValueChange={handleValueChange}
      onReject={handleReject}
      accept='.txt'
      maxFiles={3}
      maxSize={1024}
      name='notes'
      data-testid='file-input'
      className={root}
    >
      <FileInputHiddenInput />
      <FileInputDropzone className={zone}>
        <Share size='md' />
        Drop .txt files or click
      </FileInputDropzone>
      <ul className={errors} data-testid='rejected'>
        {rejected.map(rejection => (
          <li key={fileKey(rejection.file)} className={error}>
            <OctagonAlert size='md' className={errorIcon} />
            {rejectionLine(rejection)}
          </li>
        ))}
      </ul>
      <ul className={list} data-testid='files'>
        {files.map(file => (
          <li key={fileKey(file)} className={row}>
            <span className={rowIcon}>
              <FileIcon size='md' />
            </span>
            <span className='flex min-w-0 flex-1 flex-col'>
              <span className={rowName}>{file.name}</span>
              <span className={rowDescription}>{formatFileSize(file.size)}</span>
            </span>
            <span className={rowActions}>
              <button
                type='button'
                value={file.name}
                aria-label={`Delete ${file.name}`}
                className={remove}
                onClick={handleRemove}
              >
                <X />
              </button>
            </span>
          </li>
        ))}
      </ul>
    </FileInputRoot>
  );
};

/** Click Select file and pick a file: its name shows below. Pick another and it replaces the first, since `maxFiles` is 1 by default. */
export const Trigger: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const handleValueChange = (next: File[]) => setFiles(next);
  return (
    <FileInputRoot
      value={files}
      onValueChange={handleValueChange}
      data-testid='file-input-trigger'
      className={root}
    >
      <FileInputHiddenInput />
      <FileInputTrigger className={trigger}>
        <Share />
        Select file
      </FileInputTrigger>
      <output className={note}>
        {files[0] ? `${files[0].name} (${formatFileSize(files[0].size)})` : 'No file'}
      </output>
    </FileInputRoot>
  );
};

/** Press Tab: focus skips the area. A click, a key or a drop does nothing, and the area draws in the disabled text color. */
export const Disabled: StoryFn<typeof meta> = () => (
  <FileInputRoot disabled data-testid='file-input' className={root}>
    <FileInputHiddenInput />
    <FileInputDropzone className={zone}>
      <Share size='md' />
      Uploads are off
    </FileInputDropzone>
  </FileInputRoot>
);

const composer = cn(
  zone,
  'data-drag-accept:border-border-success data-drag-reject:border-border-danger',
);
const chip = cn(
  row,
  'outline-none focus-visible:ring-3 focus-visible:ring-focus-primary items-center',
);

/** Copy a screenshot and paste it while the text area has focus: it joins the list below (a text paste stays text). Drag an image over the area: its border turns green; a PDF turns it red. Tab to the list: one stop, the arrows move between files, Backspace removes one and focus moves to the next. */
export const Attachments: StoryFn<typeof meta> = () => (
  <FileInputRoot
    maxFiles={5}
    accept='image/*'
    data-testid='file-input-attachments'
    className={root}
  >
    <FileInputHiddenInput />
    <FileInputDropzone pasteTarget='#attachments-prompt' className={composer}>
      <Share size='md' />
      Drop images, or paste them into the message
    </FileInputDropzone>
    <textarea
      id='attachments-prompt'
      aria-label='Message'
      placeholder='Write a message, paste a screenshot'
      className='min-h-64 rounded-8 border border-border-primary p-8 text-sm'
    />
    <FileInputList aria-label='Attachments' className={list}>
      <FileInputItem className={chip}>
        <FileIcon size='md' className={rowIcon} />
        <span className={rowName}>attachment</span>
        <FileInputItemRemove className={remove}>
          <X />
        </FileInputItemRemove>
      </FileInputItem>
    </FileInputList>
  </FileInputRoot>
);
