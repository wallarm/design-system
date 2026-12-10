import { type FC, type FormEvent, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import type { FileUploadProps as DsFileUploadProps } from '../../../components/FileUpload';
import * as DsFileUploadStories from '../../../components/FileUpload/FileUpload.stories';
import { formatFileSize } from '../../../components/FileUpload/lib';
import { VStack } from '../../../components/Stack';
import { Download } from '../../../icons';
import { Field, FieldDescription, FieldError, FieldIndicator, FieldLabel } from '../Field';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadError,
  FileUploadItem,
  FileUploadItemAction,
  FileUploadItemDeleteTrigger,
  FileUploadItemGroup,
  FileUploadItemReplaceTrigger,
  type FileUploadProps,
  FileUploadTrigger,
} from './index';

const DESCRIPTION = [
  'The lab FileUpload (behaviors `fileInput` primitive: UI SDK mechanics, Zag results, R73) above, the DS `FileUpload` story (Ark) below, in the same state. Story args go to both halves.',
  'Same parts, props, `data-slot`s and test ids as DS, with the DS logic (upload lock, single-mode replace, page drop guard, multi-mode Replace, focus after Delete) as lab code. Rejections carry the kernel reasons (`file-type`, `file-too-large`, `file-too-small`, `too-many-files`, `file-exists`) and show the DS messages (R208); `checkFile` runs on the kernel `acceptsFile` (R74). Row tooltips are the lab Tooltip and the lab OverflowTooltip (R75). In a lab Field the hidden input is the control part (the label opens the picker), and the Dropzone is named by the `FieldLabel`.',
  'Ark / Zag / DS bugs not copied: a pick that is partly rejected stays whole in `input.files`, so a form submits the rejected files (U4; the lab rewrites the hidden input from the accepted list); the OverflowTooltip on a long name ignores the first hover (U7; the lab measures as the tooltip opens, so the first hover counts); the OverflowTooltip measures only its container (the lab checks the trigger and its descendants, as the DS `NestedElements` story promises).',
  'Deliberate differences: files compare by identity (an edited same-name file is a new file); the picker opens in the same task, not a later frame; a drop reads `dataTransfer.files`, not `webkitGetAsEntry`, so a dropped folder is not read (R73); the row tooltip triggers (the lab Tooltip’s) carry `type="button"`, so a row button never submits a form; UI SDK’s item roving, paste and change announcements are not built.',
].join(' ');

const MB = 1024 ** 2;
const sample = (name: string, size = 48 * 1024) => new File([new Uint8Array(size)], name);

// The DS stories' rows, as a render function (no wrapper component).
const renderRow = (file: File) => (
  <FileUploadItem file={file}>
    <FileUploadItemReplaceTrigger />
    <FileUploadItemDeleteTrigger />
  </FileUploadItem>
);
const renderDescribedRow = (file: File) => (
  <FileUploadItem file={file} description={`${formatFileSize(file.size)} · uploads when you save`}>
    <FileUploadItemReplaceTrigger />
    <FileUploadItemDeleteTrigger />
  </FileUploadItem>
);
const renderReadOnlyRow = (file: File) => (
  <FileUploadItem file={file}>
    <FileUploadItemReplaceTrigger />
    <FileUploadItemAction aria-label={`Download ${file.name}`}>
      <Download />
    </FileUploadItemAction>
    <FileUploadItemDeleteTrigger />
  </FileUploadItem>
);

const meta = {
  title: 'Behaviors/Components/FileUpload',
  component: FileUpload,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  // The DS story args.
  args: { maxFiles: 1, disabled: false, readOnly: false, invalid: false },
  argTypes: {
    value: { control: false },
    defaultValue: { control: false },
    onValueChange: { control: false },
    onFileReject: { control: false },
    validate: { control: false },
    ref: { control: false },
    maxFiles: { control: 'number' },
    maxFileSize: { control: 'number' },
    accept: { control: 'text' },
  },
} satisfies Meta<typeof FileUpload>;

export default meta;

type Story = StoryFn<FileUploadProps>;

// The DS stories, rendered as components next to the lab version, with the same args.
const DsStories = DsFileUploadStories as unknown as Record<
  Exclude<keyof typeof DsFileUploadStories, 'default'>,
  FC<DsFileUploadProps>
>;
// The lab args for the DS half (file-upload-api #1): `invalid` → `error`; the DS callbacks have
// other shapes.
const toDs = ({
  invalid,
  onValueChange: _change,
  onFileReject: _reject,
  ...rest
}: FileUploadProps): DsFileUploadProps => ({
  ...rest,
  ...(invalid === undefined ? {} : { error: invalid }),
});

const label = 'text-xs text-text-secondary mb-8';
// The DS meta's 360px decorator, on each half.
const half = 'w-360';

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args}>
        <FileUploadDropzone data-analytics-id='FILE_UPLOAD_DROPZONE' />
        <FileUploadError />
        <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.Basic {...toDs(args)} />
    </div>
  </VStack>
);

export const ButtonTrigger: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args}>
        <FileUploadTrigger />
        <FileUploadError />
        <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.ButtonTrigger {...toDs(args)} />
    </div>
  </VStack>
);

/** The lab Field: the label opens the picker and names the Dropzone. */
export const InField: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <Field required data-testid='field'>
        <FieldLabel>
          WASM module
          <FieldIndicator />
        </FieldLabel>
        <FieldDescription>
          Exports memory, spe_alloc, spe_free, spe_init, spe_on_phase · up to 32 MB
        </FieldDescription>
        <FileUpload data-testid='file-upload' accept='.wasm' maxFileSize={32 * MB} {...args}>
          <FileUploadDropzone>Choose a .wasm module or drop it here</FileUploadDropzone>
          <FileUploadError />
          <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
        </FileUpload>
      </Field>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.InField {...toDs(args)} />
    </div>
  </VStack>
);

export const Multiple: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload
        data-testid='file-upload'
        {...args}
        maxFiles={5}
        defaultValue={[sample('rules.lua'), sample('headers.lua')]}
      >
        <FileUploadDropzone />
        <FileUploadError />
        <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.Multiple {...toDs(args)} />
    </div>
  </VStack>
);

export const SingleFileChosen: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args} defaultValue={[sample('policy.wasm')]}>
        <FileUploadDropzone />
        <FileUploadError />
        <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.SingleFileChosen {...toDs(args)} />
    </div>
  </VStack>
);

export const WithDescription: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args} defaultValue={[sample('policy.wasm')]}>
        <FileUploadDropzone />
        <FileUploadItemGroup>{renderDescribedRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.WithDescription {...toDs(args)} />
    </div>
  </VStack>
);

/** A loading row locks the Dropzone, the Trigger and the Field label; its Delete stays enabled. */
export const Uploading: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload
        data-testid='file-upload'
        {...args}
        maxFiles={5}
        defaultValue={[sample('rules.lua')]}
      >
        <FileUploadDropzone />
        <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
        <FileUploadItemGroup>
          <FileUploadItem file={{ name: 'headers.lua' }} loading>
            <FileUploadItemDeleteTrigger />
          </FileUploadItem>
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.Uploading {...toDs(args)} />
    </div>
  </VStack>
);

/** A partly rejected pick leaves only the accepted files in the hidden input (U4, not copied). */
export const Validation: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args} accept='.so,.dylib' maxFileSize={32 * 1024}>
        <FileUploadDropzone />
        <FileUploadError />
        <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.Validation {...toDs(args)} />
    </div>
  </VStack>
);

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-16'>
        <FileUpload data-testid='file-upload' {...args} disabled>
          <FileUploadDropzone />
        </FileUpload>
        <FileUpload {...args} disabled defaultValue={[sample('policy.wasm')]}>
          <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
        </FileUpload>
      </div>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.Disabled {...toDs(args)} />
    </div>
  </VStack>
);

export const ReadOnly: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload
        data-testid='file-upload'
        {...args}
        readOnly
        defaultValue={[sample('policy.wasm')]}
      >
        <FileUploadDropzone />
        <FileUploadItemGroup>{renderReadOnlyRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.ReadOnly {...toDs(args)} />
    </div>
  </VStack>
);

export const StoredFile: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUploadItemGroup data-testid='stored'>
        <FileUploadItem
          file={{ name: 'policy.wasm', size: 48 * 1024 }}
          description='48 KB · attached'
        >
          <FileUploadItemAction aria-label='Download policy.wasm'>
            <Download />
          </FileUploadItemAction>
          <FileUploadItemDeleteTrigger aria-label='Detach artifact' />
        </FileUploadItem>
      </FileUploadItemGroup>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.StoredFile />
    </div>
  </VStack>
);

/** The first hover on the truncated name opens the full name (the DS one ignores it, U7). */
export const LongFileName: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload
        data-testid='file-upload'
        {...args}
        defaultValue={[
          sample('flow-policy-artifact-for-the-production-edge-cluster-eu-central-1.wasm'),
        ]}
      >
        <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
      </FileUpload>
    </div>
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DsStories.LongFileName {...toDs(args)} />
    </div>
  </VStack>
);

export const FormSubmission: Story = args => {
  const [submitted, setSubmitted] = useState<string>('');
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get('artifact');
    setSubmitted(
      file instanceof File && file.name ? `${file.name} (${formatFileSize(file.size)})` : 'nothing',
    );
  };
  const handleValueChange = () => setSubmitted('');

  return (
    <VStack gap={32}>
      <div data-testid='lab' className={half}>
        <p className={label}>Lab</p>
        <form onSubmit={handleSubmit} noValidate className='flex flex-col gap-12'>
          <Field required invalid={submitted === 'nothing'}>
            <FieldLabel>
              Artifact
              <FieldIndicator />
            </FieldLabel>
            <FileUpload
              data-testid='file-upload'
              name='artifact'
              {...args}
              onValueChange={handleValueChange}
            >
              <FileUploadTrigger />
              <FileUploadItemGroup>{renderRow}</FileUploadItemGroup>
            </FileUpload>
            {submitted === 'nothing' ? <FieldError>Attach a file</FieldError> : null}
          </Field>
          <Button type='submit' variant='outline' color='neutral' data-testid='submit'>
            Save
          </Button>
          {submitted && submitted !== 'nothing' ? (
            <p className='sb-annotation' data-testid='submitted'>
              Submitted: {submitted}
            </p>
          ) : null}
        </form>
      </div>
      <div data-testid='ds' className={half}>
        <p className={label}>DS</p>
        <DsStories.FormSubmission {...toDs(args)} />
      </div>
    </VStack>
  );
};
