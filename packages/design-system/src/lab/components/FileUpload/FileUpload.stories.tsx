import { type FormEvent, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../../../components/Button';
import * as DSField from '../../../components/Field';
import type { FileUploadProps as DsFileUploadProps } from '../../../components/FileUpload';
import { formatFileSize } from '../../../components/FileUpload/lib';
import { VStack } from '../../../components/Stack';
import { Download } from '../../../icons';
import * as DS from '../../../index';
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
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args}>
        <FileUploadDropzone data-analytics-id='FILE_UPLOAD_DROPZONE' />
        <FileUploadError />
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: Basic (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload data-testid='file-upload' {...toDs(args)}>
        <DS.FileUploadDropzone data-analytics-id='FILE_UPLOAD_DROPZONE' />
        <DS.FileUploadError />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

export const ButtonTrigger: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args}>
        <FileUploadTrigger />
        <FileUploadError />
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: ButtonTrigger (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload data-testid='file-upload' {...toDs(args)}>
        <DS.FileUploadTrigger />
        <DS.FileUploadError />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

/** The lab Field: the label opens the picker and names the Dropzone. */
export const InField: Story = args => (
  <DS.VStack gap={32}>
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
          <FileUploadItemGroup>
            {(file: File) => (
              <FileUploadItem file={file}>
                <FileUploadItemReplaceTrigger />
                <FileUploadItemDeleteTrigger />
              </FileUploadItem>
            )}
          </FileUploadItemGroup>
        </FileUpload>
      </Field>
    </div>
    {/* DS: InField (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.Field required data-testid='field'>
        <DS.FieldLabel>
          WASM module
          <DSField.FieldIndicator />
        </DS.FieldLabel>
        <DS.FieldDescription>
          Exports memory, spe_alloc, spe_free, spe_init, spe_on_phase · up to 32 MB
        </DS.FieldDescription>
        <DS.FileUpload
          data-testid='file-upload'
          accept='.wasm'
          maxFileSize={32 * MB}
          {...toDs(args)}
        >
          <DS.FileUploadDropzone>Choose a .wasm module or drop it here</DS.FileUploadDropzone>
          <DS.FileUploadError />
          <DS.FileUploadItemGroup>
            {file => (
              <DS.FileUploadItem file={file}>
                <DS.FileUploadItemReplaceTrigger />
                <DS.FileUploadItemDeleteTrigger />
              </DS.FileUploadItem>
            )}
          </DS.FileUploadItemGroup>
        </DS.FileUpload>
      </DS.Field>
    </div>
  </DS.VStack>
);

export const Multiple: Story = args => (
  <DS.VStack gap={32}>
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
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: Multiple (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload
        data-testid='file-upload'
        {...toDs(args)}
        maxFiles={5}
        defaultValue={[sample('rules.lua'), sample('headers.lua')]}
      >
        <DS.FileUploadDropzone />
        <DS.FileUploadError />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

export const SingleFileChosen: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args} defaultValue={[sample('policy.wasm')]}>
        <FileUploadDropzone />
        <FileUploadError />
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: SingleFileChosen (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload
        data-testid='file-upload'
        {...toDs(args)}
        defaultValue={[sample('policy.wasm')]}
      >
        <DS.FileUploadDropzone />
        <DS.FileUploadError />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

export const WithDescription: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args} defaultValue={[sample('policy.wasm')]}>
        <FileUploadDropzone />
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem
              file={file}
              description={`${formatFileSize(file.size)} · uploads when you save`}
            >
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: WithDescription (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload
        data-testid='file-upload'
        {...toDs(args)}
        defaultValue={[sample('policy.wasm')]}
      >
        <DS.FileUploadDropzone />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem
              file={file}
              description={`${formatFileSize(file.size)} · uploads when you save`}
            >
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

/** A loading row locks the Dropzone, the Trigger and the Field label; its Delete stays enabled. */
export const Uploading: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload
        data-testid='file-upload'
        {...args}
        maxFiles={5}
        defaultValue={[sample('rules.lua')]}
      >
        <FileUploadDropzone />
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
        <FileUploadItemGroup>
          <FileUploadItem file={{ name: 'headers.lua' }} loading>
            <FileUploadItemDeleteTrigger />
          </FileUploadItem>
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: Uploading (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload
        data-testid='file-upload'
        {...toDs(args)}
        maxFiles={5}
        defaultValue={[sample('rules.lua')]}
      >
        <DS.FileUploadDropzone />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
        <DS.FileUploadItemGroup>
          <DS.FileUploadItem file={{ name: 'headers.lua' }} loading>
            <DS.FileUploadItemDeleteTrigger />
          </DS.FileUploadItem>
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

/** A partly rejected pick leaves only the accepted files in the hidden input (U4, not copied). */
export const Validation: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload data-testid='file-upload' {...args} accept='.so,.dylib' maxFileSize={32 * 1024}>
        <FileUploadDropzone />
        <FileUploadError />
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: Validation (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload
        data-testid='file-upload'
        {...toDs(args)}
        accept='.so,.dylib'
        maxFileSize={32 * 1024}
      >
        <DS.FileUploadDropzone />
        <DS.FileUploadError />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

export const Disabled: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-16'>
        <FileUpload data-testid='file-upload' {...args} disabled>
          <FileUploadDropzone />
        </FileUpload>
        <FileUpload {...args} disabled defaultValue={[sample('policy.wasm')]}>
          <FileUploadItemGroup>
            {(file: File) => (
              <FileUploadItem file={file}>
                <FileUploadItemReplaceTrigger />
                <FileUploadItemDeleteTrigger />
              </FileUploadItem>
            )}
          </FileUploadItemGroup>
        </FileUpload>
      </div>
    </div>
    {/* DS: Disabled (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <div className='flex flex-col gap-16'>
        <DS.FileUpload data-testid='file-upload' {...toDs(args)} disabled>
          <DS.FileUploadDropzone />
        </DS.FileUpload>
        <DS.FileUpload {...toDs(args)} disabled defaultValue={[sample('policy.wasm')]}>
          <DS.FileUploadItemGroup>
            {file => (
              <DS.FileUploadItem file={file}>
                <DS.FileUploadItemReplaceTrigger />
                <DS.FileUploadItemDeleteTrigger />
              </DS.FileUploadItem>
            )}
          </DS.FileUploadItemGroup>
        </DS.FileUpload>
      </div>
    </div>
  </DS.VStack>
);

export const ReadOnly: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload
        data-testid='file-upload'
        {...args}
        readOnly
        defaultValue={[sample('policy.wasm')]}
      >
        <FileUploadDropzone />
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemAction aria-label={`Download ${file.name}`}>
                <Download />
              </FileUploadItemAction>
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: ReadOnly (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload
        data-testid='file-upload'
        {...toDs(args)}
        readOnly
        defaultValue={[sample('policy.wasm')]}
      >
        <DS.FileUploadDropzone />
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemAction aria-label={`Download ${file.name}`}>
                <Download />
              </DS.FileUploadItemAction>
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
);

export const StoredFile: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: StoredFile (from components/FileUpload/FileUpload.stories.tsx) */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUploadItemGroup data-testid='stored'>
        <DS.FileUploadItem
          file={{ name: 'policy.wasm', size: 48 * 1024 }}
          description='48 KB · attached'
        >
          <DS.FileUploadItemAction aria-label='Download policy.wasm'>
            <Download />
          </DS.FileUploadItemAction>
          <DS.FileUploadItemDeleteTrigger aria-label='Detach artifact' />
        </DS.FileUploadItem>
      </DS.FileUploadItemGroup>
    </div>
  </DS.VStack>
);

/** The first hover on the truncated name opens the full name (the DS one ignores it, U7). */
export const LongFileName: Story = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab' className={half}>
      <p className={label}>Lab</p>
      <FileUpload
        data-testid='file-upload'
        {...args}
        defaultValue={[
          sample('flow-policy-artifact-for-the-production-edge-cluster-eu-central-1.wasm'),
        ]}
      >
        <FileUploadItemGroup>
          {(file: File) => (
            <FileUploadItem file={file}>
              <FileUploadItemReplaceTrigger />
              <FileUploadItemDeleteTrigger />
            </FileUploadItem>
          )}
        </FileUploadItemGroup>
      </FileUpload>
    </div>
    {/* DS: LongFileName (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)} */}
    <div data-testid='ds' className={half}>
      <p className={label}>DS</p>
      <DS.FileUpload
        data-testid='file-upload'
        {...toDs(args)}
        defaultValue={[
          sample('flow-policy-artifact-for-the-production-edge-cluster-eu-central-1.wasm'),
        ]}
      >
        <DS.FileUploadItemGroup>
          {file => (
            <DS.FileUploadItem file={file}>
              <DS.FileUploadItemReplaceTrigger />
              <DS.FileUploadItemDeleteTrigger />
            </DS.FileUploadItem>
          )}
        </DS.FileUploadItemGroup>
      </DS.FileUpload>
    </div>
  </DS.VStack>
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
  // DS: FormSubmission (from components/FileUpload/FileUpload.stories.tsx) with {...toDs(args)}
  const [dsSubmitted, setDsSubmitted] = useState<string>('');
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get('artifact');
    setDsSubmitted(
      file instanceof File && file.name ? `${file.name} (${formatFileSize(file.size)})` : 'nothing',
    );
  };
  const onValueChange = () => setDsSubmitted('');

  return (
    <DS.VStack gap={32}>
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
              <FileUploadItemGroup>
                {(file: File) => (
                  <FileUploadItem file={file}>
                    <FileUploadItemReplaceTrigger />
                    <FileUploadItemDeleteTrigger />
                  </FileUploadItem>
                )}
              </FileUploadItemGroup>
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
        <form onSubmit={onSubmit} noValidate className='flex flex-col gap-12'>
          <DS.Field required invalid={dsSubmitted === 'nothing'}>
            <DS.FieldLabel>
              Artifact
              <DSField.FieldIndicator />
            </DS.FieldLabel>
            <DS.FileUpload
              data-testid='file-upload'
              name='artifact'
              {...toDs(args)}
              onValueChange={onValueChange}
            >
              <DS.FileUploadTrigger />
              <DS.FileUploadItemGroup>
                {file => (
                  <DS.FileUploadItem file={file}>
                    <DS.FileUploadItemReplaceTrigger />
                    <DS.FileUploadItemDeleteTrigger />
                  </DS.FileUploadItem>
                )}
              </DS.FileUploadItemGroup>
            </DS.FileUpload>
            {dsSubmitted === 'nothing' ? <DS.FieldError>Attach a file</DS.FieldError> : null}
          </DS.Field>
          <DS.Button type='submit' variant='outline' color='neutral' data-testid='submit'>
            Save
          </DS.Button>
          {dsSubmitted && dsSubmitted !== 'nothing' ? (
            <p className='sb-annotation' data-testid='submitted'>
              Submitted: {dsSubmitted}
            </p>
          ) : null}
        </form>
      </div>
    </DS.VStack>
  );
};
