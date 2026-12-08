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
  /**
   * Your own check: the reasons to reject the file, or nothing. Runs on every file, as Zag's.
   * `accepted` holds the files of the same choice or drop accepted before this one.
   */
  validate?: (file: File, batch: { accepted: readonly File[] }) => string[] | null;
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

// The MIME types common extensions arrive with, so a drag can be judged before names are readable
// (Windows reports CSV files as Excel files). A file with no `type` is judged by the first (Zag
// `getFileMimeType`).
// ponytail: the common types only; Zag's table has ~400 extensions. Add a row when a MIME accept
// meets a file the platform reports no type for.
const MIME_BY_EXTENSION: Record<string, string[]> = {
  pdf: ['application/pdf'],
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  gif: ['image/gif'],
  webp: ['image/webp'],
  svg: ['image/svg+xml'],
  heic: ['image/heic'],
  txt: ['text/plain'],
  md: ['text/markdown', 'text/x-markdown'],
  csv: ['text/csv', 'application/vnd.ms-excel'],
  json: ['application/json'],
  zip: ['application/zip', 'application/x-zip-compressed'],
  wasm: ['application/wasm'],
  mp4: ['video/mp4'],
  mp3: ['audio/mpeg'],
};

const baseType = (mime: string) => mime.replace(/\/.*$/, '');
const matchesType = (mime: string, token: string) =>
  token.endsWith('/*') ? baseType(mime) === baseType(token) : mime === token;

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
  const mime = (file.type || MIME_BY_EXTENSION[extension]?.[0] || '').toLowerCase();
  return tokens.some(token =>
    token.startsWith('.') ? name.endsWith(token) : matchesType(mime, token),
  );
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
    reasons.push(...(rules.validate?.(file, { accepted }) ?? []));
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

// Whether a dragged item's MIME type matches, before the drop. Names aren't readable during a drag,
// so an extension matches through the types it usually arrives with. It's `undefined` when only an
// extension we don't know could tell, or when the platform reports no type.
function acceptsType(type: string, tokens: string[]) {
  const mime = type.toLowerCase();
  if (!tokens.length || mime === 'application/x-moz-file') return true;
  if (!mime) return undefined;
  const typesOf = (token: string) => MIME_BY_EXTENSION[token.slice(1)];
  const matches = tokens.some(token =>
    token.startsWith('.') ? typesOf(token)?.includes(mime) : matchesType(mime, token),
  );
  if (matches) return true;
  return tokens.some(token => token.startsWith('.') && !typesOf(token)) ? undefined : false;
}

/**
 * Whether dragged items look acceptable, from what a drag exposes: their MIME types (the `type` of
 * each file in `event.dataTransfer.items`) and their count. `'reject'` when one has a type `accept`
 * rules out or there are more than `maxFiles` (default 1); otherwise `'accept'`, since names and
 * sizes are only known after the drop.
 * @experimental
 */
export function dragStatus(
  types: readonly string[],
  rules: Pick<FileRules, 'accept' | 'maxFiles'>,
): 'accept' | 'reject' {
  if (types.length > (rules.maxFiles ?? 1)) return 'reject';
  const tokens = parseAccept(rules.accept);
  return types.some(type => acceptsType(type, tokens) === false) ? 'reject' : 'accept';
}

const sizeUnits = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];

/**
 * A file size for people, in the locale: 1536 bytes reads "1.5 kB".
 * @experimental
 */
export function formatFileSize(bytes: number, locale?: string): string {
  let value = bytes;
  let unit = 0;
  while (Math.round(value) >= 1000 && unit < sizeUnits.length - 1) {
    value /= 1000;
    unit++;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: sizeUnits[unit],
    // The short form of a byte is the word in the singular, like "70 byte".
    unitDisplay: unit ? 'short' : 'long',
    maximumFractionDigits: value < 10 && unit > 0 ? 1 : 0,
  }).format(value);
}

/**
 * Where a file sat inside the folder it came from, like `"photos/2026/a.jpg"`, for files from an
 * input with `webkitdirectory`. Just the name otherwise.
 * @experimental
 */
export function relativePath(file: File): string {
  // Ours: no paths of dropped folders, since our file input doesn't read folders.
  return file.webkitRelativePath || file.name;
}

/**
 * The files a paste carries, like a screenshot. Empty for text. From UI SDK `file-drop.ts`
 * (c0159a7b).
 * @experimental
 */
export function pastedFiles(event: ClipboardEvent): File[] {
  const data = event.clipboardData;
  if (!data) return [];
  const files = Array.from(data.files ?? []);
  if (files.length) return files;
  return Array.from(data.items ?? [])
    .filter(item => item.kind === 'file')
    .map(item => item.getAsFile())
    .filter((file): file is File => !!file);
}

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLInputElement &&
    !/^(button|checkbox|radio|submit|reset|range|color|file|image)$/.test(target.type)) ||
  (target instanceof HTMLElement && target.isContentEditable);

// Markup that holds only an image, in the comments and wrappers a browser adds.
const wrappers = String.raw`(?:\s|<!--(?:[^-]|-(?!->))*-->|<\/?(?:html|head|body|meta)\b[^>]*>)*`;
const loneImage = new RegExp(`^${wrappers}<img\\b[^>]*>${wrappers}$`, 'i');

/**
 * Whether a paste into a text field is the text's: cells copied from a spreadsheet carry a
 * picture of themselves beside their text and HTML. A file copied in a file manager carries no
 * HTML, and a copied image no text but its URL. From UI SDK `file-drop.ts` (c0159a7b).
 * @experimental
 */
export function pastesText(event: ClipboardEvent): boolean {
  const data = event.clipboardData;
  if (!isTextField(event.target) || !data) return false;
  const text = data.getData('text/plain').trim();
  const html = data.getData('text/html').trim();
  if (!text || !html) return false;
  return !/^[a-z][\w+.-]*:\S+$/i.test(text) || !loneImage.test(html);
}
