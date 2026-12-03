// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.

// File rules for a file input: which files to accept, and why the others were rejected. Pure, with
// no DOM. UI SDK's shape, with Zag's results (R73): a MIME type guessed from the extension, Zag's
// duplicate check, a batch past `maxFiles` rejected whole, and `validate` run on every file.

/**
 * Why a file was rejected: one of the kernel's reasons, or a string your `validate` returned.
 * `file-exists` is Zag's duplicate (the same name, size and type as a held or earlier file).
 * @stable
 */
export type FileRejectionReason =
  | 'file-type'
  | 'file-too-large'
  | 'file-too-small'
  | 'too-many-files'
  | 'file-exists'
  | (string & {});

/**
 * A file that didn't pass, with every reason it failed.
 * @stable
 */
export interface FileRejection {
  file: File;
  reasons: FileRejectionReason[];
}

/** @experimental */
export interface FileRules {
  /** MIME types (`image/png`), wildcards (`image/*`) and extensions (`.pdf`), comma-separated or a list. */
  accept?: string | string[];
  /** The most files held at a time. Default 1: a new file replaces the held one. */
  maxFiles?: number;
  /** The largest size accepted, in bytes. */
  maxSize?: number;
  /** The smallest size accepted, in bytes. */
  minSize?: number;
  /** Your own check: the reasons to reject the file, or nothing. Runs on every file, as Zag's. */
  validate?: (file: File) => string[] | null;
}

/**
 * The tokens of an `accept` list: trimmed and lowercased, without empty ones.
 * @experimental
 */
export function parseAccept(accept: string | string[] | undefined): string[] {
  if (!accept) return [];
  const list = typeof accept === 'string' ? accept.split(',') : accept.flatMap(t => t.split(','));
  return list.map(token => token.trim().toLowerCase()).filter(Boolean);
}

// The MIME type a file with no `type` is judged by, from its extension (Zag `getFileMimeType`).
// ponytail: the common types only; Zag's table has ~400 extensions. Add a row when a MIME accept
// meets a file the platform reports no type for.
const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  heic: 'image/heic',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
  zip: 'application/zip',
  wasm: 'application/wasm',
  mp4: 'video/mp4',
  mp3: 'audio/mpeg',
};

const baseType = (mime: string) => mime.replace(/\/.*$/, '');

/**
 * Whether a file matches an `accept` list (Zag `isValidFileType`). Extensions match the name;
 * MIME types match `file.type`, or the type guessed from the extension when it's empty.
 * `application/x-moz-file` (Firefox, mid-drag) always passes. No list accepts everything.
 * @stable
 */
export function acceptsFile(
  file: { name: string; type: string },
  accept: string | string[] | undefined,
): boolean {
  if (file.type === 'application/x-moz-file') return true;
  const tokens = parseAccept(accept);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const extension = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : '';
  const mime = (file.type || MIME_BY_EXTENSION[extension] || '').toLowerCase();
  return tokens.some(token => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return baseType(mime) === baseType(token);
    return mime === token;
  });
}

const sameFile = (a: File, b: File) => a.name === b.name && a.size === b.size && a.type === b.type;

/**
 * Splits `incoming` into the accepted files and the rejected ones, with every reason each failed,
 * in Zag's order: type, size, duplicate (of a `held` or an earlier incoming file), `validate`. With
 * `maxFiles` 1 (the default) one file may come and it replaces the held one; above it, a batch that
 * would hold more than `maxFiles` is rejected whole as `too-many-files` (Zag `isFilesWithinRange`).
 * @experimental
 */
export function validateFiles(
  incoming: File[],
  held: File[],
  rules: FileRules,
): { accepted: File[]; rejected: FileRejection[] } {
  const maxFiles = rules.maxFiles ?? 1;
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];
  for (const file of incoming) {
    const reasons: FileRejectionReason[] = [];
    if (!acceptsFile(file, rules.accept)) reasons.push('file-type');
    if (rules.maxSize !== undefined && file.size > rules.maxSize) reasons.push('file-too-large');
    else if (rules.minSize !== undefined && file.size < rules.minSize)
      reasons.push('file-too-small');
    if ([...held, ...accepted].some(other => sameFile(other, file))) reasons.push('file-exists');
    reasons.push(...(rules.validate?.(file) ?? []));
    if (reasons.length) rejected.push({ file, reasons });
    else accepted.push(file);
  }
  const single = maxFiles <= 1;
  const total = accepted.length + held.length;
  // Zag: one file at a time in single mode, and it may replace the held one.
  const fits = !(single && accepted.length > 1) && ((single && total === 2) || total <= maxFiles);
  if (fits) return { accepted, rejected };
  for (const file of accepted) rejected.push({ file, reasons: ['too-many-files'] });
  return { accepted: [], rejected };
}
