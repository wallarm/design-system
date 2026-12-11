// Do / Don't instances for the docs site (NumericBadge.guide.md). Not stories and not published.
import { ListFilter } from '../../icons/ListFilter';
import { Button } from '../Button';
import { NumericBadge } from './NumericBadge';

export const CountOnButton = () => (
  <Button variant='outline' color='neutral'>
    <ListFilter />
    Filters
    <NumericBadge>3</NumericBadge>
  </Button>
);

export const WordOnButton = () => (
  <Button variant='outline' color='neutral'>
    <ListFilter />
    Filters
    <NumericBadge>Active</NumericBadge>
  </Button>
);
