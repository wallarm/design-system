// The DS Page, re-exported: a layout frame (header, title, actions, toolbar, content) with a host
// context and no Ark and no behavior, so the twin is the same code (1:1 by construction). Its
// stories' controls are the lab Button, SearchInput and SegmentedTabs.
export {
  Page,
  PageActions,
  type PageActionsProps,
  PageContent,
  type PageContentProps,
  PageDescription,
  type PageDescriptionProps,
  PageHeader,
  PageHeaderGroup,
  type PageHeaderGroupProps,
  type PageHeaderProps,
  type PageHostContextValue,
  PageHostProvider,
  type PageLayoutOptions,
  type PageProps,
  PageTitle,
  type PageTitleProps,
  PageToolbar,
  type PageToolbarProps,
  usePageHost,
} from '../../../components/Page';
