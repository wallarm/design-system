import { Badge } from '@wallarm-org/design-system';
export const Example = () => <><Badge {...props}>Active</Badge><Badge {...props} onClick={handleClick}>Active</Badge><Badge onClick={handleClick} {...props}>Active</Badge></>;
