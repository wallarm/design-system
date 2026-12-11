// Do / Don't instances for the docs site (Alert.guide.md). Not stories and not published.
import { Button } from '../Button';
import { Alert } from './Alert';
import { AlertContent } from './AlertContent';
import { AlertControls } from './AlertControls';
import { AlertIcon } from './AlertIcon';
import { AlertTitle } from './AlertTitle';

export const QuietAction = () => (
  <Alert color='warning'>
    <AlertIcon />
    <AlertContent>
      <AlertTitle>Node 4.8 is out of date</AlertTitle>
      <AlertControls>
        <Button variant='secondary' color='neutral' size='small'>
          Update node
        </Button>
      </AlertControls>
    </AlertContent>
  </Alert>
);

export const LoudAction = () => (
  <Alert color='warning'>
    <AlertIcon />
    <AlertContent>
      <AlertTitle>Node 4.8 is out of date</AlertTitle>
      <AlertControls>
        <Button variant='primary' color='brand' size='small'>
          Update node
        </Button>
      </AlertControls>
    </AlertContent>
  </Alert>
);
