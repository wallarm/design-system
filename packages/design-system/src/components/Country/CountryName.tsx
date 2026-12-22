import type { ComponentProps, FC } from 'react';

import { mergeProps } from '@ark-ui/react';
import { useComposedRefs } from '@radix-ui/react-compose-refs';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import {
  OverflowTooltip,
  OverflowTooltipContent,
  OverflowTooltipTrigger,
} from '../OverflowTooltip';
import { Text } from '../Text';
import { useCountryContext } from './CountryContext';

export type CountryNameProps = ComponentProps<'span'> & TestableProps;

// Keep consumer attributes separate until Tooltip and Text have supplied their props.
const CountryNameLabel: FC<
  CountryNameProps & {
    consumerProps: CountryNameProps;
    'data-state'?: string;
    'data-part'?: string;
    'data-ownedby'?: string;
    'data-scope'?: string;
    'data-slot'?: string;
  }
> = ({ consumerProps, ref, className, ...internal }) => {
  const composedRef = useComposedRefs(ref, consumerProps.ref);
  return (
    <span
      {...mergeProps(consumerProps, internal)}
      ref={composedRef}
      id={internal.id}
      aria-describedby={internal['aria-describedby']}
      data-state={internal['data-state']}
      data-part={internal['data-part']}
      data-ownedby={internal['data-ownedby']}
      data-scope={internal['data-scope']}
      data-slot={internal['data-slot']}
      data-testid={consumerProps['data-testid'] ?? internal['data-testid']}
      className={cn(className, consumerProps.className)}
    />
  );
};
CountryNameLabel.displayName = 'CountryNameLabel';

export const CountryName: FC<CountryNameProps> = props => {
  const testId = useTestId('name');
  const { code, size, countryData } = useCountryContext();

  return (
    <OverflowTooltip>
      <OverflowTooltipTrigger asChild>
        <Text
          size={size === 'small' ? 'xs' : 'sm'}
          data-slot='country-name'
          data-testid={testId}
          lineClamp={1}
          truncate
          asChild
        >
          <CountryNameLabel consumerProps={props}>{countryData?.name ?? code}</CountryNameLabel>
        </Text>
      </OverflowTooltipTrigger>
      <OverflowTooltipContent>{countryData?.name ?? code}</OverflowTooltipContent>
    </OverflowTooltip>
  );
};

CountryName.displayName = 'CountryName';
