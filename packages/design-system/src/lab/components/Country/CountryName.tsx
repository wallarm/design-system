import type { ComponentProps, FC } from 'react';

import { useCountryContext } from '../../../components/Country/CountryContext';
import { Text } from '../../../components/Text/Text';
import { useTestId } from '../../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';

/** The `<p>`'s props: the DS types them as a `<span>`'s, but the name renders a `<p>`. */
export type CountryNameProps = ComponentProps<'p'>;

/**
 * The name, truncated, with the lab OverflowTooltip behind it. The DS's API and look; the consumer
 * attributes, `className` and `ref` land on the `<p>` (the DS drops them).
 */
export const CountryName: FC<CountryNameProps> = ({ ref, ...props }) => {
  const testId = useTestId('name');
  const { code, size, countryData } = useCountryContext();
  const name = countryData?.name ?? code;

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger asChild>
        <Text size={size === 'small' ? 'xs' : 'sm'} lineClamp={1} truncate asChild>
          <p {...props} ref={ref} data-slot='country-name' data-testid={testId}>
            {name}
          </p>
        </Text>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{name}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

CountryName.displayName = 'CountryName';
