import type { FC, ReactNode } from 'react';

import { useTestId } from '../../../utils/testId';
import { Tabs, TabsList } from '../Tabs';

export type CodeSnippetTabsProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
};

/** components/CodeSnippet/CodeSnippetTabs on the lab Tabs: the same API, the indicator by data-slot. */
export const CodeSnippetTabs: FC<CodeSnippetTabsProps> = ({
  value,
  defaultValue,
  onValueChange,
  children,
}) => {
  const testId = useTestId('tabs');
  // The lab Tabs pass `details` too; this API keeps the DS's one argument.
  const handleValueChange = (next: string) => onValueChange?.(next);

  return (
    <Tabs
      size='small'
      variant='grayscale'
      value={value}
      defaultValue={defaultValue}
      onValueChange={handleValueChange}
      data-testid={testId}
    >
      <TabsList className='border-b-0 pr-0 pl-8 [&_[data-slot=tabs-indicator]]:bottom-0'>
        {children}
      </TabsList>
    </Tabs>
  );
};

CodeSnippetTabs.displayName = 'CodeSnippetTabs';
