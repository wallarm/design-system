// Do / Don't instances for the docs site (DateRangeInput.guide.md). Not stories and not published.
import { CalendarDate } from '../../index';
import { DateInput } from '../DateInput';
import { VStack } from '../Stack';
import { DateRangeInput } from './DateRangeInput';

export const OneRangeField = () => (
  <DateRangeInput
    defaultValue={{ start: new CalendarDate(2026, 4, 1), end: new CalendarDate(2026, 4, 24) }}
  />
);

export const TwoDateFields = () => (
  <VStack gap={8}>
    <DateInput defaultValue={new CalendarDate(2026, 4, 1)} />
    <DateInput defaultValue={new CalendarDate(2026, 4, 24)} />
  </VStack>
);
