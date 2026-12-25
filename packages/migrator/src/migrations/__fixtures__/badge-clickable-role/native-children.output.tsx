import { Badge } from '@wallarm-org/design-system';
export const Example = () => <><Badge asChild onClick={handleClick}><button>Active</button></Badge><Badge asChild onClick={handleClick}><a href='/'>Active</a></Badge><Badge asChild onClick={handleClick}><input /></Badge></>;
