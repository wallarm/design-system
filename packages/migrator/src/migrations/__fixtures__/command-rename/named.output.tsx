import { useState } from 'react';
import {
  Button,
  Command,
  CommandContent,
  CommandInput,
  CommandItem,
  type CommandProps,
  useCommandContext,
} from '@wallarm-org/design-system';

export const Palette = (props: Partial<CommandProps>) => {
  const [open, setOpen] = useState(false);
  return (
    <Command open={open} onOpenChange={setOpen} {...props}>
      <CommandContent>
        <CommandInput placeholder='Search…' />
        <CommandItem onSelect={() => setOpen(false)}>
          <Button>Go</Button>
        </CommandItem>
      </CommandContent>
    </Command>
  );
};

export const useQuery = () => useCommandContext().query;
export const parts = { SearchModal: Command, Item: CommandItem };
export { CommandInput as SearchModalInput };
