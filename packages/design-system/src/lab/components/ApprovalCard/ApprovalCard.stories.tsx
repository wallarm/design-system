import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import * as DSCodeSnippet from '../../../components/CodeSnippet';
import { VStack } from '../../../components/Stack';
import { ChevronDown } from '../../../icons';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

/** The default ask: what Wally wants to do, then the split approve button and Reject. Lab above, DS below. */
export const Pending: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Pending (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card'>
        <DS.ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DS.SplitButton>
              <DS.Button>Always allow in this session</DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem data-testid='approval-card-allow-once'>
                Allow once
              </DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

/** An agent's request: its live 40px `AgentItem` opens the content. Lab above, DS below. */
export const WithRequester: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithRequester (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card'>
        <DS.ApprovalCardContent>
          <DS.AgentItem agent='sift' size={40} live data-testid='approval-card-requester'>
            <DS.AvatarContent>
              <DS.AvatarName>Sift</DS.AvatarName>
              <DS.AvatarDescription>False Positive Analyzer</DS.AvatarDescription>
            </DS.AvatarContent>
          </DS.AgentItem>
          <p>Mark 12 requests to /api/search as false positives and add an exception rule</p>
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.Button>Allow</DS.Button>
          <DS.Button variant='secondary' color='neutral'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

/** Long text wraps, and unbroken strings such as URLs break rather than overflow the card. Lab above, DS below. */
export const PendingLongText: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: PendingLongText (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card'>
        <DS.ApprovalCardContent>
          Disable the rule "Block SQL injection attempts" for the application "Payments API" and
          redeploy the policy to every node in the eu-west-1 cluster. Affected endpoint:
          https://payments.example.com/api/v2/transactions/refunds/batch-processing/callbacks
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DS.SplitButton>
              <DS.Button>Always allow in this session</DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem data-testid='approval-card-allow-once'>
                Allow once
              </DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

/** Arguments the user should read verbatim go in a `CodeSnippet`, 8px under the text. Lab above, DS below. */
export const PendingWithCodeSnippet: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: PendingWithCodeSnippet (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card'>
        <DS.ApprovalCardContent>
          <p>Run this command on the node:</p>
          <DSCodeSnippet.CodeSnippetRoot
            code='wallarm-cli rules disable --id 4021 --app payments-api'
            language='bash'
          >
            <DSCodeSnippet.CodeSnippetContent>
              <DSCodeSnippet.CodeSnippetCode />
            </DSCodeSnippet.CodeSnippetContent>
          </DSCodeSnippet.CodeSnippetRoot>
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DS.SplitButton>
              <DS.Button>Always allow in this session</DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem data-testid='approval-card-allow-once'>
                Allow once
              </DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

// The Ark menu below opens after the lab one and takes focus, which would close the lab menu
// ("a lab menu does not nest with Ark overlays"); only that focus move is ignored here.
const keepOpenBesideArk = (open: boolean, details: DropdownMenuOpenChangeDetails) => {
  if (!open && details.reason === 'focus-out') details.cancel();
};

/** The chevron half of the split button opens the narrower "Allow once" option. Both menus start open, as in DS. Lab above, DS below. */
export const AllowOnceMenu: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: AllowOnceMenu (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card'>
        <DS.ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }} defaultOpen>
            <DS.SplitButton>
              <DS.Button>Always allow in this session</DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button aria-label='More approval options' data-testid='approval-card-more'>
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem data-testid='approval-card-allow-once'>
                Allow once
              </DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

/** There is no loading variant: while the decision is being sent, the app disables its own buttons. Lab above, DS below. */
export const Loading: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Loading (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card'>
        <DS.ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DS.SplitButton>
              <DS.Button disabled>Always allow in this session</DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button
                  aria-label='More approval options'
                  data-testid='approval-card-more'
                  disabled
                >
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem data-testid='approval-card-allow-once'>
                Allow once
              </DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral' disabled>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

/** After approval the content and buttons collapse into a status row; the caption stays. Lab above, DS below. */
export const Approved: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Approved (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card' status='approved'>
        <DS.ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DS.SplitButton>
              <DS.Button>Always allow in this session</DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button aria-label='More approval options'>
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem>Allow once</DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

/** The rejected status row, with a custom `rejectedLabel`. Lab above, DS below. */
export const Rejected: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Rejected (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard
        data-testid='approval-card'
        status='rejected'
        rejectedLabel='Denylist change rejected'
      >
        <DS.ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DS.SplitButton>
              <DS.Button>Always allow in this session</DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button aria-label='More approval options'>
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem>Allow once</DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);

/** Analytics attributes go on the composed buttons: each `data-analytics-id` lands on the real `<button>`. Lab above, DS below. */
export const Analytics: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Analytics (from components/ApprovalCard/ApprovalCard.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ApprovalCard data-testid='approval-card' data-analytics-id='AI_APPROVAL_CARD'>
        <DS.ApprovalCardContent>
          Add 203.0.113.42 to the denylist on all applications
        </DS.ApprovalCardContent>
        <DS.ApprovalCardActions>
          <DS.DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DS.SplitButton>
              <DS.Button data-analytics-id='AI_APPROVAL_ALLOW_SESSION'>
                Always allow in this session
              </DS.Button>
              <DS.DropdownMenuTrigger asChild>
                <DS.Button aria-label='More approval options' data-analytics-id='AI_APPROVAL_MORE'>
                  <ChevronDown />
                </DS.Button>
              </DS.DropdownMenuTrigger>
            </DS.SplitButton>
            <DS.DropdownMenuContent>
              <DS.DropdownMenuItem data-analytics-id='AI_APPROVAL_ALLOW_ONCE'>
                Allow once
              </DS.DropdownMenuItem>
            </DS.DropdownMenuContent>
          </DS.DropdownMenu>
          <DS.Button variant='secondary' color='neutral' data-analytics-id='AI_APPROVAL_REJECT'>
            Reject
          </DS.Button>
        </DS.ApprovalCardActions>
      </DS.ApprovalCard>
    </div>
  </DS.VStack>
);
