import 'tw-animate-css';
import { DialogContent as Surface, PopoverContent } from '@wallarm-org/design-system';
import { DrawerContent } from '@wallarm-org/design-system/Drawer';
import * as DS from '@wallarm-org/design-system';

const DialogContent = (props) => <div {...props} />;
const view = <>
  <Surface className='fade-in-0 zoom-in-95' />
  <DrawerContent className={'slide-out-to-right-full'} />
  <DS.TooltipContent className={`animate-in`} />
  <PopoverContent className={custom} />
  <Surface {...props} />
  <Surface className='p-4' {...props} />
  <Surface {...props} className='motion-dialog' />
  <DialogContent className='fade-in-0' />
</>;
