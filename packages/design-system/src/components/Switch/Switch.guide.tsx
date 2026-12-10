// Do / Don't instances for the docs site (Switch.guide.md). Not stories and not published.
import { Button } from '../Button';
import { VStack } from '../Stack';
import { Switch } from './Switch';
import { SwitchControl } from './SwitchControl';
import { SwitchLabel } from './SwitchLabel';

export const AppliesAtOnce = () => (
  <Switch defaultChecked>
    <SwitchControl />
    <SwitchLabel>Email notifications</SwitchLabel>
  </Switch>
);

export const SwitchWithSave = () => (
  <VStack gap={12} align='start'>
    <Switch defaultChecked>
      <SwitchControl />
      <SwitchLabel>Email notifications</SwitchLabel>
    </Switch>
    <Button variant='primary' color='brand' size='small'>
      Save
    </Button>
  </VStack>
);
