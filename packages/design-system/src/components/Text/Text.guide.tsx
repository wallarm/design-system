// Do / Don't instances for the docs site (Text.guide.md). Not stories and not published.
import { VStack } from '../Stack';
import { Text } from './Text';

export const QuietByColor = () => (
  <VStack gap={4}>
    <Text size='sm' weight='medium' color='primary'>
      Rate limit exceeded
    </Text>
    <Text size='sm' color='secondary'>
      Triggered 14 times in the last hour
    </Text>
  </VStack>
);

export const QuietBySize = () => (
  <VStack gap={4}>
    <Text size='sm' weight='medium' color='primary'>
      Rate limit exceeded
    </Text>
    <Text size='xs' color='primary'>
      Triggered 14 times in the last hour
    </Text>
  </VStack>
);
