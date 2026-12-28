import type { FC } from 'react';

import type { CountryCode } from '../../../components/Country/countries';
// The files, not the index: the index's CountryName reaches the Ark Tooltip.
import { Country } from '../../../components/Country/Country';
import { CountryFlag } from '../../../components/Country/CountryFlag';
import { useTestId } from '../../../utils/testId';

export interface IpCountryProps {
  code: CountryCode;
}

export const IpCountry: FC<IpCountryProps> = ({ code }) => {
  const testId = useTestId('country');

  return (
    <Country code={code} size='small' data-testid={testId}>
      <CountryFlag />
    </Country>
  );
};

IpCountry.displayName = 'IpCountry';
