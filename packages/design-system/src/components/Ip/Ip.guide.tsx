// Do / Don't instances for the docs site (Ip.guide.md). Not stories and not published.
import { Badge } from '../Badge';
import { Ip } from './Ip';
import { IpAddress } from './IpAddress';
import { IpCountry } from './IpCountry';
import { IpProvider } from './IpProvider';

export const NeutralSource = () => (
  <Ip>
    <IpCountry code='DE' />
    <IpAddress>185.220.101.34</IpAddress>
    <IpProvider>Tor</IpProvider>
  </Ip>
);

export const AlarmingSource = () => (
  <Ip>
    <IpCountry code='DE' />
    <IpAddress>185.220.101.34</IpAddress>
    <Badge type='secondary' color='red'>
      Tor
    </Badge>
  </Ip>
);
