// Do / Don't instances for the docs site (ResponseCode.guide.md). Not stories and not published.
import { Badge } from '../Badge';
import { HStack } from '../Stack';
import { ResponseCode } from './ResponseCode';

export const ClassColor = () => (
  <HStack gap={8}>
    <ResponseCode code={403} />
    <Badge color='red' variant='dotted'>
      Blocked
    </Badge>
  </HStack>
);

export const OutcomeColor = () => (
  <HStack gap={8}>
    <Badge type='secondary' color='red' textVariant='code'>
      403
    </Badge>
    <Badge color='red' variant='dotted'>
      Blocked
    </Badge>
  </HStack>
);
