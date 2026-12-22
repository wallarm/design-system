import {
  aiHypervisorNavConfig,
  edgeNavConfig,
  infraDiscoveryNavConfig,
  securityTestingNavConfig,
  settingsNavConfig,
} from '../../../../components/AppShell/story-content/_storyNavConfigs';
import { findFirstLinkPath } from '../../RemoteShell';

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
