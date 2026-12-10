// Do / Don't instances for the docs site (Banner.guide.md). Not stories and not published.
import { Banner } from './Banner';
import { BannerContent } from './BannerContent';
import { BannerIcon } from './BannerIcon';
import { BannerTitle } from './BannerTitle';

export const FittingVariant = () => (
  <Banner variant='warning'>
    <BannerIcon />
    <BannerContent>
      <BannerTitle>Subscription ends in 3 days</BannerTitle>
    </BannerContent>
  </Banner>
);

export const AlarmingVariant = () => (
  <Banner variant='destructive'>
    <BannerIcon />
    <BannerContent>
      <BannerTitle>Subscription ends in 3 days</BannerTitle>
    </BannerContent>
  </Banner>
);
