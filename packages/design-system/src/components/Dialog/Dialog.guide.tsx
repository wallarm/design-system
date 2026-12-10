// Do / Don't instances for the docs site (Dialog.guide.md). Not stories and not published.
import { Button } from '../Button';
import { DialogFooter } from './DialogFooter';
import { DialogFooterControls } from './DialogFooterControls';

export const NamedActions = () => (
  <DialogFooter>
    <DialogFooterControls>
      <Button variant='ghost' color='neutral'>
        Cancel
      </Button>
      <Button variant='primary' color='destructive'>
        Delete rule
      </Button>
    </DialogFooterControls>
  </DialogFooter>
);

export const YesNoActions = () => (
  <DialogFooter>
    <DialogFooterControls>
      <Button variant='ghost' color='neutral'>
        No
      </Button>
      <Button variant='primary' color='destructive'>
        Yes
      </Button>
    </DialogFooterControls>
  </DialogFooter>
);
