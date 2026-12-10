import { useState } from 'react';
import {
  Button,
  SearchModal,
  SearchModalContent,
  SearchModalInput,
  SearchModalItem,
  type SearchModalProps,
  useSearchModalContext,
} from '@wallarm-org/design-system';

export const Palette = (props: Partial<SearchModalProps>) => {
  const [open, setOpen] = useState(false);
  return (
    <SearchModal open={open} onOpenChange={setOpen} {...props}>
      <SearchModalContent>
        <SearchModalInput placeholder='Search…' />
        <SearchModalItem onSelect={() => setOpen(false)}>
          <Button>Go</Button>
        </SearchModalItem>
      </SearchModalContent>
    </SearchModal>
  );
};

export const useQuery = () => useSearchModalContext().query;
export const parts = { SearchModal, Item: SearchModalItem };
export { SearchModalInput };
