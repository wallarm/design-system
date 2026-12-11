// Do / Don't instances for the docs site (SearchInput.guide.md). Not stories and not published.
import { Input } from '../Input';
import { SearchInput } from './SearchInput';

export const SearchField = () => (
  <SearchInput defaultValue='login' placeholder='Search rules' aria-label='Search rules' />
);

export const PlainField = () => (
  <Input defaultValue='login' placeholder='Search rules' aria-label='Search rules' />
);
