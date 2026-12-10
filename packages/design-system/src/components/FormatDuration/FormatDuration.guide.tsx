// Do / Don't instances for the docs site (FormatDuration.guide.md). Not stories and not published.
import { VStack } from '../Stack';
import { Text } from '../Text';
import { FormatDuration } from './FormatDuration';

export const FormattedDuration = () => (
  <VStack gap={8} align='start'>
    <FormatDuration value={5_423_000} />
    <FormatDuration value={133_000} />
    <FormatDuration value={45_000} />
  </VStack>
);

export const RawSeconds = () => (
  <VStack gap={8} align='start'>
    <Text size='sm'>5423 sec</Text>
    <Text size='sm'>133 sec</Text>
    <Text size='sm'>45 sec</Text>
  </VStack>
);
