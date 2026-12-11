// Do / Don't instances for the docs site (Loader.guide.md). Not stories and not published.
import { Button } from '../Button';
import { HStack } from '../Stack';
import { Loader } from './Loader';

export const ButtonLoading = () => (
  <Button variant='primary' color='brand' loading>
    Save rule
  </Button>
);

export const LoaderBesideButton = () => (
  <HStack>
    <Button variant='primary' color='brand'>
      Save rule
    </Button>
    <Loader size='lg' />
  </HStack>
);
