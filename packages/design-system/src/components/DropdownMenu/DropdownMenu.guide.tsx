// Do / Don't instances for the docs site (DropdownMenu.guide.md). Not stories and not published.
import { Ellipsis } from '../../icons/Ellipsis';
import { Button } from '../Button';
import { HStack } from '../Stack';
import { DropdownMenu } from './DropdownMenu';
import { DropdownMenuContent } from './DropdownMenuContent';
import { DropdownMenuItem } from './DropdownMenuItem';
import { DropdownMenuSeparator } from './DropdownMenuSeparator';
import { DropdownMenuTrigger } from './DropdownMenuTrigger';

export const MainActionVisible = () => (
  <HStack>
    <Button variant='primary' color='brand'>
      Add rule
    </Button>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' color='neutral' aria-label='More actions'>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Import rules</DropdownMenuItem>
        <DropdownMenuItem>Export rules</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant='destructive'>Delete all rules</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </HStack>
);

export const MainActionHidden = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant='outline' color='neutral' aria-label='More actions'>
        <Ellipsis />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem>Add rule</DropdownMenuItem>
      <DropdownMenuItem>Import rules</DropdownMenuItem>
      <DropdownMenuItem>Export rules</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant='destructive'>Delete all rules</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
