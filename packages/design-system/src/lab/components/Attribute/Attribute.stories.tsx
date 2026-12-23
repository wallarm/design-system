import { type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { dateParts, monthNames, timeParts } from '@wallarm-org/behaviors';
import * as DSAttribute from '../../../components/Attribute';
import { Badge } from '../../../components/Badge';
import { Code } from '../../../components/Code';
import * as DSCodeSnippet from '../../../components/CodeSnippet';
import { DateFormatProvider } from '../../../components/DateFormatProvider';
import * as DSOverflowList from '../../../components/OverflowList';
import { VStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import { Text } from '../../../components/Text';
import { Calendar as CalendarIcon, ChevronDown, Clock, Copy, Filter } from '../../../icons';
import * as DS from '../../../index';
import { AgentItem, Avatar, AvatarContent, AvatarFallback, AvatarName } from '../Avatar';
import { Button } from '../Button';
import { CalendarBody, CalendarContent, CalendarGrids, CalendarTrigger } from '../Calendar';
import { InlineCodeSnippet } from '../CodeSnippet';
import { DateInput } from '../DateInput';
import { FormatDateTime } from '../FormatDateTime';
import {
  InlineEdit,
  type InlineEditContextValue,
  InlineEditControl,
  InlineEditDate,
  InlineEditError,
  InlineEditInput,
  InlineEditPreview,
  InlineEditPreviewIcon,
  InlineEditPreviewValue,
  InlineEditSelect,
  InlineEditTime,
} from '../InlineEdit';
import { Ip, IpAddress, IpCountry, IpList, IpProvider } from '../Ip';
import { Link } from '../Link';
import { OverflowList } from '../OverflowList';
import {
  SelectButton,
  SelectContent,
  type SelectDataItem,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import {
  Attribute,
  AttributeActions,
  AttributeActionsContent,
  AttributeActionsItem,
  AttributeActionsTarget,
  AttributeEmptyDescription,
  AttributeLabel,
  AttributeLabelDescription,
  AttributeLabelInfo,
  type AttributeProps,
  AttributeValue,
} from './index';

const DESCRIPTION = [
  'The lab Attribute (actions on the lab DropdownMenu, the label info on the lab Tooltip, the rest the DS parts) above, today’s `Attribute` below, in the same state.',
  'Look and behavior are meant to be the same: the value hosts an InlineEdit (text, select, date, time) or an actions menu with the same 7px pull and row height.',
  'The values are the lab twins too: `Ip` / `IpList` (lab Ip) and `InlineCodeSnippet` (lab CodeSnippet).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Attribute',
  component: Attribute,
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof Attribute>;

export default meta;

type Story = StoryFn<AttributeProps>;
const label = 'text-xs text-text-secondary mb-8';
const ATTACKS = ['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE', 'LFI', 'IDOR'];
const USERS = [
  'artem@acme.com',
  'uxd@acme.com',
  'ops@acme.com',
  'security@acme.com',
  'admin@acme.com',
];
const TAGS = ['production', 'us-east-1', 'critical', 'tier-1', 'public', 'monitored'];
const PAYLOAD = '{ "action": "login", "user_id": 42 }';

export const Default: Story = () => {
  // DS: Default (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px]'>
          <Attribute>
            <AttributeLabel>Request ID</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>abc-123-def-456</Text>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Request ID</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>abc-123-def-456</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const WithDescription: Story = () => {
  // DS: WithDescription (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px]'>
          <Attribute>
            <AttributeLabel>
              Created at
              <AttributeLabelDescription>
                The time when the request was first received
              </AttributeLabelDescription>
            </AttributeLabel>
            <AttributeValue>
              <Text size='sm'>April 9, 2026, 14:32</Text>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.Attribute>
            <DS.AttributeLabel>
              Created at
              <DS.AttributeLabelDescription>
                The time when the request was first received
              </DS.AttributeLabelDescription>
            </DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>April 9, 2026, 14:32</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

/** Hover or focus the info icon: the lab Tooltip opens. */
export const WithInfo: Story = () => {
  // DS: WithInfo (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <Attribute data-testid='info'>
            <AttributeLabel>
              Request ID
              <AttributeLabelInfo data-analytics-id='attr-info'>
                Unique identifier assigned to each incoming request
              </AttributeLabelInfo>
            </AttributeLabel>
            <AttributeValue>
              <Text size='sm'>abc-123-def-456</Text>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>
              <AttributeLabelInfo>
                Unique identifier assigned to each incoming request
              </AttributeLabelInfo>
              Request ID
            </AttributeLabel>
            <AttributeValue>
              <Text size='sm'>abc-123-def-456</Text>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <DS.Attribute>
            <DS.AttributeLabel>
              Request ID
              <DS.AttributeLabelInfo>
                Unique identifier assigned to each incoming request
              </DS.AttributeLabelInfo>
            </DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>abc-123-def-456</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>
              <DS.AttributeLabelInfo>
                Unique identifier assigned to each incoming request
              </DS.AttributeLabelInfo>
              Request ID
            </DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>abc-123-def-456</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const WithLink: Story = () => {
  // DS: WithLink (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px]'>
          <Attribute>
            <AttributeLabel>
              Source
              <Link href='#' size='md'>
                View docs
              </Link>
            </AttributeLabel>
            <AttributeValue>
              <Text size='sm'>API Gateway</Text>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.Attribute>
            <DS.AttributeLabel>
              Source
              <DS.Link href='#' size='md'>
                View docs
              </DS.Link>
            </DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>API Gateway</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const Empty: Story = () => {
  // DS: Empty (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <Attribute>
            <AttributeLabel>
              Region
              <AttributeLabelDescription>Manual composition</AttributeLabelDescription>
            </AttributeLabel>
            <AttributeValue />
          </Attribute>
          <Attribute isEmpty>
            <AttributeLabel>Region</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>This text is replaced by the em-dash placeholder</Text>
            </AttributeValue>
          </Attribute>
          <Attribute isEmpty>
            <AttributeLabel>
              Owner
              <AttributeEmptyDescription>Not yet assigned</AttributeEmptyDescription>
            </AttributeLabel>
            <AttributeValue />
          </Attribute>
          <Attribute isEmpty>
            <AttributeLabel>
              SSO provider
              <AttributeEmptyDescription>
                Not connected —{' '}
                <Link href='#' size='md'>
                  set up integration
                </Link>
              </AttributeEmptyDescription>
            </AttributeLabel>
            <AttributeValue />
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <DS.Attribute>
            <DS.AttributeLabel>
              Region
              <DS.AttributeLabelDescription>Manual composition</DS.AttributeLabelDescription>
            </DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
          <DS.Attribute isEmpty>
            <DS.AttributeLabel>Region</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>This text is replaced by the em-dash placeholder</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute isEmpty>
            <DS.AttributeLabel>
              Owner
              <DSAttribute.AttributeEmptyDescription>
                Not yet assigned
              </DSAttribute.AttributeEmptyDescription>
            </DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
          <DS.Attribute isEmpty>
            <DS.AttributeLabel>
              SSO provider
              <DSAttribute.AttributeEmptyDescription>
                Not connected —{' '}
                <DS.Link href='#' size='md'>
                  set up integration
                </DS.Link>
              </DSAttribute.AttributeEmptyDescription>
            </DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const Loading: Story = () => {
  // DS: Loading (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <Attribute loading>
            <AttributeLabel>Created at</AttributeLabel>
            <AttributeValue />
          </Attribute>
          <Attribute loading>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue />
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <DS.Attribute loading>
            <DS.AttributeLabel>Created at</DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
          <DS.Attribute loading>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const Composition: Story = () => {
  // DS: Composition (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='grid grid-cols-2 gap-x-8 gap-y-16 w-[874px]'>
          <Attribute>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue>
              <Badge color='red' variant='dotted'>
                Blocked
              </Badge>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>First seen</AttributeLabel>
            <AttributeValue>
              <FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Attack type</AttributeLabel>
            <AttributeValue>
              <OverflowList
                className='gap-4'
                items={ATTACKS}
                itemRenderer={item => <Tag key={item}>{item}</Tag>}
              />
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Sessions</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>3 sessions</Text>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Users</AttributeLabel>
            <AttributeValue>
              <OverflowList
                className='gap-4'
                items={USERS}
                itemRenderer={item => <Tag key={item}>{item}</Tag>}
              />
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>IPs</AttributeLabel>
            <AttributeValue>
              <IpList>
                <Ip>
                  <IpCountry code='US' />
                  <IpAddress>142.198.167.52</IpAddress>
                  <IpProvider>Azure</IpProvider>
                </Ip>
                <Ip>
                  <IpCountry code='US' />
                  <IpAddress>34.74.73.20</IpAddress>
                  <IpProvider>AWS</IpProvider>
                </Ip>
                <Ip>
                  <IpCountry code='DE' />
                  <IpAddress>34.74.73.20</IpAddress>
                  <IpProvider>GCP</IpProvider>
                </Ip>
                <Ip>
                  <IpCountry code='NL' />
                  <IpAddress>10.0.0.1</IpAddress>
                </Ip>
                <Ip>
                  <IpCountry code='JP' />
                  <IpAddress>192.168.1.1</IpAddress>
                </Ip>
              </IpList>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Source IP</AttributeLabel>
            <AttributeValue>
              <Ip>
                <IpCountry code='US' />
                <IpAddress>142.198.167.52</IpAddress>
                <IpProvider>Azure</IpProvider>
              </Ip>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Created at</AttributeLabel>
            <AttributeValue>
              <FormatDateTime value='2026-04-02T14:03:00Z' format='datetime' />
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Documentation</AttributeLabel>
            <AttributeValue>
              <Link href='#' size='md'>
                View full report
              </Link>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Payload (inline)</AttributeLabel>
            <AttributeValue>
              <InlineCodeSnippet code={PAYLOAD} size='sm' />
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Payload (code)</AttributeLabel>
            <AttributeValue>
              <Code size='s'>{PAYLOAD}</Code>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='grid grid-cols-2 gap-x-8 gap-y-16 w-[874px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Badge color='red' variant='dotted'>
                Blocked
              </DS.Badge>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>First seen</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Attack type</DS.AttributeLabel>
            <DS.AttributeValue>
              <DSOverflowList.OverflowList
                className='gap-4'
                items={[
                  'XSS',
                  'BOLA',
                  'SQL Injection',
                  'Scanner',
                  'CSRF',
                  'XXE',
                  'RCE',
                  'LFI',
                  'IDOR',
                ]}
                itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
              />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Sessions</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>3 sessions</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Users</DS.AttributeLabel>
            <DS.AttributeValue>
              <DSOverflowList.OverflowList
                className='gap-4'
                items={[
                  'artem@acme.com',
                  'uxd@acme.com',
                  'ops@acme.com',
                  'security@acme.com',
                  'admin@acme.com',
                ]}
                itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
              />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>IPs</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.IpList>
                <DS.Ip>
                  <DS.IpCountry code='US' />
                  <DS.IpAddress>142.198.167.52</DS.IpAddress>
                  <DS.IpProvider>Azure</DS.IpProvider>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='US' />
                  <DS.IpAddress>34.74.73.20</DS.IpAddress>
                  <DS.IpProvider>AWS</DS.IpProvider>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='DE' />
                  <DS.IpAddress>34.74.73.20</DS.IpAddress>
                  <DS.IpProvider>GCP</DS.IpProvider>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='NL' />
                  <DS.IpAddress>10.0.0.1</DS.IpAddress>
                </DS.Ip>
                <DS.Ip>
                  <DS.IpCountry code='JP' />
                  <DS.IpAddress>192.168.1.1</DS.IpAddress>
                </DS.Ip>
              </DS.IpList>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Source IP</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Ip>
                <DS.IpCountry code='US' />
                <DS.IpAddress>142.198.167.52</DS.IpAddress>
                <DS.IpProvider>Azure</DS.IpProvider>
              </DS.Ip>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Created at</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.FormatDateTime value='2026-04-02T14:03:00Z' format='datetime' />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Documentation</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Link href='#' size='md'>
                View full report
              </DS.Link>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Payload (inline)</DS.AttributeLabel>
            <DS.AttributeValue>
              <DSCodeSnippet.InlineCodeSnippet
                code='{ "action": "login", "user_id": 42 }'
                size='sm'
              />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Payload (code)</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Code size='s'>{'{ "action": "login", "user_id": 42 }'}</DS.Code>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};
/** Click a value: the lab DropdownMenu opens with its actions. */
export const WithActions: Story = () => {
  const handleInvestigate = () => {
    // story mock
  };
  const handleCopy = () => {
    // story mock
  };
  // DS: WithActions (from components/Attribute/Attribute.stories.tsx)
  const handleDsInvestigate = () => {
    // story mock
  };
  const handleDsCopy = () => {
    // story mock
  };

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='grid grid-cols-2 gap-x-8 gap-y-16 w-[874px]'>
          <Attribute>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <Badge color='red' variant='dotted'>
                    Blocked
                  </Badge>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>First seen</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Attack type</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <OverflowList
                    className='gap-4'
                    items={ATTACKS}
                    itemRenderer={item => <Tag key={item}>{item}</Tag>}
                  />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Sessions</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <Text size='sm'>3 sessions</Text>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Users</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <OverflowList
                    className='gap-4'
                    items={USERS}
                    itemRenderer={item => <Tag key={item}>{item}</Tag>}
                  />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>IPs</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <IpList>
                    <Ip>
                      <IpCountry code='US' />
                      <IpAddress>142.198.167.52</IpAddress>
                      <IpProvider>Azure</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='US' />
                      <IpAddress>34.74.73.20</IpAddress>
                      <IpProvider>AWS</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='DE' />
                      <IpAddress>34.74.73.20</IpAddress>
                      <IpProvider>GCP</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='NL' />
                      <IpAddress>10.0.0.1</IpAddress>
                    </Ip>
                    <Ip>
                      <IpCountry code='JP' />
                      <IpAddress>192.168.1.1</IpAddress>
                    </Ip>
                  </IpList>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Source IP</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <Ip>
                    <IpCountry code='US' />
                    <IpAddress>142.198.167.52</IpAddress>
                    <IpProvider>Azure</IpProvider>
                  </Ip>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Created at</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <FormatDateTime value='2026-04-02T14:03:00Z' format='datetime' />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Documentation</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <Link href='#' size='md'>
                    View full report
                  </Link>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Payload (inline)</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <InlineCodeSnippet code={PAYLOAD} size='sm' />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute>
            <AttributeLabel>Payload (code)</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <Code size='s'>{PAYLOAD}</Code>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='grid grid-cols-2 gap-x-8 gap-y-16 w-[874px]'>
          <DS.Attribute>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attribute-with-actions'>
                <DS.AttributeActionsTarget>
                  <DS.Badge color='red' variant='dotted'>
                    Blocked
                  </DS.Badge>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>First seen</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Attack type</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DSOverflowList.OverflowList
                    className='gap-4'
                    items={[
                      'XSS',
                      'BOLA',
                      'SQL Injection',
                      'Scanner',
                      'CSRF',
                      'XXE',
                      'RCE',
                      'LFI',
                      'IDOR',
                    ]}
                    itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
                  />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Sessions</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.Text size='sm'>3 sessions</DS.Text>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Users</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DSOverflowList.OverflowList
                    className='gap-4'
                    items={[
                      'artem@acme.com',
                      'uxd@acme.com',
                      'ops@acme.com',
                      'security@acme.com',
                      'admin@acme.com',
                    ]}
                    itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
                  />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>IPs</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.IpList>
                    <DS.Ip>
                      <DS.IpCountry code='US' />
                      <DS.IpAddress>142.198.167.52</DS.IpAddress>
                      <DS.IpProvider>Azure</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='US' />
                      <DS.IpAddress>34.74.73.20</DS.IpAddress>
                      <DS.IpProvider>AWS</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='DE' />
                      <DS.IpAddress>34.74.73.20</DS.IpAddress>
                      <DS.IpProvider>GCP</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='NL' />
                      <DS.IpAddress>10.0.0.1</DS.IpAddress>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='JP' />
                      <DS.IpAddress>192.168.1.1</DS.IpAddress>
                    </DS.Ip>
                  </DS.IpList>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Source IP</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.Ip>
                    <DS.IpCountry code='US' />
                    <DS.IpAddress>142.198.167.52</DS.IpAddress>
                    <DS.IpProvider>Azure</DS.IpProvider>
                  </DS.Ip>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Created at</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.FormatDateTime value='2026-04-02T14:03:00Z' format='datetime' />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Documentation</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.Link href='#' size='md'>
                    View full report
                  </DS.Link>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Payload (inline)</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DSCodeSnippet.InlineCodeSnippet
                    code='{ "action": "login", "user_id": 42 }'
                    size='sm'
                  />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute>
            <DS.AttributeLabel>Payload (code)</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.Code size='s'>{'{ "action": "login", "user_id": 42 }'}</DS.Code>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const Horizontal: Story = () => {
  // DS: Horizontal (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px]'>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue>
              <Badge color='red' variant='dotted'>
                Blocked
              </Badge>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px]'>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Badge color='red' variant='dotted'>
                Blocked
              </DS.Badge>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const HorizontalTruncation: Story = () => {
  // DS: HorizontalTruncation (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[500px] flex flex-col gap-8'>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={256}>Short</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>Fits in 256px label cell</Text>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={256}>
              This label text is much longer than 256 pixels and must be truncated
            </AttributeLabel>
            <AttributeValue>
              <Text size='sm'>Value</Text>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Users</AttributeLabel>
            <AttributeValue>
              <Text size='sm' truncate>
                {USERS.join(', ')}
              </Text>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[500px] flex flex-col gap-8'>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel width={256}>Short</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>Fits in 256px label cell</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel width={256}>
              This label text is much longer than 256 pixels and must be truncated
            </DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>Value</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Users</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm' truncate>
                artem@acme.com, uxd@acme.com, ops@acme.com, security@acme.com, admin@acme.com
              </DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const HorizontalComposition: Story = () => {
  // DS: HorizontalComposition (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='grid grid-cols-2 gap-x-8 gap-y-6 w-[874px]'>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue>
              <Badge color='red' variant='dotted'>
                Blocked
              </Badge>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>First seen</AttributeLabel>
            <AttributeValue>
              <FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Attack type</AttributeLabel>
            <AttributeValue>
              <OverflowList
                className='gap-4'
                items={ATTACKS}
                itemRenderer={item => <Tag key={item}>{item}</Tag>}
              />
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Last seen</AttributeLabel>
            <AttributeValue>
              <FormatDateTime value='2025-04-02T14:03:00Z' format='date' />
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Sessions</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>3 sessions</Text>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Users</AttributeLabel>
            <AttributeValue>
              <OverflowList
                className='gap-4'
                items={USERS}
                itemRenderer={item => <Tag key={item}>{item}</Tag>}
              />
            </AttributeValue>
          </Attribute>
          <div className='col-span-2'>
            <Attribute orientation='horizontal'>
              <AttributeLabel>IPs</AttributeLabel>
              <AttributeValue>
                <IpList type='horizontal'>
                  <Ip>
                    <IpCountry code='US' />
                    <IpAddress>142.198.167.52</IpAddress>
                    <IpProvider>Azure</IpProvider>
                  </Ip>
                  <Ip>
                    <IpCountry code='US' />
                    <IpAddress>34.74.73.20</IpAddress>
                    <IpProvider>AWS</IpProvider>
                  </Ip>
                  <Ip>
                    <IpCountry code='DE' />
                    <IpAddress>34.74.73.20</IpAddress>
                    <IpProvider>GCP</IpProvider>
                  </Ip>
                </IpList>
              </AttributeValue>
            </Attribute>
          </div>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='grid grid-cols-2 gap-x-8 gap-y-6 w-[874px]'>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Badge color='red' variant='dotted'>
                Blocked
              </DS.Badge>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>First seen</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.FormatDateTime value='2026-04-03T10:15:00Z' format='relative' />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Attack type</DS.AttributeLabel>
            <DS.AttributeValue>
              <DSOverflowList.OverflowList
                className='gap-4'
                items={[
                  'XSS',
                  'BOLA',
                  'SQL Injection',
                  'Scanner',
                  'CSRF',
                  'XXE',
                  'RCE',
                  'LFI',
                  'IDOR',
                ]}
                itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
              />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Last seen</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.FormatDateTime value='2025-04-02T14:03:00Z' format='date' />
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Sessions</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>3 sessions</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Users</DS.AttributeLabel>
            <DS.AttributeValue>
              <DSOverflowList.OverflowList
                className='gap-4'
                items={[
                  'artem@acme.com',
                  'uxd@acme.com',
                  'ops@acme.com',
                  'security@acme.com',
                  'admin@acme.com',
                ]}
                itemRenderer={item => <DS.Tag key={item}>{item}</DS.Tag>}
              />
            </DS.AttributeValue>
          </DS.Attribute>
          <div className='col-span-2'>
            <DS.Attribute orientation='horizontal'>
              <DS.AttributeLabel>IPs</DS.AttributeLabel>
              <DS.AttributeValue>
                <DS.IpList type='horizontal'>
                  <DS.Ip>
                    <DS.IpCountry code='US' />
                    <DS.IpAddress>142.198.167.52</DS.IpAddress>
                    <DS.IpProvider>Azure</DS.IpProvider>
                  </DS.Ip>
                  <DS.Ip>
                    <DS.IpCountry code='US' />
                    <DS.IpAddress>34.74.73.20</DS.IpAddress>
                    <DS.IpProvider>AWS</DS.IpProvider>
                  </DS.Ip>
                  <DS.Ip>
                    <DS.IpCountry code='DE' />
                    <DS.IpAddress>34.74.73.20</DS.IpAddress>
                    <DS.IpProvider>GCP</DS.IpProvider>
                  </DS.Ip>
                </DS.IpList>
              </DS.AttributeValue>
            </DS.Attribute>
          </div>
        </div>
      </div>
    </VStack>
  );
};

export const AgentValue: Story = () => {
  // DS: AgentValue (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <Attribute data-testid='attr-run-by'>
            <AttributeLabel>Run by</AttributeLabel>
            <AttributeValue>
              <AgentItem agent='radar' data-testid='attr-run-by-agent'>
                <AvatarContent>
                  <AvatarName>Radar</AvatarName>
                </AvatarContent>
              </AgentItem>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='attr-proposed-by'>
            <AttributeLabel>Proposed by</AttributeLabel>
            <AttributeValue>
              <AgentItem agent='tune' data-testid='attr-proposed-by-agent'>
                <AvatarContent>
                  <AvatarName>Tune</AvatarName>
                </AvatarContent>
              </AgentItem>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='attr-approved-by'>
            <AttributeLabel>Approved by</AttributeLabel>
            <AttributeValue>
              <Avatar size='sm' data-testid='attr-approved-by-person'>
                <AvatarFallback name='Artem Miskevich' />
                <AvatarContent>
                  <AvatarName>Artem Miskevich</AvatarName>
                </AvatarContent>
              </Avatar>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-16'>
          <DS.Attribute data-testid='attr-run-by'>
            <DS.AttributeLabel>Run by</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AgentItem agent='radar' data-testid='attr-run-by-agent'>
                <DS.AvatarContent>
                  <DS.AvatarName>Radar</DS.AvatarName>
                </DS.AvatarContent>
              </DS.AgentItem>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='attr-proposed-by'>
            <DS.AttributeLabel>Proposed by</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AgentItem agent='tune' data-testid='attr-proposed-by-agent'>
                <DS.AvatarContent>
                  <DS.AvatarName>Tune</DS.AvatarName>
                </DS.AvatarContent>
              </DS.AgentItem>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='attr-approved-by'>
            <DS.AttributeLabel>Approved by</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Avatar size='sm' data-testid='attr-approved-by-person'>
                <DS.AvatarFallback name='Artem Miskevich' />
                <DS.AvatarContent>
                  <DS.AvatarName>Artem Miskevich</DS.AvatarName>
                </DS.AvatarContent>
              </DS.Avatar>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const HorizontalLoading: Story = () => {
  // DS: HorizontalLoading (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <Attribute orientation='horizontal' loading>
            <AttributeLabel>Created at</AttributeLabel>
            <AttributeValue />
          </Attribute>
          <Attribute orientation='horizontal' loading>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue />
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <DS.Attribute orientation='horizontal' loading>
            <DS.AttributeLabel>Created at</DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' loading>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const HorizontalEmpty: Story = () => {
  // DS: HorizontalEmpty (from components/Attribute/Attribute.stories.tsx)

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <Attribute orientation='horizontal'>
            <AttributeLabel width={160}>
              Region
              <AttributeLabelDescription>Manual composition</AttributeLabelDescription>
            </AttributeLabel>
            <AttributeValue />
          </Attribute>
          <Attribute orientation='horizontal' isEmpty>
            <AttributeLabel width={160}>Region</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>This text is replaced by the em-dash placeholder</Text>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' isEmpty>
            <AttributeLabel width={160}>
              Owner
              <AttributeEmptyDescription>Not yet assigned</AttributeEmptyDescription>
            </AttributeLabel>
            <AttributeValue />
          </Attribute>
          <Attribute orientation='horizontal' isEmpty>
            <AttributeLabel width={160}>
              SSO provider
              <AttributeEmptyDescription>
                Not connected —{' '}
                <Link href='#' size='md'>
                  set up integration
                </Link>
              </AttributeEmptyDescription>
            </AttributeLabel>
            <AttributeValue />
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel width={160}>
              Region
              <DS.AttributeLabelDescription>Manual composition</DS.AttributeLabelDescription>
            </DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' isEmpty>
            <DS.AttributeLabel width={160}>Region</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>This text is replaced by the em-dash placeholder</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' isEmpty>
            <DS.AttributeLabel width={160}>
              Owner
              <DSAttribute.AttributeEmptyDescription>
                Not yet assigned
              </DSAttribute.AttributeEmptyDescription>
            </DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' isEmpty>
            <DS.AttributeLabel width={160}>
              SSO provider
              <DSAttribute.AttributeEmptyDescription>
                Not connected —{' '}
                <DS.Link href='#' size='md'>
                  set up integration
                </DS.Link>
              </DSAttribute.AttributeEmptyDescription>
            </DS.AttributeLabel>
            <DS.AttributeValue />
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};
/** The value keeps its own interactivity; the menu opens from the space around it. */
export const HorizontalWithActions: Story = () => {
  const handleInvestigate = () => {
    // story mock
  };
  const handleCopy = () => {
    // story mock
  };
  // DS: HorizontalWithActions (from components/Attribute/Attribute.stories.tsx)
  const handleDsInvestigate = () => {
    // story mock
  };
  const handleDsCopy = () => {
    // story mock
  };

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Source IP</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-source-ip'>
                <AttributeActionsTarget>
                  <Text size='sm'>142.198.167.52</Text>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-badge'>
                <AttributeActionsTarget>
                  <Badge data-testid='attr-badge-value' color='red' variant='dotted'>
                    Blocked
                  </Badge>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>IPs</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-ip-overflow'>
                <AttributeActionsTarget>
                  <IpList type='horizontal'>
                    <Ip>
                      <IpCountry code='US' />
                      <IpAddress>142.198.167.52</IpAddress>
                      <IpProvider>Azure</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='US' />
                      <IpAddress>34.74.73.20</IpAddress>
                      <IpProvider>AWS</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='DE' />
                      <IpAddress>34.74.73.20</IpAddress>
                      <IpProvider>GCP</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='NL' />
                      <IpAddress>10.0.0.1</IpAddress>
                    </Ip>
                    <Ip>
                      <IpCountry code='JP' />
                      <IpAddress>192.168.1.1</IpAddress>
                    </Ip>
                  </IpList>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Payload</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-code-snippet'>
                <AttributeActionsTarget>
                  <InlineCodeSnippet code={PAYLOAD} size='sm' />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Documentation</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-link'>
                <AttributeActionsTarget>
                  <Link href='#' size='md'>
                    View full report
                  </Link>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Tags</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-tags'>
                <AttributeActionsTarget>
                  <OverflowList
                    className='gap-4'
                    items={TAGS}
                    itemRenderer={item => (
                      <Tag key={item} data-testid='attr-tag'>
                        {item}
                      </Tag>
                    )}
                  />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Source IP</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-source-ip'>
                <DS.AttributeActionsTarget>
                  <DS.Text size='sm'>142.198.167.52</DS.Text>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-badge'>
                <DS.AttributeActionsTarget>
                  <DS.Badge data-testid='attr-badge-value' color='red' variant='dotted'>
                    Blocked
                  </DS.Badge>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>IPs</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-ip-overflow'>
                <DS.AttributeActionsTarget>
                  <DS.IpList type='horizontal'>
                    <DS.Ip>
                      <DS.IpCountry code='US' />
                      <DS.IpAddress>142.198.167.52</DS.IpAddress>
                      <DS.IpProvider>Azure</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='US' />
                      <DS.IpAddress>34.74.73.20</DS.IpAddress>
                      <DS.IpProvider>AWS</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='DE' />
                      <DS.IpAddress>34.74.73.20</DS.IpAddress>
                      <DS.IpProvider>GCP</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='NL' />
                      <DS.IpAddress>10.0.0.1</DS.IpAddress>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='JP' />
                      <DS.IpAddress>192.168.1.1</DS.IpAddress>
                    </DS.Ip>
                  </DS.IpList>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Payload</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-code-snippet'>
                <DS.AttributeActionsTarget>
                  <DSCodeSnippet.InlineCodeSnippet
                    code='{ "action": "login", "user_id": 42 }'
                    size='sm'
                  />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Documentation</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-link'>
                <DS.AttributeActionsTarget>
                  <DS.Link href='#' size='md'>
                    View full report
                  </DS.Link>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Tags</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-tags'>
                <DS.AttributeActionsTarget>
                  <DSOverflowList.OverflowList
                    className='gap-4'
                    items={['production', 'us-east-1', 'critical', 'tier-1', 'public', 'monitored']}
                    itemRenderer={item => (
                      <DS.Tag key={item} data-testid='attr-tag'>
                        {item}
                      </DS.Tag>
                    )}
                  />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};
HorizontalWithActions.storyName = 'Horizontal With Actions (default — copy on text, menu outside)';

/** `disableNestedInteractive`: a click anywhere on the row opens the menu. */
export const HorizontalWithActionsMenuOnly: Story = () => {
  const handleInvestigate = () => {
    // story mock
  };
  const handleCopy = () => {
    // story mock
  };
  // DS: HorizontalWithActionsMenuOnly (from components/Attribute/Attribute.stories.tsx)
  const handleDsInvestigate = () => {
    // story mock
  };
  const handleDsCopy = () => {
    // story mock
  };

  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Source IP</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-source-ip'>
                <AttributeActionsTarget disableNestedInteractive>
                  <Text size='sm'>142.198.167.52</Text>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Status</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-badge'>
                <AttributeActionsTarget disableNestedInteractive>
                  <Badge data-testid='attr-badge-value' color='red' variant='dotted'>
                    Blocked
                  </Badge>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>IPs</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-ip-overflow'>
                <AttributeActionsTarget disableNestedInteractive>
                  <IpList type='horizontal'>
                    <Ip>
                      <IpCountry code='US' />
                      <IpAddress>142.198.167.52</IpAddress>
                      <IpProvider>Azure</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='US' />
                      <IpAddress>34.74.73.20</IpAddress>
                      <IpProvider>AWS</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='DE' />
                      <IpAddress>34.74.73.20</IpAddress>
                      <IpProvider>GCP</IpProvider>
                    </Ip>
                    <Ip>
                      <IpCountry code='NL' />
                      <IpAddress>10.0.0.1</IpAddress>
                    </Ip>
                    <Ip>
                      <IpCountry code='JP' />
                      <IpAddress>192.168.1.1</IpAddress>
                    </Ip>
                  </IpList>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Payload</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-code-snippet'>
                <AttributeActionsTarget disableNestedInteractive>
                  <InlineCodeSnippet code={PAYLOAD} size='sm' />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Documentation</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-link'>
                <AttributeActionsTarget disableNestedInteractive>
                  <Link href='#' size='md'>
                    View full report
                  </Link>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal'>
            <AttributeLabel>Tags</AttributeLabel>
            <AttributeValue>
              <AttributeActions data-testid='attr-tags'>
                <AttributeActionsTarget disableNestedInteractive>
                  <OverflowList
                    className='gap-4'
                    items={TAGS}
                    itemRenderer={item => (
                      <Tag key={item} data-testid='attr-tag'>
                        {item}
                      </Tag>
                    )}
                  />
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[400px] flex flex-col gap-8'>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Source IP</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-source-ip'>
                <DS.AttributeActionsTarget disableNestedInteractive>
                  <DS.Text size='sm'>142.198.167.52</DS.Text>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Status</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-badge'>
                <DS.AttributeActionsTarget disableNestedInteractive>
                  <DS.Badge data-testid='attr-badge-value' color='red' variant='dotted'>
                    Blocked
                  </DS.Badge>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>IPs</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-ip-overflow'>
                <DS.AttributeActionsTarget disableNestedInteractive>
                  <DS.IpList type='horizontal'>
                    <DS.Ip>
                      <DS.IpCountry code='US' />
                      <DS.IpAddress>142.198.167.52</DS.IpAddress>
                      <DS.IpProvider>Azure</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='US' />
                      <DS.IpAddress>34.74.73.20</DS.IpAddress>
                      <DS.IpProvider>AWS</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='DE' />
                      <DS.IpAddress>34.74.73.20</DS.IpAddress>
                      <DS.IpProvider>GCP</DS.IpProvider>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='NL' />
                      <DS.IpAddress>10.0.0.1</DS.IpAddress>
                    </DS.Ip>
                    <DS.Ip>
                      <DS.IpCountry code='JP' />
                      <DS.IpAddress>192.168.1.1</DS.IpAddress>
                    </DS.Ip>
                  </DS.IpList>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Payload</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-code-snippet'>
                <DS.AttributeActionsTarget disableNestedInteractive>
                  <DSCodeSnippet.InlineCodeSnippet
                    code='{ "action": "login", "user_id": 42 }'
                    size='sm'
                  />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Documentation</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-link'>
                <DS.AttributeActionsTarget disableNestedInteractive>
                  <DS.Link href='#' size='md'>
                    View full report
                  </DS.Link>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal'>
            <DS.AttributeLabel>Tags</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions data-testid='attr-tags'>
                <DS.AttributeActionsTarget disableNestedInteractive>
                  <DSOverflowList.OverflowList
                    className='gap-4'
                    items={['production', 'us-east-1', 'critical', 'tier-1', 'public', 'monitored']}
                    itemRenderer={item => (
                      <DS.Tag key={item} data-testid='attr-tag'>
                        {item}
                      </DS.Tag>
                    )}
                  />
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};
HorizontalWithActionsMenuOnly.storyName =
  'Horizontal With Actions (disableNestedInteractive — menu only)';
/** Click "Checkout API", type, press Enter: it commits. */
export const WithInlineEdit: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => {
    if (typeof value === 'string') setName(value);
  };
  // DS: WithInlineEdit (from components/Attribute/Attribute.stories.tsx)
  const [dsName, setDsName] = useState('Checkout API');
  const handleValueCommit = (value: string) => setDsName(value);
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[420px]'>
          <Attribute data-testid='attr'>
            <AttributeLabel>Name</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={name} onValueCommit={handleCommit}>
                <InlineEditPreview>{name}</InlineEditPreview>
                <InlineEditControl>
                  <InlineEditInput aria-label='Name' />
                </InlineEditControl>
                <InlineEditError />
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[420px]'>
          <DS.Attribute data-testid='attr'>
            <DS.AttributeLabel>Name</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit value={dsName} onValueCommit={handleValueCommit}>
                <DS.InlineEditPreview>{dsName}</DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditInput />
                </DS.InlineEditControl>
                <DS.InlineEditError />
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};

export const HorizontalWithInlineEdit: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => {
    if (typeof value === 'string') setName(value);
  };
  // DS: HorizontalWithInlineEdit (from components/Attribute/Attribute.stories.tsx)
  const [dsName, setDsName] = useState('Checkout API');
  const handleValueCommit = (value: string) => setDsName(value);
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[420px]'>
          <Attribute orientation='horizontal' data-testid='attr'>
            <AttributeLabel>Name</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={name} onValueCommit={handleCommit}>
                <InlineEditPreview>{name}</InlineEditPreview>
                <InlineEditControl>
                  <InlineEditInput aria-label='Name' />
                </InlineEditControl>
                <InlineEditError />
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[420px]'>
          <DS.Attribute orientation='horizontal' data-testid='attr'>
            <DS.AttributeLabel>Name</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit value={dsName} onValueCommit={handleValueCommit}>
                <DS.InlineEditPreview>{dsName}</DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditInput />
                </DS.InlineEditControl>
                <DS.InlineEditError />
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};
export const Mixed: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => {
    if (typeof value === 'string') setName(value);
  };
  const handleInvestigate = () => {
    // story mock
  };
  const handleCopy = () => {
    // story mock
  };
  // DS: Mixed (from components/Attribute/Attribute.stories.tsx)
  const [dsName, setDsName] = useState('Checkout API');
  const handleValueCommit = (value: string) => setDsName(value);
  const handleDsInvestigate = () => {
    // story mock
  };
  const handleDsCopy = () => {
    // story mock
  };
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[420px] flex flex-col gap-16'>
          <Attribute data-testid='attr-plain'>
            <AttributeLabel>Request ID</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>abc-123-def-456</Text>
            </AttributeValue>
          </Attribute>
          <Attribute data-testid='attr-actions'>
            <AttributeLabel>Source IP</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <Text size='sm'>142.198.167.52</Text>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute data-testid='attr-inline-edit'>
            <AttributeLabel>Name</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={name} onValueCommit={handleCommit}>
                <InlineEditPreview>{name}</InlineEditPreview>
                <InlineEditControl>
                  <InlineEditInput aria-label='Name' />
                </InlineEditControl>
                <InlineEditError />
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[420px] flex flex-col gap-16'>
          <DS.Attribute data-testid='attr-plain'>
            <DS.AttributeLabel>Request ID</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>abc-123-def-456</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute data-testid='attr-actions'>
            <DS.AttributeLabel>Source IP</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.Text size='sm'>142.198.167.52</DS.Text>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute data-testid='attr-inline-edit'>
            <DS.AttributeLabel>Name</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit value={dsName} onValueCommit={handleValueCommit}>
                <DS.InlineEditPreview>{dsName}</DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditInput />
                </DS.InlineEditControl>
                <DS.InlineEditError />
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};
Mixed.storyName = 'Mixed (plain + Actions + InlineEdit)';

export const HorizontalMixed: Story = () => {
  const [name, setName] = useState('Checkout API');
  const handleCommit = (value: unknown) => {
    if (typeof value === 'string') setName(value);
  };
  const handleInvestigate = () => {
    // story mock
  };
  const handleCopy = () => {
    // story mock
  };
  // DS: HorizontalMixed (from components/Attribute/Attribute.stories.tsx)
  const [dsName, setDsName] = useState('Checkout API');
  const handleValueCommit = (value: string) => setDsName(value);
  const handleDsInvestigate = () => {
    // story mock
  };
  const handleDsCopy = () => {
    // story mock
  };
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='w-[420px] flex flex-col gap-8'>
          <Attribute orientation='horizontal' data-testid='attr-plain'>
            <AttributeLabel>Request ID</AttributeLabel>
            <AttributeValue>
              <Text size='sm'>abc-123-def-456</Text>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='attr-actions'>
            <AttributeLabel>Source IP</AttributeLabel>
            <AttributeValue>
              <AttributeActions>
                <AttributeActionsTarget>
                  <Text size='sm'>142.198.167.52</Text>
                </AttributeActionsTarget>
                <AttributeActionsContent>
                  <AttributeActionsItem onSelect={handleInvestigate}>
                    <Filter />
                    Investigate by this value
                  </AttributeActionsItem>
                  <AttributeActionsItem onSelect={handleCopy}>
                    <Copy />
                    Copy value
                  </AttributeActionsItem>
                </AttributeActionsContent>
              </AttributeActions>
            </AttributeValue>
          </Attribute>
          <Attribute orientation='horizontal' data-testid='attr-inline-edit'>
            <AttributeLabel>Name</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={name} onValueCommit={handleCommit}>
                <InlineEditPreview>{name}</InlineEditPreview>
                <InlineEditControl>
                  <InlineEditInput aria-label='Name' />
                </InlineEditControl>
                <InlineEditError />
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-[420px] flex flex-col gap-8'>
          <DS.Attribute orientation='horizontal' data-testid='attr-plain'>
            <DS.AttributeLabel>Request ID</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.Text size='sm'>abc-123-def-456</DS.Text>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='attr-actions'>
            <DS.AttributeLabel>Source IP</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.AttributeActions>
                <DS.AttributeActionsTarget>
                  <DS.Text size='sm'>142.198.167.52</DS.Text>
                </DS.AttributeActionsTarget>
                <DS.AttributeActionsContent>
                  <DS.AttributeActionsItem onSelect={handleDsInvestigate}>
                    <Filter />
                    Investigate by this value
                  </DS.AttributeActionsItem>
                  <DS.AttributeActionsItem onSelect={handleDsCopy}>
                    <Copy />
                    Copy value
                  </DS.AttributeActionsItem>
                </DS.AttributeActionsContent>
              </DS.AttributeActions>
            </DS.AttributeValue>
          </DS.Attribute>
          <DS.Attribute orientation='horizontal' data-testid='attr-inline-edit'>
            <DS.AttributeLabel>Name</DS.AttributeLabel>
            <DS.AttributeValue>
              <DS.InlineEdit value={dsName} onValueCommit={handleValueCommit}>
                <DS.InlineEditPreview>{dsName}</DS.InlineEditPreview>
                <DS.InlineEditControl>
                  <DS.InlineEditInput />
                </DS.InlineEditControl>
                <DS.InlineEditError />
              </DS.InlineEdit>
            </DS.AttributeValue>
          </DS.Attribute>
        </div>
      </div>
    </VStack>
  );
};
HorizontalMixed.storyName = 'Horizontal Mixed (plain + Actions + InlineEdit)';

// ─── Editable attributes (lab only) ──────────────────────────────────────────

const ROLES: SelectDataItem[] = [
  { label: 'Admin', value: 'admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Viewer', value: 'viewer' },
];
const roleLabelOf = (value: string) => ROLES.find(item => item.value === value)?.label ?? value;
const MONTHS = monthNames('en-US', 'short');
const dateLabelOf = (iso: string | null) => {
  const parts = iso ? dateParts(iso.slice(0, 10)) : undefined;
  return parts ? `${parts.day} ${MONTHS[parts.month - 1]}, ${parts.year}` : '—';
};
const timeLabelOf = (iso: string | null) => {
  const parts = iso ? timeParts(iso) : undefined;
  return parts ? `${parts.hour}:${String(parts.minute).padStart(2, '0')}` : '—';
};

/**
 * Text, select, date and time inline edits hosted by `AttributeValue`, in both orientations
 * (lab only; the DS has no such story). Each commits as its editor does: Enter, a pick, a day,
 * leaving the time.
 */
export const EditableAttributes: Story = () => {
  const [name, setName] = useState('Checkout API');
  const [role, setRole] = useState<string[]>(['editor']);
  const [date, setDate] = useState<string | null>('2026-06-15');
  const [time, setTime] = useState<string | null>('14:30');
  const [orientation, setOrientation] = useState<AttributeProps['orientation']>('vertical');
  const handleName = (value: unknown) => {
    if (typeof value === 'string') setName(value);
  };
  const handleRole = (value: unknown) => {
    if (!Array.isArray(value)) return;
    const picked: unknown[] = value;
    setRole(picked.filter(item => typeof item === 'string'));
  };
  const handleDate = (value: unknown) => {
    if (value === null || typeof value === 'string') setDate(value);
  };
  const handleTime = (value: unknown) => {
    if (value === null || typeof value === 'string') setTime(value);
  };
  const handleOrientation = () =>
    setOrientation(current => (current === 'horizontal' ? 'vertical' : 'horizontal'));
  // A render function of InlineEditControl: the trigger DateInput takes the draft from the context.
  const renderDateEditor = ({ value, setValue }: InlineEditContextValue) => (
    <InlineEditDate>
      <CalendarTrigger>
        <DateInput
          data-testid='attr-date--input'
          value={typeof value === 'string' ? value : null}
          onValueChange={setValue}
          granularity='day'
          size='inline-edit'
          showIcon={false}
        />
      </CalendarTrigger>
      <CalendarContent>
        <CalendarBody>
          <CalendarGrids />
        </CalendarBody>
      </CalendarContent>
    </InlineEditDate>
  );

  return (
    // The provider sits inside the `lab` half: the tests render that half alone.
    <div data-testid='lab' className='w-[420px]'>
      <DateFormatProvider order='day-first' hourCycle={24}>
        <div className='flex flex-col gap-16'>
          <Button
            variant='secondary'
            color='neutral'
            size='medium'
            className='self-start'
            onClick={handleOrientation}
          >
            Orientation: {orientation}
          </Button>
          <Attribute orientation={orientation} data-testid='attr-name'>
            <AttributeLabel>Name</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={name} onValueCommit={handleName}>
                <InlineEditPreview>{name}</InlineEditPreview>
                <InlineEditControl>
                  <InlineEditInput aria-label='Name' />
                </InlineEditControl>
                <InlineEditError />
              </InlineEdit>
            </AttributeValue>
          </Attribute>
          <Attribute orientation={orientation} data-testid='attr-role'>
            <AttributeLabel>Role</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={role} onValueCommit={handleRole}>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{roleLabelOf(role[0] ?? '')}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <ChevronDown size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>
                  <InlineEditSelect items={ROLES}>
                    <SelectButton size='inline-edit' />
                    <SelectPositioner>
                      <SelectContent>
                        {ROLES.map(item => (
                          <SelectOption key={item.value} item={item}>
                            <SelectOptionText>{item.label}</SelectOptionText>
                            <SelectOptionIndicator />
                          </SelectOption>
                        ))}
                      </SelectContent>
                    </SelectPositioner>
                  </InlineEditSelect>
                </InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
          <Attribute orientation={orientation} data-testid='attr-date'>
            <AttributeLabel>Expires</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={date} onValueCommit={handleDate}>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{dateLabelOf(date)}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <CalendarIcon size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>{renderDateEditor}</InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
          <Attribute orientation={orientation} data-testid='attr-time'>
            <AttributeLabel>Daily scan</AttributeLabel>
            <AttributeValue>
              <InlineEdit value={time} onValueCommit={handleTime}>
                <InlineEditPreview>
                  <InlineEditPreviewValue>{timeLabelOf(time)}</InlineEditPreviewValue>
                  <InlineEditPreviewIcon>
                    <Clock size='md' />
                  </InlineEditPreviewIcon>
                </InlineEditPreview>
                <InlineEditControl>
                  <InlineEditTime />
                </InlineEditControl>
              </InlineEdit>
            </AttributeValue>
          </Attribute>
        </div>
      </DateFormatProvider>
    </div>
  );
};
