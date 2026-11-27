import {
  type ComponentPropsWithoutRef,
  type DragEvent,
  type FC,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefCallback,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { FileRejection, FileRejectionReason } from '@wallarm-org/behaviors';
import {
  FileInputHiddenInput,
  FileInputRoot,
  useFileInputState,
} from '@wallarm-org/behaviors/react';
import { fileUploadVariants } from '../../components/FileUpload/classes';
import { toAcceptList, toAcceptString } from '../../components/FileUpload/lib/accept';
import type {
  FileUploadErrorCode,
  FileUploadLimits,
  FileUploadRejection,
} from '../../components/FileUpload/types';
import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { useField, useFieldControl } from '../Field/FieldContext';
import {
  FileUploadRootContextProvider,
  type FileUploadRootContextValue,
} from './FileUploadContext';

export interface FileUploadProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue' | 'children'>,
    TestableProps {
  /** Controlled accepted files. */
  value?: File[];
  /** Uncontrolled initial files. */
  defaultValue?: File[];
  /** Every change to the accepted list — pick, drop, replace, delete (then `[]`). */
  onValueChange?: (files: File[]) => void;
  /** Files that failed validation (for consumers that also want a toast). */
  onFileReject?: (rejections: FileUploadRejection[]) => void;
  /** Extensions and/or MIME types: `'.so,.dylib'`, `'image/png'`, `['.lua']`. */
  accept?: string | string[];
  /** Default `1`: a new pick replaces the file, and the picker stays visible, with the chosen file shown below it. */
  maxFiles?: number;
  /** Bytes. Checked on pick, drop and replace. */
  maxFileSize?: number;
  /** Bytes. */
  minFileSize?: number;
  /** Custom rules; returned strings are shown verbatim as rejection messages. */
  validate?: (file: File) => string[] | null;
  /** Hidden input name — the files submit with a native form under it. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** Hides the picker, Delete and Replace; `FileUploadItemAction` (e.g. Download) stays. */
  readOnly?: boolean;
  /** Error state; also read from a wrapping lab `Field`. */
  error?: boolean;
  /** Default `true`. */
  allowDrop?: boolean;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

// R73: the kernel's rejection reasons as the DS codes; a custom `validate` string passes through.
const CODES: Record<string, FileUploadErrorCode> = {
  'file-type': 'FILE_INVALID_TYPE',
  'file-too-large': 'FILE_TOO_LARGE',
  'file-too-small': 'FILE_TOO_SMALL',
  'too-many-files': 'TOO_MANY_FILES',
  'file-exists': 'FILE_EXISTS',
};
const toCode = (reason: FileRejectionReason): FileUploadErrorCode => CODES[reason] ?? reason;
const toRejections = (rejected: FileRejection[]): FileUploadRejection[] =>
  rejected.map(({ file, reasons }) => ({ file, errors: reasons.map(toCode) }));

/**
 * DS FileUpload on the behaviors `fileInput` primitive: pick with a drop Area
 * (`FileUploadDropzone`) or a button (`FileUploadTrigger`), check type and size before anything
 * is sent, and list the chosen files as `FileUploadItem` rows.
 *
 * Picking never uploads: files are held in `value` and in the hidden input (`name`) and go
 * with the form on save. The consumer owns the network — mark a row `loading` while it
 * uploads (that locks the picker) and compose `FileUploadItemAction` for Download.
 * Reads the lab `Field` (label, description, required, disabled, read-only, invalid).
 */
export const FileUpload: FC<FileUploadProps> = ({
  value,
  defaultValue,
  onValueChange,
  onFileReject,
  accept,
  maxFiles = 1,
  maxFileSize,
  minFileSize,
  validate,
  name,
  required,
  disabled,
  readOnly,
  error = false,
  allowDrop = true,
  className,
  children,
  ref,
  onDragOver,
  onDrop,
  'data-testid': testIdProp,
  ...rest
}) => {
  const field = useField();
  const control = useFieldControl();
  // No own test id → keep the parent's (e.g. Field's) cascade instead of cutting it off.
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;

  const isDisabled = disabled ?? field?.disabled ?? false;
  const isReadOnly = readOnly ?? field?.readOnly ?? false;
  const isRequired = required ?? field?.required ?? false;
  const invalid = error || Boolean(field?.invalid);
  const single = maxFiles <= 1;
  const controlId = control?.attrs.id as string | undefined;

  const [loadingCount, setLoadingCount] = useState(0);
  const registerLoading = () => {
    setLoadingCount(count => count + 1);
    return () => setLoadingCount(count => count - 1);
  };
  const locked = loadingCount > 0;

  // Held-file count for turning drop off at `maxFiles` — needed BEFORE the Root runs, so it can't
  // come from its state. Kept from the change callback; `value` wins when controlled.
  const [heldCount, setHeldCount] = useState(defaultValue?.length ?? 0);
  const atLimit = !single && (value?.length ?? heldCount) >= maxFiles;
  const pickerBlocked = isDisabled || locked || atLimit;

  // Rejections from the multi-mode Replace, which validates outside the kernel.
  const [replaceRejections, setReplaceRejections] = useState<FileUploadRejection[]>([]);

  // Single mode: re-picking the identical file is a no-op, not an error.
  const visible = (rejections: FileUploadRejection[]) =>
    rejections
      .map(r => ({
        file: r.file,
        errors: single ? r.errors.filter(e => e !== 'FILE_EXISTS') : r.errors,
      }))
      .filter(r => r.errors.length > 0);

  const handleAccept = (files: File[]) => {
    setReplaceRejections([]);
    setHeldCount(files.length);
    onValueChange?.(files);
  };

  // The latest held files and api, for the reject callback the kernel calls (set by the provider).
  const linkRef = useRef<RootLink>(null);

  const handleReject = (rejected: FileRejection[]) => {
    const rejections = toRejections(rejected);
    // Single mode: the kernel rejects a re-pick that matches the held file by name, size and type
    // as FILE_EXISTS (Zag). When it is a newer version (edited, same byte count) take it; the very
    // same file (same `lastModified`) stays a silent no-op.
    const [only] = rejections;
    const current = linkRef.current;
    const held = current?.files[0];
    if (
      single &&
      rejections.length === 1 &&
      only &&
      held &&
      only.errors.length === 1 &&
      only.errors[0] === 'FILE_EXISTS' &&
      only.file.lastModified !== held.lastModified
    ) {
      current?.commitFiles([only.file]);
      return;
    }
    const shown = visible(rejections);
    if (shown.length) onFileReject?.(shown);
  };

  // A missed drop must not make the browser open the file and leave the form (zag's
  // `preventDocumentDrop`, but kept in sync with `allowDrop` / `disabled`).
  const guardPage = allowDrop && !isDisabled;
  useEffect(() => {
    if (!guardPage) return;
    const guard = (event: globalThis.DragEvent) => event.preventDefault();
    document.addEventListener('dragover', guard);
    document.addEventListener('drop', guard);
    return () => {
      document.removeEventListener('dragover', guard);
      document.removeEventListener('drop', guard);
    };
  }, [guardPage]);

  // Anything dragged inside the component that the Area didn't take (the Area is off, or the
  // drop is on a row) is swallowed: "no drop" cursor, and the browser never opens the file.
  // The accepting Area stops propagation itself, so it never gets here.
  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    onDragOver?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    try {
      event.dataTransfer.dropEffect = 'none';
    } catch {
      // Some browsers make dropEffect read-only outside dragover/dragenter.
    }
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    onDrop?.(event);
    event.preventDefault();
  };

  return (
    <FileInputRoot
      {...rest}
      ref={ref}
      accept={accept}
      maxFiles={maxFiles}
      maxSize={maxFileSize}
      minSize={minFileSize}
      validate={validate}
      name={name}
      required={isRequired}
      disabled={isDisabled}
      readOnly={isReadOnly}
      invalid={invalid}
      // Off while locked or full, so the kernel never enters `dragging` or accepts the drop.
      allowDrop={allowDrop && !locked && !atLimit}
      value={value}
      defaultValue={defaultValue}
      onValueChange={handleAccept}
      onReject={handleReject}
      // The hidden input takes the Field's id, so a FieldLabel click opens the picker.
      ids={controlId === undefined ? undefined : { 'hidden-input': () => controlId }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      // Only an OWN test id goes on the root — an inherited (Field) one would duplicate the Field's.
      data-testid={testIdProp}
      className={cn(fileUploadVariants(), className)}
    >
      <FileUploadProvider
        testId={testId}
        single={single}
        disabled={isDisabled}
        readOnly={isReadOnly}
        invalid={invalid}
        locked={locked}
        pickerBlocked={pickerBlocked}
        accept={accept}
        maxFiles={maxFiles}
        maxFileSize={maxFileSize}
        minFileSize={minFileSize}
        validate={validate}
        visible={visible}
        replaceRejections={replaceRejections}
        setReplaceRejections={setReplaceRejections}
        onFileReject={onFileReject}
        linkRef={linkRef}
        registerLoading={registerLoading}
        describedBy={control?.attrs['aria-describedby'] as string | undefined}
        controlRef={control?.ref}
      >
        {children}
      </FileUploadProvider>
    </FileInputRoot>
  );
};

FileUpload.displayName = 'FileUpload';

interface RootLink {
  files: File[];
  commitFiles: (files: File[]) => void;
}

interface FileUploadProviderProps {
  testId: string | undefined;
  single: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  locked: boolean;
  pickerBlocked: boolean;
  accept: string | string[] | undefined;
  maxFiles: number;
  maxFileSize: number | undefined;
  minFileSize: number | undefined;
  validate: ((file: File) => string[] | null) | undefined;
  visible: (rejections: FileUploadRejection[]) => FileUploadRejection[];
  replaceRejections: FileUploadRejection[];
  setReplaceRejections: (rejections: FileUploadRejection[]) => void;
  onFileReject: ((rejections: FileUploadRejection[]) => void) | undefined;
  linkRef: RefObject<RootLink | null>;
  registerLoading: () => () => void;
  describedBy: string | undefined;
  controlRef: RefCallback<HTMLElement> | undefined;
  children: ReactNode;
}

/** Inside the Root: reads its state and api, provides the DS root context, renders the hidden input. */
const FileUploadProvider: FC<FileUploadProviderProps> = ({
  testId,
  single,
  accept,
  maxFiles,
  maxFileSize,
  minFileSize,
  visible,
  replaceRejections,
  setReplaceRejections,
  onFileReject,
  linkRef,
  describedBy,
  controlRef,
  children,
  ...shared
}) => {
  const root = useFileInputState((state, api) => ({
    files: state.value,
    rejected: state.rejected,
    api,
  }));
  const errorId = useId();
  const api = root?.api;
  const files = root?.files ?? [];

  /**
   * Sets the files as given. The kernel compares files by identity, so an edited file with the
   * same name, size and type is reported and written to the hidden input like any other (zag
   * compares those three only and skips it: the DS re-reported it here).
   */
  const commitFiles = (next: File[]) => api?.setFiles(next, 'picker');
  useLayoutEffect(() => {
    linkRef.current = { files, commitFiles };
  });

  const reportRejections = (rejections: FileUploadRejection[]) => {
    setReplaceRejections(rejections);
    if (rejections.length) onFileReject?.(rejections);
  };

  const clearRejections = () => {
    api?.clearRejected();
    setReplaceRejections([]);
  };

  // Always inside the Root, which renders this.
  if (!root || !api) return null;
  const value: FileUploadRootContextValue = {
    ...shared,
    api,
    files,
    single,
    pickerHidden: shared.readOnly,
    accept: toAcceptString(accept),
    limits: {
      acceptList: toAcceptList(accept),
      maxFiles,
      maxFileSize,
      minFileSize,
    } satisfies FileUploadLimits,
    rejections: [...visible(toRejections(root.rejected)), ...replaceRejections],
    reportRejections,
    clearRejections,
    commitFiles,
    errorId,
  };

  return (
    <>
      <FileUploadRootContextProvider value={value}>
        <TestIdProvider value={testId}>{children}</TestIdProvider>
      </FileUploadRootContextProvider>
      {/* Always mounted: Replace and form submission need it even while the picker is hidden. */}
      <FileInputHiddenInput
        ref={controlRef}
        aria-describedby={describedBy}
        // A Field label (`for` = this input) and single-mode Replace reach the input directly;
        // cancel the click so no dialog opens while the picker is blocked.
        onClick={(event: MouseEvent<HTMLInputElement>) => {
          if (shared.pickerBlocked) event.preventDefault();
        }}
        data-testid={testId ? `${testId}--hidden-input` : undefined}
      />
    </>
  );
};
