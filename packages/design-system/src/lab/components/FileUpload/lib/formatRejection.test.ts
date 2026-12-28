// The lab messages are the DS ones, string for string: each kernel reason against the DS code it
// replaced (R208). The DS `lib/formatRejection.ts` is Ark-free, imported by file path.
import { describe, expect, it } from '@rstest/core';

import { formatRejection as dsFormatRejection } from '../../../../components/FileUpload/lib/formatRejection';
import type { FileUploadLimits } from '../../../../components/FileUpload/types';
import { formatRejection } from './formatRejection';

const limits: FileUploadLimits = {
  acceptList: ['.so', '.dylib'],
  maxFiles: 3,
  maxFileSize: 32 * 1024,
  minFileSize: 1024,
};

describe('formatRejection', () => {
  it.each([
    ['file-type', 'FILE_INVALID_TYPE'],
    ['file-too-large', 'FILE_TOO_LARGE'],
    ['file-too-small', 'FILE_TOO_SMALL'],
    ['too-many-files', 'TOO_MANY_FILES'],
    ['file-exists', 'FILE_EXISTS'],
    ['Bad header', 'Bad header'],
  ])('%s says what the DS says for %s', (reason, code) => {
    expect(formatRejection('policy.so', reason, limits, 48 * 1024)).toBe(
      dsFormatRejection('policy.so', code, limits, 48 * 1024),
    );
  });

  it('a missing size reads as 0, as the DS', () => {
    expect(formatRejection('a.so', 'file-too-large', limits)).toBe(
      dsFormatRejection('a.so', 'FILE_TOO_LARGE', limits),
    );
  });
});
