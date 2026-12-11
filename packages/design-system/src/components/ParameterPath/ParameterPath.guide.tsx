// Do / Don't instances for the docs site (ParameterPath.guide.md). Not stories and not published.
import { ParameterPath } from './ParameterPath';

export const RequestLocation = () => (
  <ParameterPath method='POST' segments={['JSON', 'user', 'email']} attack />
);

export const UrlAsSegments = () => (
  <ParameterPath method='POST' segments={['api', 'v1', 'users']} attack />
);
