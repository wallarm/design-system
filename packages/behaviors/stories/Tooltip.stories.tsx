import { type ChangeEvent, useState } from 'react';

import type { ChangeDetails, TooltipReason } from '@wallarm-org/behaviors';
import {
  PopoverContent,
  PopoverPositioner,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
  Portal,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Ellipsis, Share } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Tooltip',
  component: TooltipRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TooltipRoot>;

export default meta;

const TIPS = [
  { name: 'Copy', tip: 'Copies the link' },
  { name: 'Share', tip: 'Shares the page' },
  { name: 'Delete', tip: 'Deletes the item' },
];

/** Hover Copy: the tooltip opens after 400ms and closes 150ms after the pointer leaves. Press Tab to focus Copy and it opens at once; Escape or a click closes it. */
export const Basic: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip'>
    <TooltipTrigger>Copy</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent>Copies the link</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Hover Copy until its tooltip opens, then move to Share: Share's opens at once and Copy's closes. Only one tooltip is open at a time. */
export const Group: StoryFn<typeof meta> = () => (
  <div>
    {TIPS.map(({ name, tip }) => (
      <TooltipRoot key={name} data-testid={`tooltip-${name.toLowerCase()}`}>
        <TooltipTrigger>{name}</TooltipTrigger>
        <Portal>
          <TooltipPositioner>
            <TooltipContent>{tip}</TooltipContent>
          </TooltipPositioner>
        </Portal>
      </TooltipRoot>
    ))}
  </div>
);

/** `openDelay={0}` and `closeDelay={1000}`: hover Instant and it opens at once; leave it and it stays a second. Focus skips both delays. */
export const Delays: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' openDelay={0} closeDelay={1000}>
    <TooltipTrigger>Instant</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent>Opens at once, closes a second later</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Hover the button, then move the pointer onto the tooltip: it stays open. Leave the tooltip and it closes 150ms later. */
export const Interactive: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' interactive>
    <TooltipTrigger>Hover me</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent>The pointer may move onto this text without closing it.</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Hover Add instance: the tooltip names the action and its shortcut, a `kbd` at its end. */
export const WithKbd: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip'>
    <TooltipTrigger>Add instance</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent>
          Add instance <kbd>⌘I</kbd>
        </TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Press the info button, with a mouse or a touch: the tip opens and is announced; press again to close it. `toggleable` is for buttons whose only job is the tip. */
export const Toggleable: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' toggleable>
    <TooltipTrigger aria-label='About retention'>
      <Ellipsis />
    </TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent>Events are kept for 30 days</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Click Copy link: the tooltip stays open (`closeOnPress={false}`) and turns into Copied; it goes back to Copy link once it closes. */
export const KeepOpenOnPress: StoryFn<typeof meta> = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => setCopied(true);
  const handleOpenChange = (open: boolean) => {
    if (!open) setCopied(false);
  };

  return (
    <TooltipRoot data-testid='tooltip' closeOnPress={false} onOpenChange={handleOpenChange}>
      <TooltipTrigger onClick={handleCopy}>
        {copied ? <Check /> : <Share />}
        Copy link
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent>{copied ? 'Copied' : 'Copies the page link'}</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
  );
};

/** The icon buttons have no name of their own. `type='label'` makes the first one's tooltip its name (`aria-labelledby`), and `type='description'` makes the second one's its description (`aria-describedby`), while closed too: the content stays in the page, hidden, until it opens. */
export const Label: StoryFn<typeof meta> = () => (
  <div>
    <TooltipRoot data-testid='tooltip' type='label'>
      <TooltipTrigger>
        <Share />
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent>Copy link</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
    <TooltipRoot data-testid='tooltip-description' type='description'>
      <TooltipTrigger aria-label='Share'>
        <Share />
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent>Anyone with the link can view</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
  </div>
);

const ROWS = [
  { id: 'a', name: 'Ada', role: 'Owner' },
  { id: 'b', name: 'Grace', role: 'Admin' },
  { id: 'c', name: 'Linus', role: 'Viewer' },
];

/** One tooltip for many triggers: each trigger has a `value` and a `payload`, and the content renders the payload of the one it is open for. Hover Ada, then move to Grace: the tooltip moves there at once. */
export const SharedTriggers: StoryFn<typeof meta> = () => {
  const [role, setRole] = useState('');

  const handlePayloadChange = (payload: unknown) =>
    setRole(typeof payload === 'string' ? payload : '');

  return (
    <TooltipRoot data-testid='tooltip' onPayloadChange={handlePayloadChange}>
      <div>
        {ROWS.map(row => (
          <TooltipTrigger key={row.id} value={row.id} payload={row.role}>
            {row.name}
          </TooltipTrigger>
        ))}
      </div>
      <Portal>
        <TooltipPositioner>
          <TooltipContent>{role}</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
  );
};

/** One button is the trigger of a tooltip and a popover at once: hover Filters for the tooltip, press it for the popover. The press closes the tooltip; inside the open popover, hover again and Escape closes the tooltip first, then the popover. */
export const WithPopover: StoryFn<typeof meta> = () => (
  <PopoverRoot data-testid='popover'>
    <TooltipRoot data-testid='tooltip'>
      <TooltipTrigger asChild>
        <PopoverTrigger>Filters</PopoverTrigger>
      </TooltipTrigger>
      <Portal>
        <TooltipPositioner>
          <TooltipContent>Narrow the list</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
    <Portal>
      <PopoverPositioner>
        <PopoverContent>
          <PopoverTitle>Filters</PopoverTitle>
          <label>
            Host
            <input placeholder='example.com' />
          </label>
        </PopoverContent>
      </PopoverPositioner>
    </Portal>
  </PopoverRoot>
);

/** The page owns `open` and prints the last reason. Hover or focus Save, or press Show tip; Disable keeps it closed, and turning it on while open closes it with the reason `disabled`. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [reason, setReason] = useState<TooltipReason | 'page' | 'none'>('none');

  const handleOpenChange = (next: boolean, details: ChangeDetails<TooltipReason>) => {
    setOpen(next);
    setReason(details.reason);
  };
  const handleShow = () => {
    setOpen(true);
    setReason('page');
  };
  const handleDisabledChange = (event: ChangeEvent<HTMLInputElement>) =>
    setDisabled(event.target.checked);

  return (
    <>
      <p data-testid='tooltip-state'>
        Open: {String(open)}, reason: {reason}
      </p>
      <label>
        <input
          type='checkbox'
          checked={disabled}
          onChange={handleDisabledChange}
          data-testid='tooltip-disabled'
        />
        Disable
      </label>
      <div>
        <TooltipRoot
          data-testid='tooltip'
          open={open}
          onOpenChange={handleOpenChange}
          disabled={disabled}
        >
          <TooltipTrigger>Save</TooltipTrigger>
          <Portal>
            <TooltipPositioner>
              <TooltipContent>Saves the rule</TooltipContent>
            </TooltipPositioner>
          </Portal>
        </TooltipRoot>
        <button type='button' onClick={handleShow}>
          Show tip
        </button>
      </div>
    </>
  );
};
