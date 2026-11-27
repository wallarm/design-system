import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { FileRejection } from '@wallarm-org/behaviors';
import {
  FileInputDropzone,
  FileInputHiddenInput,
  FileInputRoot,
  FileInputTrigger,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/FileInput',
  component: FileInputRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled FileInput primitive on the behaviors kernel (ported from UI SDK, with Zag’s results, measured on the Ark FileUpload). The value is the accepted `File[]`; a visually hidden `input type=file` opens the picker and holds exactly the accepted files, so a form submits them (it is cleared on click, so the same file can be picked again). The dropzone is a `role=button`: a click, Enter or Space opens the picker (not from a control inside it), and a drop adds files with `data-dragging` while dragging. `accept`, `maxFiles` (default 1: a new pick replaces), `maxSize`, `minSize` and `validate` reject files with reasons (`file-type`, `file-too-large`, `file-too-small`, `too-many-files`, `file-exists`) through `onReject`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof FileInputRoot>;

export default meta;

const zoneClass =
  'flex h-96 w-320 items-center justify-center rounded-8 border border-dashed border-border-primary text-sm text-text-secondary cursor-pointer data-dragging:border-border-brand data-disabled:opacity-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const listClass = 'text-sm text-text-primary';

const fileLine = (file: File) => `${file.name} (${file.size} B)`;
const rejectionLine = (rejection: FileRejection) =>
  `${rejection.file.name}: ${rejection.reasons.join(', ')}`;

/** Up to three `.txt` files up to 1 KB, picked or dropped; rejections are listed with reasons. */
export const Basic: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [rejected, setRejected] = useState<FileRejection[]>([]);
  const handleValueChange = (next: File[]) => setFiles(next);
  const handleReject = (next: FileRejection[]) => setRejected(next);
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
      className='flex flex-col gap-8'
    >
      <FileInputHiddenInput />
      <FileInputDropzone className={zoneClass}>Drop .txt files or click</FileInputDropzone>
      <ul className={listClass} data-testid='files'>
        {files.map(file => (
          <li key={`${file.name}-${file.lastModified}`}>{fileLine(file)}</li>
        ))}
      </ul>
      <ul className='text-sm text-text-danger' data-testid='rejected'>
        {rejected.map(rejection => (
          <li key={rejection.file.name}>{rejectionLine(rejection)}</li>
        ))}
      </ul>
    </FileInputRoot>
  );
};

/** Single mode behind a trigger: a new pick replaces the held file. */
export const Trigger: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const handleValueChange = (next: File[]) => setFiles(next);
  return (
    <FileInputRoot
      value={files}
      onValueChange={handleValueChange}
      data-testid='file-input-trigger'
      className='flex flex-col gap-8'
    >
      <FileInputHiddenInput />
      <FileInputTrigger className='h-32 rounded-8 border border-border-primary px-12 text-sm'>
        Select file
      </FileInputTrigger>
      <output className={listClass}>{files[0] ? fileLine(files[0]) : 'No file'}</output>
    </FileInputRoot>
  );
};

export const Disabled: StoryFn<typeof meta> = () => (
  <FileInputRoot disabled data-testid='file-input' className='flex flex-col gap-8'>
    <FileInputHiddenInput />
    <FileInputDropzone className={zoneClass}>Uploads are off</FileInputDropzone>
  </FileInputRoot>
);
