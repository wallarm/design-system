// Do / Don't instances for the docs site (Country.guide.md). Not stories and not published.
import { VStack } from '../Stack';
import { Country } from './Country';
import { CountryFlag } from './CountryFlag';
import { CountryName } from './CountryName';

export const FlagWithName = () => (
  <VStack gap={8} align='start'>
    <Country code='NL' size='medium'>
      <CountryFlag />
      <CountryName />
    </Country>
    <Country code='LU' size='medium'>
      <CountryFlag />
      <CountryName />
    </Country>
  </VStack>
);

export const FlagAlone = () => (
  <VStack gap={8} align='start'>
    <Country code='NL' size='medium'>
      <CountryFlag />
    </Country>
    <Country code='LU' size='medium'>
      <CountryFlag />
    </Country>
  </VStack>
);
