// The DS Banner on lab parts. The root, BannerContent, BannerControls and BannerIcon are the DS files
// re-exported (divs and an icon: no Ark, no role or keys for a behaviors primitive to own). The four
// parts that reached Ark are rebuilt on the lab twins: BannerClose (lab Button + Tooltip),
// BannerTitle and BannerDescription (lab OverflowTooltip), BannerLink (lab Link). They read the
// DS BannerContext and classes, so markup, classes and props stay the same.
export { Banner, type BannerProps, type BannerVariant } from '../../../components/Banner/Banner';
export {
  BannerContent,
  type BannerContentProps,
} from '../../../components/Banner/BannerContent';
export {
  BannerControls,
  type BannerControlsProps,
} from '../../../components/Banner/BannerControls';
export { BannerIcon, type BannerIconProps } from '../../../components/Banner/BannerIcon';
export { BannerClose, type BannerCloseProps } from './BannerClose';
export { BannerDescription, type BannerDescriptionProps } from './BannerDescription';
export { BannerLink, type BannerLinkProps } from './BannerLink';
export { BannerTitle, type BannerTitleProps } from './BannerTitle';
