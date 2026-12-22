// The lab FileUpload beyond the DS ports: look parity with the DS stories, the lab Field wiring.

import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type {
  ChangeDetails,
  ChangeSource,
  FileInputReason,
  FileRejectionReason,
} from '@wallarm-org/behaviors';
import * as Ds from '../../../components/FileUpload';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { Field, FieldDescription, FieldLabel } from '../Field';
import * as Lab from '.';
import { drop, hiddenInput, makeFile, pick } from './FileUpload.test.helpers';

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

  it('own disabled / readOnly / required win over the Field; invalid is own invalid OR the Field', () => {
    const { container, rerender } = render(
      <Field disabled required invalid>
        <Lab.FileUpload data-testid='fu' disabled={false} required={false} invalid={false}>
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

describe('file-upload-api', () => {
  it('pins the reason and details types', () => {
    const pins: true[] = [
      true satisfies Equals<Lab.FileUploadRejectionReason, FileRejectionReason>,
      true satisfies Equals<
        Lab.FileUploadRejection,
        { file: File; reasons: Lab.FileUploadRejectionReason[] }
      >,
      true satisfies Equals<
        Lab.FileUploadValueChangeReason,
        'picker' | 'drop' | 'remove-press' | 'reset'
      >,
      true satisfies Equals<
        Lab.FileUploadValueChangeReason,
        Exclude<FileInputReason, 'imperative' | 'paste'>
      >,
      true satisfies Equals<
        Lab.FileUploadValueChangeDetails,
        ChangeDetails<Lab.FileUploadValueChangeReason>
      >,
      true satisfies Equals<Lab.FileUploadFileRejectReason, 'picker' | 'drop'>,
      true satisfies Equals<
        Lab.FileUploadFileRejectDetails,
        { reason: Lab.FileUploadFileRejectReason; event?: Event; source: ChangeSource }
      >,
      true satisfies Equals<
        Lab.FileUploadProps['onFileReject'],
        | ((
            rejections: Lab.FileUploadRejection[],
            details: Lab.FileUploadFileRejectDetails,
          ) => void)
        | undefined
      >,
      true satisfies Equals<
        Lab.FileUploadProps['onValueChange'],
        ((files: File[], details: Lab.FileUploadValueChangeDetails) => void) | undefined
      >,
      true satisfies Equals<Lab.FileUploadProps['invalid'], boolean | undefined>,
      true satisfies Equals<Lab.FileUploadProps['form'], string | undefined>,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it("error, FileUploadErrorCode and the parts' `as` are gone", () => {
    // @ts-expect-error error → invalid
    const error = <Lab.FileUpload error />;
    // @ts-expect-error FileUploadErrorCode → FileUploadRejectionReason
    type GoneCode = import('./index').FileUploadErrorCode;
    const gone: GoneCode | undefined = undefined;
    const parts = [
      // @ts-expect-error as: one polymorphism prop per part (asChild stays)
      <Lab.FileUploadTrigger key='t' as='a' />,
      // @ts-expect-error as: one polymorphism prop per part (asChild stays)
      <Lab.FileUploadItemAction key='a' as='a' />,
      // @ts-expect-error as: one polymorphism prop per part (asChild stays)
      <Lab.FileUploadItemDeleteTrigger key='d' as='a' />,
      // @ts-expect-error as: one polymorphism prop per part (asChild stays)
      <Lab.FileUploadItemReplaceTrigger key='r' as='a' />,
    ];
    expect([error, gone, ...parts]).toHaveLength(6);
  });

  it('form reaches the hidden input', () => {
    const { container } = render(<Lab.FileUpload form='settings' />);
    expect(hiddenInput(container)).toHaveAttribute('form', 'settings');
  });

  it('onFileReject gets fresh notification details: the pick or drop and its event, no cancel', async () => {
    const onFileReject = rs.fn();
    const { container } = render(
      <Lab.FileUpload data-testid='fu' accept='.wasm' onFileReject={onFileReject}>
        <Lab.FileUploadDropzone />
      </Lab.FileUpload>,
    );
    pick(container, makeFile('bad.txt'));
    await waitFor(() => expect(onFileReject).toHaveBeenCalledTimes(1));
    const picked = onFileReject.mock.calls[0]?.[1];
    expect(Object.keys(picked).sort()).toEqual(['event', 'reason', 'source']);
    expect(picked.reason).toBe('picker');
    expect(picked.event).toBeInstanceOf(Event);
    drop(screen.getByTestId('fu--dropzone'), makeFile('bad.txt'));
    await waitFor(() => expect(onFileReject).toHaveBeenCalledTimes(2));
    expect(onFileReject.mock.calls[1]?.[1]).toEqual({
      reason: 'drop',
      event: expect.any(Event),
      source: 'programmatic',
    });
  });

  it('a rejected multi-mode Replace reports picker and the change event', async () => {
    const onFileReject = rs.fn();
    const { container } = render(
      <Lab.FileUpload data-testid='fu' maxFiles={3} accept='.wasm' onFileReject={onFileReject}>
        <Lab.FileUploadItemGroup>
          {file => (
            <Lab.FileUploadItem file={file}>
              <Lab.FileUploadItemReplaceTrigger />
            </Lab.FileUploadItem>
          )}
        </Lab.FileUploadItemGroup>
      </Lab.FileUpload>,
    );
    pick(container, makeFile('a.wasm'));
    await screen.findByTestId('fu--item');
    fireEvent.change(screen.getByTestId('fu--item-replace-input'), {
      target: { files: [makeFile('evil.txt')] },
    });
    const [rejections, details] = onFileReject.mock.lastCall ?? [];
    expect(rejections).toEqual([expect.objectContaining({ reasons: ['file-type'] })]);
    expect(Object.keys(details).sort()).toEqual(['event', 'reason', 'source']);
    expect(details.reason).toBe('picker');
    expect(details.event.type).toBe('change');
  });

  it('onValueChange gets the kernel details: cancel() keeps the files', async () => {
    const onValueChange = rs.fn((_files: File[], details: Lab.FileUploadValueChangeDetails) =>
      details.cancel(),
    );
    const { container } = render(
      <Lab.FileUpload data-testid='fu' onValueChange={onValueChange}>
        <Lab.FileUploadItemGroup>
          {file => <Lab.FileUploadItem file={file} />}
        </Lab.FileUploadItemGroup>
      </Lab.FileUpload>,
    );
    pick(container, makeFile('a.wasm'));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
    expect(onValueChange.mock.results[0]?.type).toBe('return');
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'picker', canceled: true });
    expect(screen.queryByTestId('fu--item')).toBeNull();
  });
});
