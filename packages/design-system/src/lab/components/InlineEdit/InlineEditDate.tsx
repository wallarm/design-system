import type { FC, ReactNode } from 'react';

import { Calendar } from '../Calendar';
import { useInlineEdit, useInlineEditSubmitMode } from './InlineEditContext';

export interface InlineEditDateProps {
  /**
   * The prewired lab `Calendar` root (day only: `closeOnSelect`): the draft and commit-on-close
   * live here. `children` are ordinary lab `Calendar` parts (`CalendarTrigger > DateInput`,
   * `CalendarContent > CalendarBody > CalendarGrids`). The draft is an ISO date (`'YYYY-MM-DD'`)
   * or `null`, the lab DateInput's own value, so a `DateInput` trigger takes it as is. Use
   * `InlineEditDateTime` for date and time.
   */
  children: ReactNode;
}

export const InlineEditDate: FC<InlineEditDateProps> = ({ children }) => {
  const { value, setValue, submit } = useInlineEdit();
  useInlineEditSubmitMode('none');
  const handleValueChange = (next: string | null) => setValue(next);
  const handleOpenChange = (open: boolean) => {
    if (!open) submit();
  };

  return (
    <Calendar
      defaultOpen
      closeOnSelect
      value={typeof value === 'string' ? value : null}
      onValueChange={handleValueChange}
      onOpenChange={handleOpenChange}
    >
      {children}
    </Calendar>
  );
};

InlineEditDate.displayName = 'InlineEditDate';
