import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/ApprovalCard/ApprovalCard.stories';
import { VStack } from '../../../components/Stack';
import { ChevronDown } from '../../../icons';
import { AgentItem, AvatarContent, AvatarDescription, AvatarName } from '../Avatar';
import { Button } from '../Button';
import { CodeSnippetCode, CodeSnippetContent, CodeSnippetRoot } from '../CodeSnippet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  type DropdownMenuOpenChangeDetails,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { SplitButton } from '../SplitButton';
import { ApprovalCard, ApprovalCardActions, ApprovalCardContent } from './index';

const DESCRIPTION = [
  'The lab ApprovalCard above, the DS `ApprovalCard` story below.',
  'The twin is the DS file re-exported (a group with a caption, a surface and a status row: no Ark, no role or keys for a behaviors primitive to own), so markup, classes and props are the same by construction.',
  'The composed parts are lab twins: Button, SplitButton, DropdownMenu, CodeSnippet and the Avatar AgentItem.',
  'Allow Once Menu starts closed (the DS one opens by `defaultOpen`): click the chevron to open it.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ApprovalCard',
  component: ApprovalCard,
  subcomponents: { ApprovalCardContent, ApprovalCardActions },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  decorators: [
    Story => (
      <div className='w-[440px]'>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ApprovalCard>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** The default ask: what Wally wants to do, then the split approve button and Reject. Lab above, DS below. */
export const Pending: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card'>
        <ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <SplitButton>
              <Button>Always allow in this session</Button>
              <DropdownMenuTrigger asChild>
                <Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem data-testid='approval-card-allow-once'>Allow once</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Pending />
    </div>
  </VStack>
);

/** An agent's request: its live 40px `AgentItem` opens the content. Lab above, DS below. */
export const WithRequester: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card'>
        <ApprovalCardContent>
          <AgentItem agent='sift' size={40} live data-testid='approval-card-requester'>
            <AvatarContent>
              <AvatarName>Sift</AvatarName>
              <AvatarDescription>False Positive Analyzer</AvatarDescription>
            </AvatarContent>
          </AgentItem>
          <p>Mark 12 requests to /api/search as false positives and add an exception rule</p>
        </ApprovalCardContent>
        <ApprovalCardActions>
          <Button>Allow</Button>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithRequester />
    </div>
  </VStack>
);

/** Long text wraps, and unbroken strings such as URLs break rather than overflow the card. Lab above, DS below. */
export const PendingLongText: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card'>
        <ApprovalCardContent>
          Disable the rule "Block SQL injection attempts" for the application "Payments API" and
          redeploy the policy to every node in the eu-west-1 cluster. Affected endpoint:
          https://payments.example.com/api/v2/transactions/refunds/batch-processing/callbacks
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <SplitButton>
              <Button>Always allow in this session</Button>
              <DropdownMenuTrigger asChild>
                <Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem data-testid='approval-card-allow-once'>Allow once</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.PendingLongText />
    </div>
  </VStack>
);

/** Arguments the user should read verbatim go in a `CodeSnippet`, 8px under the text. Lab above, DS below. */
export const PendingWithCodeSnippet: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card'>
        <ApprovalCardContent>
          <p>Run this command on the node:</p>
          <CodeSnippetRoot
            code='wallarm-cli rules disable --id 4021 --app payments-api'
            language='bash'
          >
            <CodeSnippetContent>
              <CodeSnippetCode />
            </CodeSnippetContent>
          </CodeSnippetRoot>
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <SplitButton>
              <Button>Always allow in this session</Button>
              <DropdownMenuTrigger asChild>
                <Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem data-testid='approval-card-allow-once'>Allow once</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.PendingWithCodeSnippet />
    </div>
  </VStack>
);

// The Ark menu below opens after the lab one and takes focus, which would close the lab menu
// ("a lab menu does not nest with Ark overlays"); only that focus move is ignored here.
const keepOpenBesideArk = (open: boolean, details: DropdownMenuOpenChangeDetails) => {
  if (!open && details.reason === 'focus-out') details.cancel();
};

/** The chevron half of the split button opens the narrower "Allow once" option. Both menus start open, as in DS. Lab above, DS below. */
export const AllowOnceMenu: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card'>
        <ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu
            positioning={{ placement: 'bottom-end' }}
            defaultOpen
            onOpenChange={keepOpenBesideArk}
          >
            <SplitButton>
              <Button>Always allow in this session</Button>
              <DropdownMenuTrigger asChild>
                <Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem data-testid='approval-card-allow-once'>Allow once</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.AllowOnceMenu />
    </div>
  </VStack>
);

/** There is no loading variant: while the decision is being sent, the app disables its own buttons. Lab above, DS below. */
export const Loading: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card'>
        <ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <SplitButton>
              <Button disabled>Always allow in this session</Button>
              <DropdownMenuTrigger asChild>
                <Button
                  aria-label='More approval options'
                  data-testid='approval-card-more'
                  disabled
                >
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem data-testid='approval-card-allow-once'>Allow once</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral' disabled>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Loading />
    </div>
  </VStack>
);

/** After approval the content and buttons collapse into a status row; the caption stays. Lab above, DS below. */
export const Approved: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card' status='approved'>
        <ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <SplitButton>
              <Button>Always allow in this session</Button>
              <DropdownMenuTrigger asChild>
                <Button aria-label='More approval options'>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem>Allow once</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Approved />
    </div>
  </VStack>
);

/** The rejected status row, with a custom `rejectedLabel`. Lab above, DS below. */
export const Rejected: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard
        data-testid='approval-card'
        status='rejected'
        rejectedLabel='Denylist change rejected'
      >
        <ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <SplitButton>
              <Button>Always allow in this session</Button>
              <DropdownMenuTrigger asChild>
                <Button aria-label='More approval options'>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem>Allow once</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Rejected />
    </div>
  </VStack>
);

/** Analytics attributes go on the composed buttons: each `data-analytics-id` lands on the real `<button>`. Lab above, DS below. */
export const Analytics: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ApprovalCard data-testid='approval-card' data-analytics-id='AI_APPROVAL_CARD'>
        <ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </ApprovalCardContent>
        <ApprovalCardActions>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <SplitButton>
              <Button data-analytics-id='AI_APPROVAL_ALLOW_SESSION'>
                Always allow in this session
              </Button>
              <DropdownMenuTrigger asChild>
                <Button aria-label='More approval options' data-analytics-id='AI_APPROVAL_MORE'>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
            </SplitButton>
            <DropdownMenuContent>
              <DropdownMenuItem data-analytics-id='AI_APPROVAL_ALLOW_ONCE'>
                Allow once
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant='secondary' color='neutral' data-analytics-id='AI_APPROVAL_REJECT'>
            Reject
          </Button>
        </ApprovalCardActions>
      </ApprovalCard>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Analytics />
    </div>
  </VStack>
);
