import { acceptsFile, type FileRejectionReason } from '@wallarm-org/behaviors';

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
 * Returns the kernel reasons (R208).
 */
export const checkFile = (file: File, rules: FileCheckRules): FileRejectionReason[] => {
  const reasons: FileRejectionReason[] = [];
  // Zag's type check (`files.ts` `acceptsFile`): an empty `file.type` falls back to the MIME type
  // guessed from the extension, and `application/x-moz-file` passes, so Replace agrees with pick and drop.
  if (!acceptsFile(file, rules.acceptList)) reasons.push('file-type');
  if (rules.maxFileSize !== undefined && file.size > rules.maxFileSize) {
    reasons.push('file-too-large');
  }
  if (rules.minFileSize !== undefined && file.size < rules.minFileSize) {
    reasons.push('file-too-small');
  }
  const custom = rules.validate?.(file);
  if (custom) reasons.push(...custom);
  return reasons;
};
