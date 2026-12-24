// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// `List`, `Item` and `ItemRemove` from UI SDK c0159a7b `packages/react/src/file-input.tsx`.

import { type ComponentProps, createContext, Fragment, type ReactNode, useContext } from 'react';

import { type FileRejection, formatFileSize } from '../../../behaviors/platform/files';
import { fileInput, fileKey } from '../../../primitives/fileInput/fileInputPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(fileInput, {
  root: 'div',
  'hidden-input': 'input',
  trigger: 'button',
  dropzone: 'div',
  list: 'ul',
  item: 'li',
  'item-name': 'span',
  'item-size': 'span',
  'item-remove': 'button',
  rejections: 'div',
});

/**
 * Unstyled FileInput parts on the behaviors kernel; published from `./react` as `FileInput<Part>`.
 * @stable
 */
export const { Root, HiddenInput, Trigger, Dropzone } = parts;
/**
 * `select(state, api)` of the enclosing FileInput Root (e.g. its `value`, `rejected`).
 * @stable
 */
export const useFileInputState = parts.useRoot;

const FileContext = createContext<File | null>(null);

function useItemFile(part: string, own: File | undefined) {
  const listed = useContext(FileContext);
  const file = own ?? listed;
  if (!file) throw new Error(`${part} must be inside <FileInputList>, or be given a file.`);
  return file;
}

/**
 * The files, as a list: its children render once for each file, so put an `Item` in it. A function
 * child gets the file, to show its name or size.
 * @experimental
 */
export function List({
  children,
  ...props
}: Omit<ComponentProps<typeof parts.List>, 'children'> & {
  children?: ReactNode | ((file: File) => ReactNode);
}) {
  const files = useFileInputState(state => state.value) ?? [];
  return (
    <parts.List {...props}>
      {files.map(file => (
        <FileContext.Provider key={fileKey(file)} value={file}>
          {typeof children === 'function' ? children(file) : children}
        </FileContext.Provider>
      ))}
    </parts.List>
  );
}

/**
 * One file, from its `List` or its `file` prop: one tab stop for the list, arrow keys between
 * items, Backspace or Delete removes it.
 * @experimental
 */
export function Item({
  file: own,
  ...props
}: Omit<ComponentProps<typeof parts.Item>, 'file' | 'value'> & { file?: File }) {
  const file = useItemFile('FileInputItem', own);
  return (
    <FileContext.Provider value={file}>
      <parts.Item {...props} file={file} value={fileKey(file)} />
    </FileContext.Provider>
  );
}

/**
 * Removes its item's file, or the `file` it's given; named "Remove <file name>" unless named.
 * @experimental
 */
export function ItemRemove({
  file: own,
  ...props
}: Omit<ComponentProps<typeof parts.ItemRemove>, 'file' | 'value'> & { file?: File }) {
  const file = useItemFile('FileInputItemRemove', own);
  return <parts.ItemRemove {...props} file={file} />;
}

/**
 * Its item's file name, unless given children.
 * @experimental
 */
export function ItemName({ children, ...props }: ComponentProps<typeof parts.ItemName>) {
  const file = useItemFile('FileInputItemName', undefined);
  return <parts.ItemName {...props}>{children ?? file.name}</parts.ItemName>;
}

/**
 * Its item's file size, as `formatFileSize` writes it ("32 kB"), unless given children.
 * @experimental
 */
export function ItemSize({ children, ...props }: ComponentProps<typeof parts.ItemSize>) {
  const file = useItemFile('FileInputItemSize', undefined);
  return <parts.ItemSize {...props}>{children ?? formatFileSize(file.size)}</parts.ItemSize>;
}

/**
 * The files the last pick or drop rejected, as an alert: its function child renders once for
 * each, with the file and its reasons. Empty until something is rejected; the next accepted
 * file clears it.
 * @experimental
 */
export function Rejections({
  children,
  ...props
}: Omit<ComponentProps<typeof parts.Rejections>, 'children'> & {
  children: (rejection: FileRejection) => ReactNode;
}) {
  const rejected = useFileInputState(state => state.rejected) ?? [];
  return (
    <parts.Rejections {...props}>
      {rejected.map((rejection, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: each pick replaces the list whole, never reorders it.
        <Fragment key={index}>{children(rejection)}</Fragment>
      ))}
    </parts.Rejections>
  );
}
