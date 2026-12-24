import { createContext, useContext } from 'react';

import type { fileInput } from '@wallarm-org/behaviors';

import type { FileUploadLimits } from '../../../components/FileUpload/types';
import type { FileUploadRejection } from './FileUpload';

/** The kernel `fileInput` api (open, remove, setFiles, addFiles, clearRejected). */
export type FileInputApi = ReturnType<(typeof fileInput)['config']['api']>;

export interface FileUploadRootContextValue {
  /** The kernel file input api; `files` is its value. */
  api: FileInputApi;
  /** The accepted files (the kernel state's `value`; Ark's `acceptedFiles`). */
  files: File[];
  /** `maxFiles === 1`: a new pick replaces the file; the picker stays visible. */
  single: boolean;
  disabled: boolean;
  readOnly: boolean;
  /** Own `invalid` or Field `invalid` (rejections are tracked separately in `rejections`). */
  invalid: boolean;
  /** Some `FileUploadItem loading` is mounted — the picker is locked until it finishes. */
  locked: boolean;
  /** Pickers render nothing while read-only (a chosen file never hides them). */
  pickerHidden: boolean;
  /** Pickers render but are inert: disabled, locked, or multiple mode at `maxFiles`. */
  pickerBlocked: boolean;
  /** Native accept string. */
  accept: string | undefined;
  limits: FileUploadLimits;
  validate?: (file: File) => string[] | null;
  /** Rejections to display: the kernel's, minus single-mode `file-exists`, plus multi-mode Replace's. */
  rejections: FileUploadRejection[];
  /** Used by the multi-mode Replace, which validates outside the kernel: reports `picker`. */
  reportRejections: (rejections: FileUploadRejection[], event?: Event) => void;
  /** Clears the kernel's and the DS's rejections (on delete). */
  clearRejections: () => void;
  /** Sets the accepted files as given, reported and written to the hidden input. */
  commitFiles: (files: File[]) => void;
  /** Registers one loading row; returns the unregister cleanup. */
  registerLoading: () => () => void;
  /** Id of `FileUploadError`, for `aria-describedby` on the pickers. */
  errorId: string;
}

const FileUploadRootContext = createContext<FileUploadRootContextValue | null>(null);

export const FileUploadRootContextProvider = FileUploadRootContext.Provider;

/** Nullable — rows (`FileUploadItem*`) may render outside a `FileUpload` (stored-file lists). */
export const useFileUploadRootContext = (): FileUploadRootContextValue | null =>
  useContext(FileUploadRootContext);

export const useRequiredFileUploadRootContext = (part: string): FileUploadRootContextValue => {
  const context = useContext(FileUploadRootContext);
  if (!context) throw new Error(`${part} must be rendered inside <FileUpload>.`);
  return context;
};
