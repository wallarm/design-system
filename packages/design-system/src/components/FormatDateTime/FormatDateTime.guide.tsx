// Do / Don't instances for the docs site (FormatDateTime.guide.md). Not stories and not published.
import { Text } from '../Text';
import { FormatDateTime } from './FormatDateTime';

export const FormattedMoment = () => (
  <FormatDateTime value='2025-02-11T14:32:07Z' format='datetime' layout='inline' />
);

export const RawTimestamp = () => <Text size='sm'>2025-02-11T14:32:07Z</Text>;
