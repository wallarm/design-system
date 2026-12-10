// Do / Don't instances for the docs site (Attribute.guide.md). Not stories and not published.
import { Text } from '../Text';
import { Attribute } from './Attribute';
import { AttributeLabel } from './AttributeLabel';
import { AttributeValue } from './AttributeValue';

export const EmptyDash = () => (
  <Attribute isEmpty>
    <AttributeLabel>Owner</AttributeLabel>
    <AttributeValue />
  </Attribute>
);

export const EmptyWord = () => (
  <Attribute>
    <AttributeLabel>Owner</AttributeLabel>
    <AttributeValue>
      <Text size='sm'>N/A</Text>
    </AttributeValue>
  </Attribute>
);
