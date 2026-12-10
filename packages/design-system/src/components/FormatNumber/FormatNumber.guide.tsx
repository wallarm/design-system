// Do / Don't instances for the docs site (FormatNumber.guide.md). Not stories and not published.
import { VStack } from '../Stack';
import { Text } from '../Text';
import { FormatNumber } from './FormatNumber';

export const ShortNumbers = () => (
  <VStack gap={8} align='end'>
    <FormatNumber value={59_614_283} />
    <FormatNumber value={1_204_500} />
    <FormatNumber value={12_042} />
  </VStack>
);

export const RawNumbers = () => (
  <VStack gap={8} align='end'>
    <Text size='sm'>59614283</Text>
    <Text size='sm'>1204500</Text>
    <Text size='sm'>12042</Text>
  </VStack>
);
