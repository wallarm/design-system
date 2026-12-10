// Do / Don't instances for the docs site (DateInput.guide.md). Not stories and not published.
import { CalendarDate, CalendarDateTime, Time } from '../../index';
import { VStack } from '../Stack';
import { TimeInput } from '../TimeInput';
import { DateInput } from './DateInput';

export const DateWithTime = () => (
  <DateInput granularity='minute' defaultValue={new CalendarDateTime(2026, 4, 24, 14, 30)} />
);

export const DateAndTimeApart = () => (
  <VStack gap={8}>
    <DateInput defaultValue={new CalendarDate(2026, 4, 24)} />
    <TimeInput defaultValue={new Time(14, 30)} />
  </VStack>
);
