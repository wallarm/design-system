// url=https://www.figma.com/design/VKb5gW46uSGw0rqrhZsbXT/WADS-Components?node-id=10720-7670
// source=https://github.com/wallarm/design-system/blob/main/packages/design-system/src/components/Command/Command.tsx
// component=Command
import figma from 'figma';

// Figma exposes only 'Property 1'=Default, so this is a static composition example
// and `figma.selectedInstance` is intentionally not read. Group order follows the
// Figma node (Recent, Jump to, Quick actions). `open`/`setOpen`/`setQuery` come from
// `useState` in the consumer.
const example = figma.code`<Command open={open} onOpenChange={setOpen} onQueryChange={setQuery}>
  <CommandContent>
    <CommandInput placeholder='Search products, features, and more…' />
    <CommandBody>
      <CommandGroup>
        <CommandGroupLabel>
          <Text size='xs' color='secondary' weight='medium'>
            Recent
          </Text>
        </CommandGroupLabel>
        <CommandItem onSelect={handleSelect}>
          <History className='!icon-md' />
          <Text size='sm'>Rules — Cloud WAF</Text>
          <span className='ml-auto'>
            <Text size='xs' color='secondary'>
              2m ago
            </Text>
          </span>
        </CommandItem>
      </CommandGroup>
      <CommandGroup>
        <CommandGroupLabel>
          <Text size='xs' color='secondary' weight='medium'>
            Jump to
          </Text>
        </CommandGroupLabel>
        <CommandItem onSelect={handleSelect}>
          <Search className='!icon-md' />
          <Text size='sm'>Scanner</Text>
          <ChevronRight className='text-text-tertiary ml-auto !icon-sm' />
        </CommandItem>
      </CommandGroup>
      <CommandGroup>
        <CommandGroupLabel>
          <Text size='xs' color='secondary' weight='medium'>
            Quick actions
          </Text>
        </CommandGroupLabel>
        <CommandItem onSelect={handleSelect}>
          <AgentGlyph agent='wally' size={20} />
          <Text size='sm'>Ask Wally</Text>
        </CommandItem>
        <CommandItem onSelect={handleSelect}>
          <Users className='!icon-md' />
          <Text size='sm'>Switch tenant</Text>
        </CommandItem>
        <CommandItem onSelect={handleSelect}>
          <Plus className='!icon-md' />
          <Text size='sm'>Create…</Text>
        </CommandItem>
      </CommandGroup>
    </CommandBody>
    <CommandFooter />
  </CommandContent>
</Command>`;

export default {
  id: 'command',
  example,
  imports: [
    "import { Command, CommandBody, CommandContent, CommandFooter, CommandGroup, CommandGroupLabel, CommandInput, CommandItem } from '@wallarm-org/design-system/Command';",
    "import { Text } from '@wallarm-org/design-system/Text';",
    "import { AgentGlyph } from '@wallarm-org/design-system/AgentGlyph';",
    "import { ChevronRight, History, Plus, Search, Users } from '@wallarm-org/design-system/icons';",
  ],
  metadata: { nestable: false },
};
