import { acceptsFile } from '@wallarm-org/behaviors';
import type { FileUploadErrorCode } from '../../../components/FileUpload/types';

export interface FileCheckRules {
  acceptList: string[];
  maxFileSize?: number;
  minFileSize?: number;
  validate?: (file: File) => string[] | null;
}

/**
 * components/FileUpload/lib/checkFile.ts on the kernel rules (R74): the rules the file input
 * applies on pick and drop (type, size, custom), for the one path it does not run: replacing a
 * single file in multiple-file mode, which must keep the original when the replacement fails.
 */
export const checkFile = (file: File, rules: FileCheckRules): FileUploadErrorCode[] => {
  const errors: FileUploadErrorCode[] = [];
  // Zag's type check (`files.ts` `acceptsFile`): an empty `file.type` falls back to the MIME type
  // guessed from the extension, and `application/x-moz-file` passes, so Replace agrees with pick and drop.
  if (!acceptsFile(file, rules.acceptList)) errors.push('FILE_INVALID_TYPE');
  if (rules.maxFileSize !== undefined && file.size > rules.maxFileSize)
    errors.push('FILE_TOO_LARGE');
  if (rules.minFileSize !== undefined && file.size < rules.minFileSize)
    errors.push('FILE_TOO_SMALL');
  const custom = rules.validate?.(file);
  if (custom) errors.push(...custom);
  return errors;
};
