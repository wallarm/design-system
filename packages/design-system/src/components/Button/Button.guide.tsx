// Do / Don't instances for the docs site (Button.guide.md). Not stories and not published.
import { HStack } from '../Stack';
import { Button } from './Button';

export const OnePrimary = () => (
  <HStack>
    <Button variant='ghost' color='neutral'>
      Cancel
    </Button>
    <Button variant='primary' color='brand'>
      Save rule
    </Button>
  </HStack>
);

export const TwoPrimaries = () => (
  <HStack>
    <Button variant='primary' color='brand'>
      Cancel
    </Button>
    <Button variant='primary' color='brand'>
      Save rule
    </Button>
  </HStack>
);

export const DestructiveColor = () => (
  <HStack>
    <Button variant='ghost' color='neutral'>
      Cancel
    </Button>
    <Button variant='primary' color='destructive'>
      Delete API
    </Button>
  </HStack>
);

export const DestructiveAsBrand = () => (
  <HStack>
    <Button variant='ghost' color='neutral'>
      Cancel
    </Button>
    <Button variant='primary' color='brand'>
      Delete API
    </Button>
  </HStack>
);

export const SpecificLabel = () => (
  <Button variant='primary' color='brand'>
    Add rule
  </Button>
);

export const VagueLabel = () => (
  <Button variant='primary' color='brand'>
    Add New
  </Button>
);
