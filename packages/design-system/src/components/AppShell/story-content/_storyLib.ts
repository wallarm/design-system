import type { NavRailMode } from '../../NavRail';
import { findFirstLinkPath } from '../../RemoteShell';
import {
  aiHypervisorNavConfig,
  edgeNavConfig,
  infraDiscoveryNavConfig,
  securityTestingNavConfig,
  settingsNavConfig,
} from './_storyNavConfigs';

const KNOWN_PRODUCTS = [
  'home',
  'edge',
  'ai-hypervisor',
  'infra-discovery',
  'security-testing',
  'settings',
] as const;

export type Product = (typeof KNOWN_PRODUCTS)[number];

export const PRODUCT_CONFIGS: Record<Exclude<Product, 'home'>, { config: typeof edgeNavConfig }> = {
  edge: { config: edgeNavConfig },
  'ai-hypervisor': { config: aiHypervisorNavConfig },
  'infra-discovery': { config: infraDiscoveryNavConfig },
  'security-testing': { config: securityTestingNavConfig },
  settings: { config: settingsNavConfig },
};

export function deriveProduct(pathname: string): Product {
  const segment = pathname.split('/').filter(Boolean)[0];
  if (segment && (KNOWN_PRODUCTS as readonly string[]).includes(segment)) {
    return segment as Product;
  }
  return 'home';
}

/** Landing URL of a product: its first link, or `/home`. */
export function productLandingPath(product: Product): string {
  if (product === 'home') return '/home';
  const { config } = PRODUCT_CONFIGS[product];
  const firstPath = findFirstLinkPath(config.items) ?? '';
  return `/${product}/${firstPath}`;
}

export type SidebarMode = 'adaptive' | 'expanded' | 'collapsed' | 'compact';

/** Adaptive collapses the rail inside a product and expands it on Home; the other modes pin it. */
export const railModeFor = (mode: SidebarMode, onHome: boolean): NavRailMode => {
  if (mode === 'adaptive') return onHome ? 'expanded' : 'collapsed';
  return mode;
};
