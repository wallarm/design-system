// Do / Don't instances for the docs site (ToggleButton.guide.md). Not stories and not published.
import { Pin } from '../../icons/Pin';
import { ToggleButton } from './ToggleButton';

export const StableLabel = () => (
  <ToggleButton variant='outline' color='brand' active>
    <Pin />
    Pin panel
  </ToggleButton>
);

export const FlippingLabel = () => (
  <ToggleButton variant='outline' color='brand' active>
    <Pin />
    Unpin panel
  </ToggleButton>
);
