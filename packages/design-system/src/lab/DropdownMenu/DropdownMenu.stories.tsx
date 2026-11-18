import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { AgentGlyph, defaultLook } from '../../components/AgentGlyph';
import { Button } from '../../components/Button';
import * as ArkStories from '../../components/DropdownMenu/DropdownMenu.stories';
import { Kbd, KbdGroup } from '../../components/Kbd';
import { VStack } from '../../components/Stack';
import { CirclePlus, Earth, LayoutTemplate, Maximize, Plus, UserPlus } from '../../icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuContextTrigger,
  DropdownMenuFooter,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuItemContent,
  DropdownMenuItemDescription,
  DropdownMenuItemIcon,
  DropdownMenuItemText,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  DropdownMenuTriggerItem,
} from './index';

const DESCRIPTION = [
  'The lab DropdownMenu (behaviors `menu` primitive) above, today’s Ark `DropdownMenu` story below, with the same content.',
  'Look and behavior are meant to be the same: the same layout, arrows and typeahead move the highlight, Enter or a click selects, a submenu opens from its trigger item (a pointer path across a sibling on the way keeps it open), and the open and close animations play in full. Checkbox and radio items keep the menu open.',
  'Ark bugs not copied: Escape in a submenu closes the whole chain in Ark, the lab closes one level; after a pointer select Ark leaves focus on the page body, the lab returns it to the trigger; in a `DropdownMenuInput` Ark swallows Space, ArrowLeft/Right, Home and End (a space cannot be typed), the lab leaves them to the input; typeahead never reaches a checkbox item given no `value` in Ark (it matches the generated id, so `WithCheckboxItems` cannot type to Italic), the lab matches the item’s text.',
  'Gaps: no modality is built (`modal` is kept and does nothing; Ark’s menu was measured not modal, so nothing is lost); the scroll area (see `WithFooter`) has no thumb drag and no track press (see API.md); `ids` and `onRequestDismiss` are dropped.',
  'API differences: `onOpenChange(open, details)` can veto with `details.cancel()`, `defaultOpen` is new, `onValueChange(value, details)` on the radio group, `positioning` is a DS type. A lab menu does not nest with Ark overlays.',
  '`NestedLayers` has no Ark half: it puts a lab `Tooltip` on an item and opens a submenu two levels deep, which needs the lab layer stack end to end (a lab tooltip would not nest in an Ark menu).',
].join(' ');

const meta = {
  title: 'Behaviors Lab/Components/DropdownMenu',
  component: DropdownMenu,
  subcomponents: {
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuItemContent,
    DropdownMenuItemDescription,
    DropdownMenuItemIcon,
    DropdownMenuItemText,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuTrigger,
    DropdownMenuTriggerItem,
    DropdownMenuContextTrigger,
    DropdownMenuFooter,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
  },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof DropdownMenu>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/**
 * The smallest composition — `DropdownMenuTrigger` with `asChild`, so your own `Button`
 * becomes the trigger rather than being wrapped in one.
 */
export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu data-testid='dropdown-menu'>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>My Account</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem>
              Profile
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>P</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              Billing
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>B</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              Settings
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>S</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              Keyboard shortcuts super
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>K</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuItem>Team</DropdownMenuItem>
            <DropdownMenu>
              <DropdownMenuTriggerItem>Invite users</DropdownMenuTriggerItem>
              <DropdownMenuContent>
                <DropdownMenuItem>Email</DropdownMenuItem>
                <DropdownMenuItem>Message</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>More...</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenuItem>
              New Team
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>T</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuItem>GitHub</DropdownMenuItem>
          <DropdownMenuItem>Support</DropdownMenuItem>
          <DropdownMenuItem disabled>API</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive'>
            Log out
            <DropdownMenuShortcut>
              <KbdGroup>
                <Kbd>⌘</Kbd>
                <Kbd>Q</Kbd>
              </KbdGroup>
            </DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic />
    </div>
  </VStack>
);

/**
 * `DropdownMenuContextTrigger` opens the same menu on right-click, and
 * `DropdownMenuTriggerItem` nests a submenu inside it. Always leave a left-click route to the same
 * actions — a right-click-only affordance is undiscoverable.
 */
export const Context: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu>
        <DropdownMenuContextTrigger asChild>
          <div className='flex items-center justify-center w-300 h-192 border border-border-primary border-dashed rounded-8'>
            Right click here
          </div>
        </DropdownMenuContextTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>My Account</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem>
              Profile
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>P</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              Billing
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>B</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              Settings
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>S</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              Keyboard shortcuts super
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>K</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuItem>Team</DropdownMenuItem>
            <DropdownMenu>
              <DropdownMenuTriggerItem>Invite users</DropdownMenuTriggerItem>
              <DropdownMenuContent>
                <DropdownMenuItem>Email</DropdownMenuItem>
                <DropdownMenuItem>Message</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>More...</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenuItem>
              New Team
              <DropdownMenuShortcut>
                <KbdGroup>
                  <Kbd>⌘</Kbd>
                  <Kbd>T</Kbd>
                </KbdGroup>
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuItem>GitHub</DropdownMenuItem>
          <DropdownMenuItem>Support</DropdownMenuItem>
          <DropdownMenuItem disabled>API</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive'>
            Log out
            <DropdownMenuShortcut>
              <KbdGroup>
                <Kbd>⌘</Kbd>
                <Kbd>Q</Kbd>
              </KbdGroup>
            </DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Context />
    </div>
  </VStack>
);

/**
 * `DropdownMenuItemContent` pairs `DropdownMenuItemText` with
 * `DropdownMenuItemDescription` for a second line. Descriptions make a menu tall quickly, which is
 * when separators start doing real work.
 */
export const WithDescriptions: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' color='neutral'>
            <Plus />
            Add Widget
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Bar-volume chart</DropdownMenuItemText>
              <DropdownMenuItemDescription>Description</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Canvas</DropdownMenuItemText>
              <DropdownMenuItemDescription>Description</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Attacks heat-map</DropdownMenuItemText>
              <DropdownMenuItemDescription>Description</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
            <DropdownMenuShortcut>
              <KbdGroup>
                <Kbd>⌘</Kbd>
                <Kbd>Q</Kbd>
              </KbdGroup>
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />

          <DropdownMenuItem variant='brand'>
            <CirclePlus />
            <DropdownMenuItemText>Request custom widget</DropdownMenuItemText>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithDescriptions />
    </div>
  </VStack>
);

/**
 * `DropdownMenuItemIcon` sits before the label. Icon every item in a group or none of
 * them — a half-iconned list reads as though some items are missing theirs.
 */
export const WithIcons: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' color='neutral'>
            <Plus />
            Add Widget
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <LayoutTemplate />
            </DropdownMenuItemIcon>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Bar-volume chart</DropdownMenuItemText>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <Maximize />
            </DropdownMenuItemIcon>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Canvas</DropdownMenuItemText>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <Earth />
            </DropdownMenuItemIcon>
            <DropdownMenuItemText>Attacks heat-map</DropdownMenuItemText>
            <DropdownMenuShortcut>
              <KbdGroup>
                <Kbd>⌘</Kbd>
                <Kbd>Q</Kbd>
              </KbdGroup>
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />

          <DropdownMenuItem variant='brand'>
            <CirclePlus />
            <DropdownMenuItemText>Request custom widget</DropdownMenuItemText>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithIcons />
    </div>
  </VStack>
);

/**
 * An agent takes the icon's place: a 16 px `AgentGlyph` in `DropdownMenuItemIcon`, beside the agent's
 * visible name — the glyph is decorative and never announced. A custom agent passes its stored look
 * (`defaultLook(uid)` until it has one).
 */
export const WithAgents: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu data-testid='dropdown-menu'>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' color='neutral'>
            <UserPlus />
            Assign to
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <AgentGlyph agent='radar' size={16} />
            </DropdownMenuItemIcon>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Radar</DropdownMenuItemText>
              <DropdownMenuItemDescription>Anomaly Investigation Agent</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <AgentGlyph agent='sift' size={16} />
            </DropdownMenuItemIcon>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Sift</DropdownMenuItemText>
              <DropdownMenuItemDescription>False Positive Analyzer</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <AgentGlyph agent='lens' size={16} />
            </DropdownMenuItemIcon>
            <DropdownMenuItemText>Lens</DropdownMenuItemText>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <AgentGlyph agent='bard' size={16} />
            </DropdownMenuItemIcon>
            <DropdownMenuItemText>Bard</DropdownMenuItemText>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <AgentGlyph look={defaultLook('agent-7f3a')} size={16} />
            </DropdownMenuItemIcon>
            <DropdownMenuItemText>Night watch</DropdownMenuItemText>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithAgents />
    </div>
  </VStack>
);

/**
 * `DropdownMenuFooter` bleeds to the panel edge under a divider and renders at secondary
 * emphasis, so it suits a persistent link or count rather than an action competing with the items.
 */
export const WithFooter: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Profile</DropdownMenuItem>
          <DropdownMenuItem>Billing</DropdownMenuItem>
          <DropdownMenuItem>Settings</DropdownMenuItem>
          <DropdownMenuItem>Notifications</DropdownMenuItem>
          <DropdownMenuItem>Integrations</DropdownMenuItem>
          <DropdownMenuItem>Security</DropdownMenuItem>
          <DropdownMenuItem>API Keys</DropdownMenuItem>
          <DropdownMenuItem>Webhooks</DropdownMenuItem>
          <DropdownMenuItem>Audit Log</DropdownMenuItem>
          <DropdownMenuItem>Team Members</DropdownMenuItem>
          <DropdownMenuItem>Permissions</DropdownMenuItem>
          <DropdownMenuItem>Usage</DropdownMenuItem>
          <DropdownMenuFooter>
            <span className='flex items-center gap-4'>
              <KbdGroup>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
              </KbdGroup>
              to navigate
            </span>
            <span className='flex items-center gap-4'>
              <KbdGroup>
                <Kbd>↵</Kbd>
              </KbdGroup>
              to select
            </span>
          </DropdownMenuFooter>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithFooter />
    </div>
  </VStack>
);

/**
 * Icons and descriptions together, which is the widest an item gets. Past this the
 * menu is doing a panel's job — reach for a `Popover`.
 */
export const WithDescriptionAndIcons: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant='outline' color='neutral'>
            <Plus />
            Add Widget
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <LayoutTemplate />
            </DropdownMenuItemIcon>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Bar-volume chart</DropdownMenuItemText>
              <DropdownMenuItemDescription>Description</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <Maximize />
            </DropdownMenuItemIcon>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Canvas</DropdownMenuItemText>
              <DropdownMenuItemDescription>Description</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <DropdownMenuItemIcon>
              <Earth />
            </DropdownMenuItemIcon>
            <DropdownMenuItemContent>
              <DropdownMenuItemText>Attacks heat-map</DropdownMenuItemText>
              <DropdownMenuItemDescription>Description</DropdownMenuItemDescription>
            </DropdownMenuItemContent>
            <DropdownMenuShortcut>
              <KbdGroup>
                <Kbd>⌘</Kbd>
                <Kbd>Q</Kbd>
              </KbdGroup>
            </DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />

          <DropdownMenuItem variant='brand'>
            <CirclePlus />
            <DropdownMenuItemText>Request custom widget</DropdownMenuItemText>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.WithDescriptionAndIcons />
    </div>
  </VStack>
);

/**
 * `DropdownMenuCheckboxItem` for options that aren't mutually exclusive. Selecting one
 * leaves the menu open, so several can be toggled in a single visit.
 */
export const WithCheckboxItems: Story = () => {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(true);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <DropdownMenu data-testid='dropdown-menu'>
          <DropdownMenuTrigger asChild>
            <Button variant='outline' color='neutral'>
              Text style
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Text style</DropdownMenuLabel>
            <DropdownMenuCheckboxItem checked={bold} onCheckedChange={setBold}>
              Bold
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={italic} onCheckedChange={setItalic}>
              Italic
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={underline} onCheckedChange={setUnderline}>
              Underline
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={false} disabled>
              Strikethrough
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithCheckboxItems />
      </div>
    </VStack>
  );
};

/**
 * `DropdownMenuRadioGroup` for one-of-many. It also stays open on select, so the reader
 * sees the indicator move before dismissing it themselves.
 */
export const WithRadioGroup: Story = () => {
  const [view, setView] = useState('list');

  const handleViewChange = (value: string) => {
    setView(value);
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <DropdownMenu data-testid='dropdown-menu'>
          <DropdownMenuTrigger asChild>
            <Button variant='outline' color='neutral'>
              View mode
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>View mode</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={view} onValueChange={handleViewChange}>
              <DropdownMenuRadioItem value='list'>List</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value='grid'>Grid</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value='compact' disabled>
                Compact
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithRadioGroup />
      </div>
    </VStack>
  );
};

/**
 * Commands, checkboxes and a radio group in one menu. `DropdownMenuLabel` and
 * `DropdownMenuSeparator` are what keep the three kinds from reading as one flat list.
 */
export const WithMixedSelectionItems: Story = () => {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [view, setView] = useState('list');

  const handleViewChange = (value: string) => {
    setView(value);
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <DropdownMenu data-testid='dropdown-menu'>
          <DropdownMenuTrigger asChild>
            <Button variant='outline' color='neutral'>
              Editor settings
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Text style</DropdownMenuLabel>
            <DropdownMenuCheckboxItem checked={bold} onCheckedChange={setBold}>
              Bold
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={italic} onCheckedChange={setItalic}>
              Italic
            </DropdownMenuCheckboxItem>

            <DropdownMenuSeparator />

            <DropdownMenuLabel>View mode</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={view} onValueChange={handleViewChange}>
              <DropdownMenuRadioItem value='list'>List</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value='grid'>Grid</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>

            <DropdownMenuSeparator />

            <DropdownMenuItem variant='destructive'>Reset to defaults</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithMixedSelectionItems />
      </div>
    </VStack>
  );
};

/**
 * Lab only: an item with a `Tooltip`, and a submenu two levels deep. Escape closes one level at a
 * time; selecting at the bottom closes the chain and gives focus back to the trigger.
 */
export const NestedLayers: Story = () => (
  <div data-testid='lab'>
    <DropdownMenu data-testid='nested-layers'>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuItem>Rename</DropdownMenuItem>
          </TooltipTrigger>
          <TooltipContent>Give it another name</TooltipContent>
        </Tooltip>
        <DropdownMenu>
          <DropdownMenuTriggerItem>Invite users</DropdownMenuTriggerItem>
          <DropdownMenuContent>
            <DropdownMenuItem>Email</DropdownMenuItem>
            <DropdownMenu>
              <DropdownMenuTriggerItem>Share link</DropdownMenuTriggerItem>
              <DropdownMenuContent>
                <DropdownMenuItem>Copy link</DropdownMenuItem>
                <DropdownMenuItem>Open in a new tab</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenuItem>More...</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant='destructive'>Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);
