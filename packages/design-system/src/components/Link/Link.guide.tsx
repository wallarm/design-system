// Do / Don't instances for the docs site (Link.guide.md). Not stories and not published.
import { Text } from '../Text';
import { Link } from './Link';

export const DescriptiveLink = () => (
  <Text size='sm' color='primary'>
    Read how endpoints are found in the{' '}
    <Link href='#' size='md'>
      API discovery guide
    </Link>
    .
  </Text>
);

export const ClickHereLink = () => (
  <Text size='sm' color='primary'>
    To read how endpoints are found,{' '}
    <Link href='#' size='md'>
      click here
    </Link>
    .
  </Text>
);
