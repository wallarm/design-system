// Do / Don't instances for the docs site (Breadcrumbs.guide.md). Not stories and not published.
import { Breadcrumbs } from './Breadcrumbs';
import { BreadcrumbsItem } from './BreadcrumbsItem';

export const DeepTrail = () => (
  <Breadcrumbs>
    <BreadcrumbsItem href='#api-security'>API security</BreadcrumbsItem>
    <BreadcrumbsItem href='#api-sessions'>API sessions</BreadcrumbsItem>
    <BreadcrumbsItem>Session details</BreadcrumbsItem>
  </Breadcrumbs>
);

export const SingleLevel = () => (
  <Breadcrumbs>
    <BreadcrumbsItem>Session details</BreadcrumbsItem>
  </Breadcrumbs>
);
