// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// `List`, `Item` and `ItemRemove` from UI SDK c0159a7b `packages/react/src/file-input.tsx`.

import { type ComponentProps, createContext, type ReactNode, useContext } from 'react';
import { fileInput, fileKey } from '../../../primitives/fileInput/fileInputPrimitive';
import { createParts } from '../../createParts';

const parts = createParts(fileInput, {
  root: 'div',
  'hidden-input': 'input',
  trigger: 'button',
  dropzone: 'div',
  list: 'ul',
  item: 'li',
  'item-remove': 'button',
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
