import type { ComponentProps } from 'react';

import { inputHints } from '@wallarm-org/behaviors';
import { TokenInputEditor } from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { editorClasses } from './classes';

export type FilterBuilderEditorProps = ComponentProps<typeof TokenInputEditor>;

export function FilterBuilderEditor({ className, ...props }: FilterBuilderEditorProps) {
  return (
    <TokenInputEditor
      {...inputHints('search')}
      {...props}
      className={cn(editorClasses, className)}
    />
  );
}
