// Do / Don't instances for the docs site (List.guide.md). Not stories and not published.
import { List } from './List';
import { ListItem } from './ListItem';

export const NumberedSteps = () => (
  <List variant='ordered' marker='decimal'>
    <ListItem>Create an API token</ListItem>
    <ListItem>Install the node</ListItem>
    <ListItem>Send a test request</ListItem>
  </List>
);

export const NumberedFacts = () => (
  <List variant='ordered' marker='decimal'>
    <ListItem>Blocks SQL injection</ListItem>
    <ListItem>Works with Kubernetes</ListItem>
    <ListItem>Logs every request</ListItem>
  </List>
);
