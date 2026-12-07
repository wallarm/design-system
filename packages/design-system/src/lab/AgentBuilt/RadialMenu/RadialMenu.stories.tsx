import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  Archive,
  Bell,
  Bug,
  Copy,
  Eye,
  FileText,
  Flag,
  Pin,
  ShieldBan,
  ShieldOff,
  Trash2,
} from '../../../icons';
import { RadialMenu, RadialMenuContent, RadialMenuItem, RadialMenuTrigger } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/RadialMenu',
  component: RadialMenu,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A radial (pie) menu: an APG menu button whose actions sit on a ring. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own, since the behaviors menu is a vertical list anchored by a corner: `createRovingFocus` walks the ring, `bindDrag` runs press-drag-release, `pushLayer` dismisses it. A click opens the ring around the pointer and the pointer direction highlights an action; press the trigger, drag toward an action and release to run it in one gesture. From the keyboard, Enter or Space opens it on the first action, arrows go around the ring, Enter runs one, Escape closes. `onSelect` reports each action; `details.cancel()` keeps the ring open.',
      },
    },
  },
} satisfies Meta<typeof RadialMenu>;

export default meta;

const INCIDENTS = [
  { id: 'inc-2291', title: 'SQL injection on /api/v2/orders', host: 'shop.acme.io' },
  { id: 'inc-2288', title: 'Credential stuffing on /login', host: 'id.acme.io' },
  { id: 'inc-2285', title: 'BOLA on /users/{id}/invoices', host: 'billing.acme.io' },
];

/** Use for a few quick actions on one row, picked with one press-drag-release. */
export const Basic: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none');
  const handleSelect = (value: string) => setLast(value);
  return (
    <div className='flex max-w-[560px] flex-col gap-12' data-testid='radial-menu'>
      <ul className='flex flex-col divide-y divide-border-primary rounded-12 border border-border-primary'>
        {INCIDENTS.map(incident => (
          <li key={incident.id} className='flex items-center gap-12 px-16 py-12'>
            <div className='flex flex-1 flex-col gap-2'>
              <span className='text-sm font-medium text-text-primary'>{incident.title}</span>
              <span className='text-xs text-text-secondary'>
                {incident.id} · {incident.host}
              </span>
            </div>
            <RadialMenu onSelect={handleSelect} data-testid={incident.id}>
              <RadialMenuTrigger aria-label={`Actions for ${incident.id}`}>
                Actions
              </RadialMenuTrigger>
              <RadialMenuContent aria-label={`Actions for ${incident.id}`}>
                <RadialMenuItem value={`${incident.id}-block`}>
                  <ShieldBan aria-hidden />
                  Block
                </RadialMenuItem>
                <RadialMenuItem value={`${incident.id}-details`}>
                  <Eye aria-hidden />
                  Details
                </RadialMenuItem>
                <RadialMenuItem value={`${incident.id}-false-positive`}>
                  <ShieldOff aria-hidden />
                  False positive
                </RadialMenuItem>
                <RadialMenuItem value={`${incident.id}-archive`}>
                  <Archive aria-hidden />
                  Archive
                </RadialMenuItem>
              </RadialMenuContent>
            </RadialMenu>
          </li>
        ))}
      </ul>
      <p className='text-sm text-text-secondary' data-testid='radial-menu--last'>
        Last action: {last}
      </p>
    </div>
  );
};

/** Six actions on a wider `radius`: actions keep their place on the ring, so aiming learns fast. */
export const ManyActions: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none');
  const handleSelect = (value: string) => setLast(value);
  return (
    <div className='flex min-h-[420px] flex-col items-center gap-[136px] pt-16'>
      <p className='text-sm text-text-secondary' data-testid='radial-menu--last'>
        Last action: {last}
      </p>
      <RadialMenu radius={96} onSelect={handleSelect} data-testid='radial-menu'>
        <RadialMenuTrigger>Host api.acme.io</RadialMenuTrigger>
        <RadialMenuContent aria-label='Host actions'>
          <RadialMenuItem value='pin'>
            <Pin aria-hidden />
            Pin
          </RadialMenuItem>
          <RadialMenuItem value='copy'>
            <Copy aria-hidden />
            Copy IP
          </RadialMenuItem>
          <RadialMenuItem value='alert'>
            <Bell aria-hidden />
            Alert
          </RadialMenuItem>
          <RadialMenuItem value='report'>
            <FileText aria-hidden />
            Report
          </RadialMenuItem>
          <RadialMenuItem value='scan'>
            <Bug aria-hidden />
            Scan
          </RadialMenuItem>
          <RadialMenuItem value='flag'>
            <Flag aria-hidden />
            Flag
          </RadialMenuItem>
        </RadialMenuContent>
      </RadialMenu>
    </div>
  );
};

/** Controlled: `open` and `onOpenChange` keep the state outside, with the reason of each change. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('none');
  const handleOpenChange = (next: boolean, details: { reason: string }) => {
    setOpen(next);
    setReason(details.reason);
  };
  return (
    <div className='flex min-h-[420px] flex-col items-center gap-[136px] pt-16'>
      <p className='text-sm text-text-secondary' data-testid='radial-menu--state'>
        {open ? 'Open' : 'Closed'} · last reason: {reason}
      </p>
      <RadialMenu open={open} onOpenChange={handleOpenChange} data-testid='radial-menu'>
        <RadialMenuTrigger>Rule r-1042</RadialMenuTrigger>
        <RadialMenuContent aria-label='Rule actions'>
          <RadialMenuItem value='edit'>
            <FileText aria-hidden />
            Edit
          </RadialMenuItem>
          <RadialMenuItem value='copy'>
            <Copy aria-hidden />
            Duplicate
          </RadialMenuItem>
          <RadialMenuItem value='disable'>
            <ShieldOff aria-hidden />
            Disable
          </RadialMenuItem>
        </RadialMenuContent>
      </RadialMenu>
    </div>
  );
};

/** `details.cancel()` in `onSelect`: the first Delete only arms it and keeps the ring open. */
export const ConfirmDelete: StoryFn<typeof meta> = () => {
  const [armed, setArmed] = useState(false);
  const [log, setLog] = useState('Nothing deleted yet');
  const handleSelect = (value: string, details: { cancel: () => void }) => {
    if (value === 'delete' && !armed) {
      details.cancel();
      setArmed(true);
      return;
    }
    setArmed(false);
    setLog(value === 'delete' ? 'Incident inc-2291 deleted' : `Ran ${value}`);
  };
  return (
    <div className='flex min-h-[420px] flex-col items-center gap-[136px] pt-16'>
      <p className='text-sm text-text-secondary' data-testid='radial-menu--log'>
        {log}
      </p>
      <RadialMenu onSelect={handleSelect} data-testid='radial-menu'>
        <RadialMenuTrigger>Incident inc-2291</RadialMenuTrigger>
        <RadialMenuContent aria-label='Incident actions'>
          <RadialMenuItem value='archive'>
            <Archive aria-hidden />
            Archive
          </RadialMenuItem>
          <RadialMenuItem value='delete' className='text-text-danger'>
            <Trash2 aria-hidden />
            {armed ? 'Confirm' : 'Delete'}
          </RadialMenuItem>
          <RadialMenuItem value='flag'>
            <Flag aria-hidden />
            Flag
          </RadialMenuItem>
        </RadialMenuContent>
      </RadialMenu>
    </div>
  );
};

/** Right to left: the ring runs counterclockwise and pointer aiming is mirrored. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl' className='flex min-h-[420px] justify-center pt-[152px]'>
    <RadialMenu data-testid='radial-menu'>
      <RadialMenuTrigger>Attack 7f3a</RadialMenuTrigger>
      <RadialMenuContent aria-label='Attack actions'>
        <RadialMenuItem value='block'>
          <ShieldBan aria-hidden />
          Block
        </RadialMenuItem>
        <RadialMenuItem value='details'>
          <Eye aria-hidden />
          Details
        </RadialMenuItem>
        <RadialMenuItem value='pin'>
          <Pin aria-hidden />
          Pin
        </RadialMenuItem>
        <RadialMenuItem value='archive'>
          <Archive aria-hidden />
          Archive
        </RadialMenuItem>
      </RadialMenuContent>
    </RadialMenu>
  </div>
);
