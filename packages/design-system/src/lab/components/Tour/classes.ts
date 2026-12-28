import {
  tourContentVariants as dsTourContentVariants,
  tourPositionerVariants as dsTourPositionerVariants,
  tourSpotlightVariants as dsTourSpotlightVariants,
} from '../../../components/Tour/classes';
import { cn } from '../../../utils/cn';

export {
  tourBodyVariants,
  tourFooterVariants,
  tourMediaVariants,
  tourProgressVariants,
} from '../../../components/Tour/classes';

/**
 * DS `z-50` on the spotlight, the positioner and the content, as the `--layer-index` formula: 50 at
 * the top level, above a lab Drawer or Dialog when opened over one (OB-M11). The content carries it
 * too because a tooltip step's positioner copies the content's z-index (`autoPosition`).
 */
export const TOUR_Z =
  'z-[calc(var(--drawer-positioner-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio)))]';

// The DS recipes with `z-50` swapped for TOUR_Z (tailwind-merge drops the DS z).

export const tourSpotlightVariants = (props: Parameters<typeof dsTourSpotlightVariants>[0]) =>
  cn(dsTourSpotlightVariants(props), TOUR_Z);

export const tourPositionerVariants = (props: Parameters<typeof dsTourPositionerVariants>[0]) =>
  cn(dsTourPositionerVariants(props), TOUR_Z);

export const tourContentVariants = (props: Parameters<typeof dsTourContentVariants>[0]) =>
  cn(dsTourContentVariants(props), TOUR_Z);
