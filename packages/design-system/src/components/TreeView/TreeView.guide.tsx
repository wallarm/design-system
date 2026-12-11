// Do / Don't instances for the docs site (TreeView.guide.md). Not stories and not published.
import { FileText } from '../../icons/FileText';
import { Folder } from '../../icons/Folder';
import { TreeView } from './TreeView';
import { TreeViewItem } from './TreeViewItem';

export const PathOpen = () => (
  <TreeView selectable defaultSelectedIds={['button']} className='w-240'>
    <TreeViewItem id='components' defaultOpen>
      <Folder />
      components
      <TreeViewItem id='button'>
        <FileText />
        Button.tsx
      </TreeViewItem>
      <TreeViewItem id='input'>
        <FileText />
        Input.tsx
      </TreeViewItem>
    </TreeViewItem>
    <TreeViewItem id='utils'>
      <Folder />
      utils
      <TreeViewItem id='cn'>
        <FileText />
        cn.ts
      </TreeViewItem>
    </TreeViewItem>
  </TreeView>
);

export const PathClosed = () => (
  <TreeView selectable defaultSelectedIds={['button']} className='w-240'>
    <TreeViewItem id='components'>
      <Folder />
      components
      <TreeViewItem id='button'>
        <FileText />
        Button.tsx
      </TreeViewItem>
      <TreeViewItem id='input'>
        <FileText />
        Input.tsx
      </TreeViewItem>
    </TreeViewItem>
    <TreeViewItem id='utils'>
      <Folder />
      utils
      <TreeViewItem id='cn'>
        <FileText />
        cn.ts
      </TreeViewItem>
    </TreeViewItem>
  </TreeView>
);
