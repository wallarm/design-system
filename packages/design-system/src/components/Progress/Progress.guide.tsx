// Do / Don't instances for the docs site (Progress.guide.md). Not stories and not published.
import { VStack } from '../Stack';
import { Text } from '../Text';
import { Progress } from './Progress';

export const LabeledProgress = () => (
  <div className='w-280'>
    <VStack gap={8}>
      <Text size='sm'>Exporting attacks</Text>
      <Progress value={70} size='sm' showLabel />
    </VStack>
  </div>
);

export const BareProgress = () => (
  <div className='w-280'>
    <Progress value={70} size='sm' />
  </div>
);
