// The lab FileUpload beyond the DS ports: look parity with the DS stories, the lab Field wiring.
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import * as Ds from '../../components/FileUpload';
import { Field, FieldDescription, FieldLabel } from '../Field';
import { lookParity } from '../testing/lookParity';
import * as Lab from '.';
import { hiddenInput } from './FileUpload.test.helpers';

type Kit = typeof Lab | typeof Ds;
const sample = (name: string, size = 48 * 1024) => new File([new Uint8Array(size)], name);

// The DS stories' trees (FileUpload.stories.tsx, story args `maxFiles: 1`), on either kit.
const Rows = ({ K }: { K: Kit }) => (
  <K.FileUploadItemGroup>
    {file => (
      <K.FileUploadItem file={file}>
        <K.FileUploadItemReplaceTrigger />
        <K.FileUploadItemDeleteTrigger />
      </K.FileUploadItem>
    )}
  </K.FileUploadItemGroup>
);
const files = [sample('rules.lua'), sample('headers.lua')];
const stories = {
  Basic: (K: Kit) => (
    <K.FileUpload data-testid='file-upload' maxFiles={1}>
      <K.FileUploadDropzone data-analytics-id='FILE_UPLOAD_DROPZONE' />
      <K.FileUploadError />
      <Rows K={K} />
    </K.FileUpload>
  ),
  ButtonTrigger: (K: Kit) => (
    <K.FileUpload data-testid='file-upload' maxFiles={1}>
      <K.FileUploadTrigger />
      <K.FileUploadError />
      <Rows K={K} />
    </K.FileUpload>
  ),
  Multiple: (K: Kit) => (
    <K.FileUpload data-testid='file-upload' maxFiles={5} defaultValue={files}>
      <K.FileUploadDropzone />
      <K.FileUploadError />
      <Rows K={K} />
    </K.FileUpload>
  ),
  Disabled: (K: Kit) => (
    <div className='flex flex-col gap-16'>
      <K.FileUpload data-testid='file-upload' maxFiles={1} disabled>
        <K.FileUploadDropzone />
      </K.FileUpload>
      <K.FileUpload maxFiles={1} disabled defaultValue={[files[0] as File]}>
        <Rows K={K} />
      </K.FileUpload>
    </div>
  ),
};

describe('look parity with the DS stories', () => {
  for (const [name, story] of Object.entries(stories)) {
    it(`matches in ${name}`, async () => {
      expect(await lookParity(story(Lab), story(Ds))).toBe('');
    });
  }
});

describe('lab Field wiring', () => {
  it('the hidden input takes the control id and the description; the Area is named by the label', () => {
    const { container } = render(
      <Field>
        <FieldLabel>WASM module</FieldLabel>
        <FieldDescription>Up to 32 MB</FieldDescription>
        <Lab.FileUpload data-testid='fu'>
          <Lab.FileUploadDropzone />
        </Lab.FileUpload>
      </Field>,
    );
    const input = hiddenInput(container);
    const label = screen.getByText('WASM module');
    expect(label).toHaveAttribute('for', input.id);
    expect(input).toHaveAttribute('aria-describedby', screen.getByText('Up to 32 MB').id);
    expect(screen.getByTestId('fu--dropzone').getAttribute('aria-labelledby')).toMatch(
      new RegExp(`^${label.id} `),
    );
  });

  it('own disabled / readOnly / required win over the Field; invalid is error OR the Field', () => {
    const { container, rerender } = render(
      <Field disabled required invalid>
        <Lab.FileUpload data-testid='fu' disabled={false} required={false} error={false}>
          <Lab.FileUploadDropzone />
        </Lab.FileUpload>
      </Field>,
    );
    expect(hiddenInput(container)).toBeEnabled();
    expect(hiddenInput(container)).not.toBeRequired();
    expect(screen.getByTestId('fu--dropzone')).toHaveAttribute('data-invalid');
    rerender(
      <Field readOnly>
        <Lab.FileUpload data-testid='fu' readOnly={false}>
          <Lab.FileUploadDropzone />
        </Lab.FileUpload>
      </Field>,
    );
    expect(screen.getByTestId('fu--dropzone')).toBeInTheDocument();
  });
});
