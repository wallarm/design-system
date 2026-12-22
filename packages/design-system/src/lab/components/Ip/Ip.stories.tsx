import type { ReactNode } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { Ip, IpAddress, IpCountry, IpList, IpPort, IpProvider } from './index';

const DESCRIPTION = [
  'The lab Ip (the address on the lab OverflowTooltip, the "+N" popovers on the lab Popover, the rest the DS parts) above, today’s `Ip` below, in the same state.',
  'Look and behavior are meant to be the same: a long address truncates with a tooltip, a vertical list folds behind "+N addresses", a horizontal one into a "+N" badge.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Ip',
  component: Ip,
  subcomponents: { IpAddress, IpCountry, IpList, IpPort, IpProvider },
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof Ip>;

export default meta;

type Story = StoryFn<typeof meta>;
const label = 'text-xs text-text-secondary mb-8';
/** Hover the IPv6 address: it truncates, and the lab OverflowTooltip shows it whole. */
export const Basic: Story = () => {
  // DS: Basic (from components/Ip/Ip.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='grid grid-cols-[auto_200px] items-center gap-x-12 gap-y-8'>
          <span className='sb-annotation text-right'>basic</span>
          <Ip>
            <IpAddress>8.8.8.8</IpAddress>
          </Ip>

          <span className='sb-annotation text-right'>with country flag</span>
          <Ip>
            <IpCountry code='US' />
            <IpAddress>1.1.1.1</IpAddress>
          </Ip>

          <span className='sb-annotation text-right'>with port</span>
          <Ip>
            <IpCountry code='DE' />
            <IpAddress>77.88.8.8</IpAddress>
            <IpPort>:8080</IpPort>
          </Ip>

          <span className='sb-annotation text-right'>with provider</span>
          <Ip>
            <IpCountry code='NL' />
            <IpAddress>20.33.0.0</IpAddress>
            <IpProvider>Azure</IpProvider>
          </Ip>

          <span className='sb-annotation text-right'>IPv6</span>
          <Ip>
            <IpCountry code='JP' />
            <IpAddress>2001:0db8:85a3:0000:0000:8a2e:0370:7334</IpAddress>
            <IpProvider>GCP</IpProvider>
          </Ip>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='grid grid-cols-[auto_200px] items-center gap-x-12 gap-y-8'>
          <span className='sb-annotation text-right'>basic</span>
          <DS.Ip>
            <DS.IpAddress>8.8.8.8</DS.IpAddress>
          </DS.Ip>
          <span className='sb-annotation text-right'>with country flag</span>
          <DS.Ip>
            <DS.IpCountry code='US' />
            <DS.IpAddress>1.1.1.1</DS.IpAddress>
          </DS.Ip>
          <span className='sb-annotation text-right'>with port</span>
          <DS.Ip>
            <DS.IpCountry code='DE' />
            <DS.IpAddress>77.88.8.8</DS.IpAddress>
            <DS.IpPort>:8080</DS.IpPort>
          </DS.Ip>
          <span className='sb-annotation text-right'>with provider</span>
          <DS.Ip>
            <DS.IpCountry code='NL' />
            <DS.IpAddress>20.33.0.0</DS.IpAddress>
            <DS.IpProvider>Azure</DS.IpProvider>
          </DS.Ip>
          <span className='sb-annotation text-right'>IPv6</span>
          <DS.Ip>
            <DS.IpCountry code='JP' />
            <DS.IpAddress>2001:0db8:85a3:0000:0000:8a2e:0370:7334</DS.IpAddress>
            <DS.IpProvider>GCP</DS.IpProvider>
          </DS.Ip>
        </div>
      </div>
    </VStack>
  );
};

/** Click the "+N" badge: the lab Popover lists the addresses that did not fit. */
export const HorizontalMultiple: Story = () => {
  // DS: HorizontalMultiple (from components/Ip/Ip.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[600px]'>
          <IpList type='horizontal' data-testid='horizontal-ips'>
            <Ip>
              <IpCountry code='ES' />
              <IpAddress>142.198.167.52</IpAddress>
              <IpProvider>Azure</IpProvider>
            </Ip>
            <Ip>
              <IpCountry code='US' />
              <IpAddress>34.74.73.20</IpAddress>
              <IpProvider>AWS</IpProvider>
            </Ip>
            <Ip>
              <IpCountry code='MY' />
              <IpAddress>34.74.73.21</IpAddress>
              <IpProvider>GCP</IpProvider>
            </Ip>
            <Ip>
              <IpCountry code='US' />
              <IpAddress>34.74.73.22</IpAddress>
              <IpProvider>AWS</IpProvider>
            </Ip>
            <Ip>
              <IpCountry code='MY' />
              <IpAddress>34.74.73.23</IpAddress>
              <IpProvider>GCP</IpProvider>
            </Ip>
            <Ip>
              <IpCountry code='DE' />
              <IpAddress>77.88.8.8</IpAddress>
            </Ip>
            <Ip>
              <IpCountry code='NL' />
              <IpAddress>20.33.0.0</IpAddress>
            </Ip>
            <Ip>
              <IpCountry code='JP' />
              <IpAddress>192.168.1.1</IpAddress>
            </Ip>
          </IpList>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ width: 600 }}>
          <DS.IpList type='horizontal' data-testid='horizontal-ips'>
            <DS.Ip>
              <DS.IpCountry code='ES' />
              <DS.IpAddress>142.198.167.52</DS.IpAddress>
              <DS.IpProvider>Azure</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='US' />
              <DS.IpAddress>34.74.73.20</DS.IpAddress>
              <DS.IpProvider>AWS</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='MY' />
              <DS.IpAddress>34.74.73.21</DS.IpAddress>
              <DS.IpProvider>GCP</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='US' />
              <DS.IpAddress>34.74.73.22</DS.IpAddress>
              <DS.IpProvider>AWS</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='MY' />
              <DS.IpAddress>34.74.73.23</DS.IpAddress>
              <DS.IpProvider>GCP</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='DE' />
              <DS.IpAddress>77.88.8.8</DS.IpAddress>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='NL' />
              <DS.IpAddress>20.33.0.0</DS.IpAddress>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='JP' />
              <DS.IpAddress>192.168.1.1</DS.IpAddress>
            </DS.Ip>
          </DS.IpList>
        </div>
      </div>
    </VStack>
  );
};

/** Click "+N addresses": the lab Popover lists the rest. */
export const VerticalMultiple: Story = () => {
  // DS: VerticalMultiple (from components/Ip/Ip.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={12}>
          <IpList>
            <Ip>
              <IpCountry code='US' />
              <IpAddress>8.8.8.8</IpAddress>
            </Ip>
            <Ip>
              <IpCountry code='AU' />
              <IpAddress>1.1.1.1</IpAddress>
            </Ip>
            <Ip>
              <IpCountry code='DE' />
              <IpAddress>77.88.8.8</IpAddress>
            </Ip>
          </IpList>
          <IpList>
            <Ip data-testid='ip'>
              <IpCountry code='NL' />
              <IpAddress>52.94.76.0</IpAddress>
            </Ip>
            <Ip data-testid='ip'>
              <IpCountry code='NL' />
              <IpAddress>20.33.0.0</IpAddress>
            </Ip>
            <Ip data-testid='ip'>
              <IpCountry code='AZ' />
              <IpAddress>35.190.0.0</IpAddress>
              <IpProvider>GCP</IpProvider>
            </Ip>
            <Ip data-testid='ip'>
              <IpCountry code='US' />
              <IpAddress>169.55.0.0</IpAddress>
              <IpProvider>IBM Cloud</IpProvider>
            </Ip>
            <Ip data-testid='ip'>
              <IpAddress>88.198.0.0</IpAddress>
              <IpPort>:8080</IpPort>
            </Ip>
          </IpList>
          <IpList>
            <Ip>
              <IpAddress>10.0.0.1</IpAddress>
              <IpPort>:8080</IpPort>
              <IpProvider>Tor</IpProvider>
            </Ip>
            <Ip>
              <IpAddress>10.0.0.2</IpAddress>
              <IpPort>:443</IpPort>
              <IpProvider>VPN</IpProvider>
            </Ip>
          </IpList>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={12}>
          <DS.IpList>
            <DS.Ip>
              <DS.IpCountry code='US' />
              <DS.IpAddress>8.8.8.8</DS.IpAddress>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='AU' />
              <DS.IpAddress>1.1.1.1</DS.IpAddress>
            </DS.Ip>
            <DS.Ip>
              <DS.IpCountry code='DE' />
              <DS.IpAddress>77.88.8.8</DS.IpAddress>
            </DS.Ip>
          </DS.IpList>
          <DS.IpList>
            <DS.Ip data-testid='ip'>
              <DS.IpCountry code='NL' />
              <DS.IpAddress>52.94.76.0</DS.IpAddress>
            </DS.Ip>
            <DS.Ip data-testid='ip'>
              <DS.IpCountry code='NL' />
              <DS.IpAddress>20.33.0.0</DS.IpAddress>
            </DS.Ip>
            <DS.Ip data-testid='ip'>
              <DS.IpCountry code='AZ' />
              <DS.IpAddress>35.190.0.0</DS.IpAddress>
              <DS.IpProvider>GCP</DS.IpProvider>
            </DS.Ip>
            <DS.Ip data-testid='ip'>
              <DS.IpCountry code='US' />
              <DS.IpAddress>169.55.0.0</DS.IpAddress>
              <DS.IpProvider>IBM Cloud</DS.IpProvider>
            </DS.Ip>
            <DS.Ip data-testid='ip'>
              <DS.IpAddress>88.198.0.0</DS.IpAddress>
              <DS.IpPort>:8080</DS.IpPort>
            </DS.Ip>
          </DS.IpList>
          <DS.IpList>
            <DS.Ip>
              <DS.IpAddress>10.0.0.1</DS.IpAddress>
              <DS.IpPort>:8080</DS.IpPort>
              <DS.IpProvider>Tor</DS.IpProvider>
            </DS.Ip>
            <DS.Ip>
              <DS.IpAddress>10.0.0.2</DS.IpAddress>
              <DS.IpPort>:443</DS.IpPort>
              <DS.IpProvider>VPN</DS.IpProvider>
            </DS.Ip>
          </DS.IpList>
        </DS.VStack>
      </div>
    </VStack>
  );
};
