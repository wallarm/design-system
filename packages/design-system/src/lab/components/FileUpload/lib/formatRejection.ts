import type { FileRejectionReason } from '@wallarm-org/behaviors';

import { formatFileSize } from '../../../../components/FileUpload/lib/formatFileSize';
import type { FileUploadLimits } from '../../../../components/FileUpload/types';

// components/FileUpload/lib/formatRejection.ts keyed by the kernel reasons (R208): the DS messages,
// verbatim.
const describe = (
  reason: FileRejectionReason,
  limits: FileUploadLimits,
  fileSize?: number,
): string => {
  switch (reason) {
    case 'file-type':
      return `Not a ${limits.acceptList.join(' / ')} file`;
    case 'file-too-large':
      return `Too large: ${formatFileSize(fileSize ?? 0)}; the limit is ${formatFileSize(limits.maxFileSize ?? 0)}`;
    case 'file-too-small':
      return `Too small: ${formatFileSize(fileSize ?? 0)}; the minimum is ${formatFileSize(limits.minFileSize ?? 0)}`;
    case 'too-many-files':
      return `Too many files; the limit is ${limits.maxFiles}`;
    case 'file-exists':
      return 'Already added';
    default:
      return reason;
  }
};

/** Default message for one (file, reason) pair: `{name} — {message}`. */
export const formatRejection = (
  fileName: string,
  reason: FileRejectionReason,
  limits: FileUploadLimits,
  fileSize?: number,
): string => `${fileName} — ${describe(reason, limits, fileSize)}`;
