// The DS story-content (components/AppShell/story-content), rebuilt on the lab twins: the same
// files with their imports moved to lab/<Name>. The data and the plain markup (nav configs, the
// home page, the logo) are the DS files, imported one by one: the DS index reaches Ark.

export { HomeContent } from '../../../../components/AppShell/story-content/_storyHomeContent';
export {
  aiHypervisorNavConfig,
  edgeNavConfig,
  infraDiscoveryNavConfig,
  securityTestingNavConfig,
  settingsNavConfig,
} from '../../../../components/AppShell/story-content/_storyNavConfigs';
export { WallarmLogo } from '../../../../components/AppShell/story-content/_storyWallarmLogo';
export { AccountDropdown, railModeFor, type SidebarMode } from './_storyAccountDropdown';
export { ConfigRemote, type ConfigRemoteProps, RemoteForProduct } from './_storyConfigRenderer';
export { HeaderActions } from './_storyHeaderActions';
export { deriveProduct, PRODUCT_CONFIGS, type Product, productLandingPath } from './_storyLib';
export { NavRailFooterContent } from './_storyNavRailFooter';
export { NotificationsInbox } from './_storyNotificationsInbox';
export { ProductNavItems } from './_storyProductNavItems';
export { QuickHelpDropdown } from './_storyQuickHelpDropdown';
export { RecentDropdown } from './_storyRecentDropdown';
export { StoryRouter, useStoryPathname, useStoryProductNavigation } from './_storyRouter';
