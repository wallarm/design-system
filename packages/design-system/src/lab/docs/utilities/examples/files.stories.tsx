import { type ChangeEvent, type DragEvent, useState } from 'react';

import {
  dragStatus,
  type FileRejection,
  formatFileSize,
  parseAccept,
  relativePath,
  validateFiles,
} from '@wallarm-org/behaviors';
import {
  FileInputDropzone,
  FileInputHiddenInput,
  FileInputRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { File as FileIcon, OctagonAlert, Share } from '../../../../icons';
import {
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fieldDescriptionClasses,
  fileDropzoneRecipe,
} from '../../../../recipes';

// The file rules on their own: a drop zone that judges a drag before the drop with dragStatus,
// and a folder pick checked by validateFiles with no primitive at all.

const meta = {
  title: 'Behaviors/Examples/Utilities/Files',
  component: FileInputRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FileInputRoot>;

export default meta;

// The DS FileUpload dropzone recipe, plus a look for a drag the zone would reject.
const column = 'flex w-360 min-w-0 flex-col gap-8';
const zone = cn(
  fileDropzoneRecipe(),
  'min-w-0',
  'data-[drag=reject]:border-border-strong-danger data-[drag=reject]:bg-states-danger-hover data-[drag=reject]:text-text-danger',
);
const tags = 'flex flex-wrap items-center gap-4';
const tag = badgeRecipe({
  variant: 'default',
  type: 'secondary',
  color: 'slate',
  muted: false,
  size: 'medium',
  textVariant: 'code',
  isIconOnly: false,
  isClickable: false,
});
const reasonTag = badgeRecipe({
  variant: 'default',
  type: 'secondary',
  color: 'red',
  muted: false,
  size: 'small',
  textVariant: 'code',
  isIconOnly: false,
  isClickable: false,
});
const list = 'flex w-full min-w-0 flex-col gap-8 empty:hidden';
const row = 'flex w-full min-w-0 items-start gap-8 rounded-12 bg-bg-primary px-10 py-8';
const rowIcon = 'mt-2 flex shrink-0 text-icon-secondary';
const rowDanger = 'mt-2 flex shrink-0 text-icon-danger';
const rowBody = 'flex min-w-0 flex-1 flex-col gap-4';
const rowName = 'block truncate text-sm text-text-primary';
const rowDescription = 'block truncate text-xs text-text-secondary';
const pickButton = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: false,
    hasNonTextEnd: false,
    fullWidth: false,
    loading: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'self-start has-focus-visible:ring-3 has-focus-visible:ring-focus-primary',
);

const fileKey = (file: File) => `${relativePath(file)}-${file.size}-${file.lastModified}`;

const accept = 'image/*,.pdf';
const maxFiles = 3;
const maxSize = 1_000_000;
const zoneText = { accept: 'Drop to add', reject: 'These files won’t be accepted' } as const;

/** Drag a PNG or a PDF over the area: it takes the brand color and says "Drop to add". Drag a text file, or four files, and it turns red and says "These files won’t be accepted" before you drop. Drop or pick an image, a PDF and a text file: the first two show with their sizes, the text file shows below with `file-type`. A file over 1 MB gets `file-too-large`. */
export const Basic: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [rejected, setRejected] = useState<FileRejection[]>([]);
  const [drag, setDrag] = useState<'accept' | 'reject'>();

  const handleValueChange = (next: File[]) => {
    setFiles(next);
    setRejected([]);
  };
  const handleReject = (next: FileRejection[]) => setRejected(next);
  // Only types and a count are readable before the drop.
  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    const items = Array.from(event.dataTransfer.items).filter(item => item.kind === 'file');
    setDrag(
      dragStatus(
        items.map(item => item.type),
        { accept, maxFiles: maxFiles - files.length },
      ),
    );
  };
  // A dragleave into the zone's own icon or text is still over the zone.
  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    const { relatedTarget } = event;
    if (!(relatedTarget instanceof Node && event.currentTarget.contains(relatedTarget))) {
      setDrag(undefined);
    }
  };
  const handleDrop = () => setDrag(undefined);

  return (
    <div data-testid='files-basic' className={column}>
      <span className={tags}>
        {parseAccept(accept).map(token => (
          <span key={token} className={tag}>
            {token}
          </span>
        ))}
        <span className={fieldDescriptionClasses}>
          up to {maxFiles}, {formatFileSize(maxSize)} each
        </span>
      </span>
      <FileInputRoot
        value={files}
        onValueChange={handleValueChange}
        onReject={handleReject}
        accept={accept}
        maxFiles={maxFiles}
        maxSize={maxSize}
        className={column}
      >
        <FileInputHiddenInput />
        <FileInputDropzone
          data-drag={drag}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={zone}
        >
          <Share size='md' />
          {drag ? zoneText[drag] : 'Drop images or PDFs, or click'}
        </FileInputDropzone>
        <ul className={list} aria-label='Accepted' data-testid='files-basic--accepted'>
          {files.map(file => (
            <li key={fileKey(file)} className={row}>
              <span className={rowIcon}>
                <FileIcon size='md' />
              </span>
              <span className={rowBody}>
                <span className={rowName}>{file.name}</span>
                <span className={rowDescription}>{formatFileSize(file.size)}</span>
              </span>
            </li>
          ))}
        </ul>
        <ul className={list} aria-label='Rejected' data-testid='files-basic--rejected'>
          {rejected.map(({ file, reasons }) => (
            <li key={fileKey(file)} className={row}>
              <span className={rowDanger}>
                <OctagonAlert size='md' />
              </span>
              <span className={rowBody}>
                <span className={rowName}>{file.name}</span>
                <span className={tags}>
                  {reasons.map(reason => (
                    <span key={reason} className={reasonTag}>
                      {reason}
                    </span>
                  ))}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </FileInputRoot>
    </div>
  );
};

const folderRules = {
  accept: '.md,.txt',
  maxFiles: 50,
  maxSize: 100_000,
  validate: (file: File) => (file.name.startsWith('.') ? ['hidden-file'] : null),
};
// `webkitdirectory` isn't in React's input props: it makes the picker choose a folder.
const folderInput = { webkitdirectory: '' };

/** Click Pick a folder and choose one with notes in it: each `.md` and `.txt` file shows with its path inside the folder. Other files show below with `file-type`, a dot file with `hidden-file`. Pick the same folder again: the files it took come back as `file-exists`. */
export const Folder: StoryFn<typeof meta> = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [rejected, setRejected] = useState<FileRejection[]>([]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const result = validateFiles(Array.from(event.target.files ?? []), files, folderRules);
    setFiles([...files, ...result.accepted]);
    setRejected(result.rejected);
    event.target.value = '';
  };

  return (
    <div data-testid='files-folder' className={column}>
      <label className={pickButton}>
        <input
          type='file'
          multiple
          {...folderInput}
          className='sr-only'
          onChange={handleChange}
          data-testid='files-folder--input'
        />
        <Share />
        Pick a folder
      </label>
      <ul className={list} aria-label='Accepted' data-testid='files-folder--accepted'>
        {files.map(file => (
          <li key={fileKey(file)} className={row}>
            <span className={rowIcon}>
              <FileIcon size='md' />
            </span>
            <span className={rowBody}>
              <span className={rowName}>{relativePath(file)}</span>
              <span className={rowDescription}>{formatFileSize(file.size)}</span>
            </span>
          </li>
        ))}
      </ul>
      <ul className={list} aria-label='Rejected' data-testid='files-folder--rejected'>
        {rejected.map(({ file, reasons }) => (
          <li key={fileKey(file)} className={row}>
            <span className={rowDanger}>
              <OctagonAlert size='md' />
            </span>
            <span className={rowBody}>
              <span className={rowName}>{relativePath(file)}</span>
              <span className={tags}>
                {reasons.map(reason => (
                  <span key={reason} className={reasonTag}>
                    {reason}
                  </span>
                ))}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
