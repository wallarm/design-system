import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { AgentGlyph, defaultLook } from '../../../components/AgentGlyph';
import { Button } from '../../../components/Button';
import * as DSDropdownMenu from '../../../components/DropdownMenu';
import { Kbd, KbdGroup } from '../../../components/Kbd';
import { CirclePlus, Earth, LayoutTemplate, Maximize, Plus, UserPlus } from '../../../icons';
import * as DS from '../../../index';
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
  'The lab DropdownMenu (behaviors `menu` primitive) above, the DS `DropdownMenu` story below, with the same content.',
  'Look and behavior are meant to be the same: the same layout, arrows and typeahead move the highlight, Enter or a click selects, a submenu opens from its trigger item (a pointer path across a sibling on the way keeps it open), and the open and close animations play in full. Checkbox and radio items keep the menu open.',
  'Ark bugs not copied: Escape in a submenu closes the whole chain in Ark, the lab closes one level; after a pointer select Ark leaves focus on the page body, the lab returns it to the trigger; in a `DropdownMenuInput` Ark swallows Space, ArrowLeft/Right, Home and End (a space cannot be typed), the lab leaves them to the input; typeahead never reaches a checkbox item given no `value` in Ark (it matches the generated id, so `WithCheckboxItems` cannot type to Italic), the lab matches the item’s text.',
  'Gaps: no modality is built (Ark’s menu was measured not modal, so nothing is lost); `ids` and `onRequestDismiss` are dropped.',
  'API differences: `onOpenChange(open, details)` can veto with `details.cancel()`, `defaultOpen` is new, `onValueChange(value, details)` on the radio group, `positioning` is a DS type. A lab menu does not nest with Ark overlays.',
  '`NestedLayers` has no DS half: it puts a lab `Tooltip` on an item and opens a submenu two levels deep, which needs the lab layer stack end to end (a lab tooltip would not nest in an Ark menu).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/DropdownMenu',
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

const label = 'text-xs text-text-secondary mb-8';

/** A bounded list keeps keyboard-highlighted commands clear of the edge fade. */
export const Scrollable: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu data-testid='scrollable-menu'>
        <DropdownMenuTrigger asChild>
          <Button>Open long menu</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className='max-h-240'>
          {Array.from({ length: 30 }, (_, index) => (
            <DropdownMenuItem
              key={index}
              value={`command-${index}`}
              data-testid={`command-${index}`}
            >
              Command {index + 1}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    {/* DS: Scrollable (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu data-testid='scrollable-menu'>
        <DS.DropdownMenuTrigger asChild>
          <DS.Button>Open long menu</DS.Button>
        </DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent className='max-h-240'>
          {Array.from({ length: 30 }, (_, index) => (
            <DS.DropdownMenuItem
              key={index}
              value={`command-${index}`}
              data-testid={`command-${index}`}
            >
              Command {index + 1}
            </DS.DropdownMenuItem>
          ))}
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * The smallest composition — `DropdownMenuTrigger` with `asChild`, so your own `Button`
 * becomes the trigger rather than being wrapped in one.
 */
export const Basic: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Basic (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu data-testid='dropdown-menu'>
        <DS.DropdownMenuTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open
          </DS.Button>
        </DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuLabel>My Account</DS.DropdownMenuLabel>
          <DS.DropdownMenuGroup>
            <DS.DropdownMenuItem>
              Profile
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>P</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
            <DS.DropdownMenuItem>
              Billing
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>B</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
            <DS.DropdownMenuItem>
              Settings
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>S</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
            <DS.DropdownMenuItem>
              Keyboard shortcuts super
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>K</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
          </DS.DropdownMenuGroup>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuGroup>
            <DS.DropdownMenuItem>Team</DS.DropdownMenuItem>
            <DS.DropdownMenu>
              <DS.DropdownMenuTriggerItem>Invite users</DS.DropdownMenuTriggerItem>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Email</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Message</DS.DropdownMenuItem>
                <DS.DropdownMenuSeparator />
                <DS.DropdownMenuItem>More...</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
            <DS.DropdownMenuItem>
              New Team
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>T</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
          </DS.DropdownMenuGroup>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuItem>GitHub</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Support</DS.DropdownMenuItem>
          <DS.DropdownMenuItem disabled>API</DS.DropdownMenuItem>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuItem variant='destructive'>
            Log out
            <DS.DropdownMenuShortcut>
              <DS.KbdGroup>
                <DS.Kbd>⌘</DS.Kbd>
                <DS.Kbd>Q</DS.Kbd>
              </DS.KbdGroup>
            </DS.DropdownMenuShortcut>
          </DS.DropdownMenuItem>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * `DropdownMenuContextTrigger` opens the same menu on right-click, and
 * `DropdownMenuTriggerItem` nests a submenu inside it. Always leave a left-click route to the same
 * actions — a right-click-only affordance is undiscoverable.
 */
export const Context: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu>
        <DropdownMenuContextTrigger asChild>
          <div className='flex h-192 w-300 items-center justify-center rounded-8 border border-dashed border-border-primary'>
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
    {/* DS: Context (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu>
        <DS.DropdownMenuContextTrigger asChild>
          <div className='flex h-192 w-300 items-center justify-center rounded-8 border border-dashed border-border-primary'>
            Right click here
          </div>
        </DS.DropdownMenuContextTrigger>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuLabel>My Account</DS.DropdownMenuLabel>
          <DS.DropdownMenuGroup>
            <DS.DropdownMenuItem>
              Profile
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>P</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
            <DS.DropdownMenuItem>
              Billing
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>B</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
            <DS.DropdownMenuItem>
              Settings
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>S</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
            <DS.DropdownMenuItem>
              Keyboard shortcuts super
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>K</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
          </DS.DropdownMenuGroup>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuGroup>
            <DS.DropdownMenuItem>Team</DS.DropdownMenuItem>
            <DS.DropdownMenu>
              <DS.DropdownMenuTriggerItem>Invite users</DS.DropdownMenuTriggerItem>
              <DS.DropdownMenuContent>
                <DS.DropdownMenuItem>Email</DS.DropdownMenuItem>
                <DS.DropdownMenuItem>Message</DS.DropdownMenuItem>
                <DS.DropdownMenuSeparator />
                <DS.DropdownMenuItem>More...</DS.DropdownMenuItem>
              </DS.DropdownMenuContent>
            </DS.DropdownMenu>
            <DS.DropdownMenuItem>
              New Team
              <DS.DropdownMenuShortcut>
                <DS.KbdGroup>
                  <DS.Kbd>⌘</DS.Kbd>
                  <DS.Kbd>T</DS.Kbd>
                </DS.KbdGroup>
              </DS.DropdownMenuShortcut>
            </DS.DropdownMenuItem>
          </DS.DropdownMenuGroup>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuItem>GitHub</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Support</DS.DropdownMenuItem>
          <DS.DropdownMenuItem disabled>API</DS.DropdownMenuItem>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuItem variant='destructive'>
            Log out
            <DS.DropdownMenuShortcut>
              <DS.KbdGroup>
                <DS.Kbd>⌘</DS.Kbd>
                <DS.Kbd>Q</DS.Kbd>
              </DS.KbdGroup>
            </DS.DropdownMenuShortcut>
          </DS.DropdownMenuItem>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * `DropdownMenuItemContent` pairs `DropdownMenuItemText` with
 * `DropdownMenuItemDescription` for a second line. Descriptions make a menu tall quickly, which is
 * when separators start doing real work.
 */
export const WithDescriptions: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithDescriptions (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu>
        <DS.DropdownMenuTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <Plus />
            Add Widget
          </DS.Button>
        </DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Bar-volume chart</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>Description</DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Canvas</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>Description</DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Attacks heat-map</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>Description</DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
            <DS.DropdownMenuShortcut>
              <DS.KbdGroup>
                <DS.Kbd>⌘</DS.Kbd>
                <DS.Kbd>Q</DS.Kbd>
              </DS.KbdGroup>
            </DS.DropdownMenuShortcut>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuItem variant='brand'>
            <CirclePlus />
            <DS.DropdownMenuItemText>Request custom widget</DS.DropdownMenuItemText>
          </DS.DropdownMenuItem>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * `DropdownMenuItemIcon` sits before the label. Icon every item in a group or none of
 * them — a half-iconned list reads as though some items are missing theirs.
 */
export const WithIcons: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithIcons (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu>
        <DS.DropdownMenuTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <Plus />
            Add Widget
          </DS.Button>
        </DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <LayoutTemplate />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Bar-volume chart</DS.DropdownMenuItemText>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <Maximize />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Canvas</DS.DropdownMenuItemText>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <Earth />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemText>Attacks heat-map</DS.DropdownMenuItemText>
            <DS.DropdownMenuShortcut>
              <DS.KbdGroup>
                <DS.Kbd>⌘</DS.Kbd>
                <DS.Kbd>Q</DS.Kbd>
              </DS.KbdGroup>
            </DS.DropdownMenuShortcut>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuItem variant='brand'>
            <CirclePlus />
            <DS.DropdownMenuItemText>Request custom widget</DS.DropdownMenuItemText>
          </DS.DropdownMenuItem>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * An agent takes the icon's place: a 16 px `AgentGlyph` in `DropdownMenuItemIcon`, beside the agent's
 * visible name — the glyph is decorative and never announced. A custom agent passes its stored look
 * (`defaultLook(uid)` until it has one).
 */
export const WithAgents: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithAgents (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu data-testid='dropdown-menu'>
        <DS.DropdownMenuTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <UserPlus />
            Assign to
          </DS.Button>
        </DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <DS.AgentGlyph agent='radar' size={16} />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Radar</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>
                Anomaly Investigation Agent
              </DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <DS.AgentGlyph agent='sift' size={16} />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Sift</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>
                False Positive Analyzer
              </DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <DS.AgentGlyph agent='lens' size={16} />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemText>Lens</DS.DropdownMenuItemText>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <DS.AgentGlyph agent='bard' size={16} />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemText>Bard</DS.DropdownMenuItemText>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <DS.AgentGlyph look={DS.defaultLook('agent-7f3a')} size={16} />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemText>Night watch</DS.DropdownMenuItemText>
          </DS.DropdownMenuItem>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * `DropdownMenuFooter` bleeds to the panel edge under a divider and renders at secondary
 * emphasis, so it suits a persistent link or count rather than an action competing with the items.
 */
export const WithFooter: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithFooter (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu>
        <DS.DropdownMenuTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            Open
          </DS.Button>
        </DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuItem>Profile</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Billing</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Settings</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Notifications</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Integrations</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Security</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>API Keys</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Webhooks</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Audit Log</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Team Members</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Permissions</DS.DropdownMenuItem>
          <DS.DropdownMenuItem>Usage</DS.DropdownMenuItem>
          <DS.DropdownMenuFooter>
            <span className='flex items-center gap-4'>
              <DS.KbdGroup>
                <DS.Kbd>↑</DS.Kbd>
                <DS.Kbd>↓</DS.Kbd>
              </DS.KbdGroup>
              to navigate
            </span>
            <span className='flex items-center gap-4'>
              <DS.KbdGroup>
                <DS.Kbd>↵</DS.Kbd>
              </DS.KbdGroup>
              to select
            </span>
          </DS.DropdownMenuFooter>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * Icons and descriptions together, which is the widest an item gets. Past this the
 * menu is doing a panel's job — reach for a `Popover`.
 */
export const WithDescriptionAndIcons: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithDescriptionAndIcons (from components/DropdownMenu/DropdownMenu.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu>
        <DS.DropdownMenuTrigger asChild>
          <DS.Button variant='outline' color='neutral'>
            <Plus />
            Add Widget
          </DS.Button>
        </DS.DropdownMenuTrigger>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <LayoutTemplate />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Bar-volume chart</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>Description</DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <Maximize />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Canvas</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>Description</DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuItem>
            <DS.DropdownMenuItemIcon>
              <Earth />
            </DS.DropdownMenuItemIcon>
            <DS.DropdownMenuItemContent>
              <DS.DropdownMenuItemText>Attacks heat-map</DS.DropdownMenuItemText>
              <DS.DropdownMenuItemDescription>Description</DS.DropdownMenuItemDescription>
            </DS.DropdownMenuItemContent>
            <DS.DropdownMenuShortcut>
              <DS.KbdGroup>
                <DS.Kbd>⌘</DS.Kbd>
                <DS.Kbd>Q</DS.Kbd>
              </DS.KbdGroup>
            </DS.DropdownMenuShortcut>
          </DS.DropdownMenuItem>
          <DS.DropdownMenuSeparator />
          <DS.DropdownMenuItem variant='brand'>
            <CirclePlus />
            <DS.DropdownMenuItemText>Request custom widget</DS.DropdownMenuItemText>
          </DS.DropdownMenuItem>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);

/**
 * `DropdownMenuCheckboxItem` for options that aren't mutually exclusive. Selecting one
 * leaves the menu open, so several can be toggled in a single visit.
 */
export const WithCheckboxItems: Story = () => {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(true);
  // DS: WithCheckboxItems (from components/DropdownMenu/DropdownMenu.stories.tsx)
  const [dsBold, setDsBold] = useState(true);
  const [dsItalic, setDsItalic] = useState(false);
  const [dsUnderline, setDsUnderline] = useState(true);

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.DropdownMenu data-testid='dropdown-menu'>
          <DS.DropdownMenuTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Text style
            </DS.Button>
          </DS.DropdownMenuTrigger>
          <DS.DropdownMenuContent>
            <DS.DropdownMenuLabel>Text style</DS.DropdownMenuLabel>
            <DSDropdownMenu.DropdownMenuCheckboxItem checked={dsBold} onCheckedChange={setDsBold}>
              Bold
            </DSDropdownMenu.DropdownMenuCheckboxItem>
            <DSDropdownMenu.DropdownMenuCheckboxItem
              checked={dsItalic}
              onCheckedChange={setDsItalic}
            >
              Italic
            </DSDropdownMenu.DropdownMenuCheckboxItem>
            <DSDropdownMenu.DropdownMenuCheckboxItem
              checked={dsUnderline}
              onCheckedChange={setDsUnderline}
            >
              Underline
            </DSDropdownMenu.DropdownMenuCheckboxItem>
            <DSDropdownMenu.DropdownMenuCheckboxItem checked={false} disabled>
              Strikethrough
            </DSDropdownMenu.DropdownMenuCheckboxItem>
          </DS.DropdownMenuContent>
        </DS.DropdownMenu>
      </div>
    </DS.VStack>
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
  // DS: WithRadioGroup (from components/DropdownMenu/DropdownMenu.stories.tsx)
  const [dsView, setDsView] = useState('list');
  const handleDsViewChange = (details: { value: string }) => {
    setDsView(details.value);
  };

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.DropdownMenu data-testid='dropdown-menu'>
          <DS.DropdownMenuTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              View mode
            </DS.Button>
          </DS.DropdownMenuTrigger>
          <DS.DropdownMenuContent>
            <DS.DropdownMenuLabel>View mode</DS.DropdownMenuLabel>
            <DSDropdownMenu.DropdownMenuRadioGroup
              value={dsView}
              onValueChange={handleDsViewChange}
            >
              <DSDropdownMenu.DropdownMenuRadioItem value='list'>
                List
              </DSDropdownMenu.DropdownMenuRadioItem>
              <DSDropdownMenu.DropdownMenuRadioItem value='grid'>
                Grid
              </DSDropdownMenu.DropdownMenuRadioItem>
              <DSDropdownMenu.DropdownMenuRadioItem value='compact' disabled>
                Compact
              </DSDropdownMenu.DropdownMenuRadioItem>
            </DSDropdownMenu.DropdownMenuRadioGroup>
          </DS.DropdownMenuContent>
        </DS.DropdownMenu>
      </div>
    </DS.VStack>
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
  // DS: WithMixedSelectionItems (from components/DropdownMenu/DropdownMenu.stories.tsx)
  const [dsBold, setDsBold] = useState(true);
  const [dsItalic, setDsItalic] = useState(false);
  const [dsView, setDsView] = useState('list');
  const handleDsViewChange = (details: { value: string }) => {
    setDsView(details.value);
  };

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.DropdownMenu data-testid='dropdown-menu'>
          <DS.DropdownMenuTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Editor settings
            </DS.Button>
          </DS.DropdownMenuTrigger>
          <DS.DropdownMenuContent>
            <DS.DropdownMenuLabel>Text style</DS.DropdownMenuLabel>
            <DSDropdownMenu.DropdownMenuCheckboxItem checked={dsBold} onCheckedChange={setDsBold}>
              Bold
            </DSDropdownMenu.DropdownMenuCheckboxItem>
            <DSDropdownMenu.DropdownMenuCheckboxItem
              checked={dsItalic}
              onCheckedChange={setDsItalic}
            >
              Italic
            </DSDropdownMenu.DropdownMenuCheckboxItem>
            <DS.DropdownMenuSeparator />
            <DS.DropdownMenuLabel>View mode</DS.DropdownMenuLabel>
            <DSDropdownMenu.DropdownMenuRadioGroup
              value={dsView}
              onValueChange={handleDsViewChange}
            >
              <DSDropdownMenu.DropdownMenuRadioItem value='list'>
                List
              </DSDropdownMenu.DropdownMenuRadioItem>
              <DSDropdownMenu.DropdownMenuRadioItem value='grid'>
                Grid
              </DSDropdownMenu.DropdownMenuRadioItem>
            </DSDropdownMenu.DropdownMenuRadioGroup>
            <DS.DropdownMenuSeparator />
            <DS.DropdownMenuItem variant='destructive'>Reset to defaults</DS.DropdownMenuItem>
          </DS.DropdownMenuContent>
        </DS.DropdownMenu>
      </div>
    </DS.VStack>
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
