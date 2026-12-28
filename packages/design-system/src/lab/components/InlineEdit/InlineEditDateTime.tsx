import type { FC, ReactNode } from 'react';

import { Calendar } from '../Calendar';
import { useInlineEdit, useInlineEditSubmitMode } from './InlineEditContext';

export interface InlineEditDateTimeProps {
  /**
   * The prewired lab `Calendar` root (date and time: `showTime`, `closeOnSelect={false}`): the
   * draft and commit-on-close live here. `children` are ordinary lab `Calendar` parts
   * (`CalendarTrigger > DateInput`, `CalendarContent > CalendarBody > CalendarInputHeader >
   * CalendarGrids`). The draft is an ISO date-time (`'YYYY-MM-DDTHH:mm'`) or `null`; a grid pick
   * keeps the time. Use `InlineEditDate` for a day only.
   */
  children: ReactNode;
}

export const InlineEditDateTime: FC<InlineEditDateTimeProps> = ({ children }) => {
  const { value, setValue, submit } = useInlineEdit();
  useInlineEditSubmitMode('none');
  const handleValueChange = (next: string | null) => setValue(next);
  const handleOpenChange = (open: boolean) => {
    if (!open) submit();
  };

  return (
    <Calendar
      defaultOpen
      showTime
      closeOnSelect={false}
      value={typeof value === 'string' ? value : null}
      onValueChange={handleValueChange}
      onOpenChange={handleOpenChange}
    >
      {children}
    </Calendar>
  );
};

InlineEditDateTime.displayName = 'InlineEditDateTime';
