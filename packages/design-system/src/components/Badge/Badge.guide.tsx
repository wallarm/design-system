// Do / Don't instances for the docs site (Badge.guide.md). Not stories and not published.
import { HStack } from '../Stack';
import { Badge } from './Badge';

export const ColorByMeaning = () => (
  <HStack>
    <Badge type='secondary' color='green'>
      Active
    </Badge>
    <Badge type='secondary' color='red'>
      Blocked
    </Badge>
    <Badge type='secondary' color='slate'>
      Draft
    </Badge>
  </HStack>
);

export const ColorByTaste = () => (
  <HStack>
    <Badge type='secondary' color='red'>
      Active
    </Badge>
    <Badge type='secondary' color='violet'>
      Blocked
    </Badge>
    <Badge type='secondary' color='green'>
      Draft
    </Badge>
  </HStack>
);
