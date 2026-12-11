// Do / Don't instances for the docs site (Copyable.guide.md). Not stories and not published.
import { Copy } from '../../../icons';
import { Button } from '../../Button';
import { Copyable } from '../Copyable';
import { CopyableIcon } from '../CopyableIcon';

export const ConfirmsInPlace = () => (
  <Copyable text='req_8f3a2c91d4' tooltip>
    <Button variant='ghost' color='neutral' size='small' aria-label='Copy request ID'>
      <CopyableIcon />
    </Button>
  </Copyable>
);

export const SilentCopy = () => (
  <Copyable text='req_8f3a2c91d4'>
    <Button variant='ghost' color='neutral' size='small' aria-label='Copy request ID'>
      <Copy />
    </Button>
  </Copyable>
);
