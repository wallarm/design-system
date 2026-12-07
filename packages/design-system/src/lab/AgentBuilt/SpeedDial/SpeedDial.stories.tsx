import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Copy, Download, Share } from '../../../icons';
import { SpeedDial, SpeedDialAction, SpeedDialActions, SpeedDialTrigger } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/SpeedDial',
  component: SpeedDial,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A round trigger that opens a row of actions. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own: `createRovingFocus` walks the row, `pushLayer` dismisses it. Opening moves focus to the first action; Escape or an action press gives it back to the trigger.',
      },
    },
  },
} satisfies Meta<typeof SpeedDial>;

export default meta;

/** Use for a few quick actions on one object, out of the way until asked for. */
export const Basic: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none');
  const handleCopy = () => setLast('Copy');
  const handleShare = () => setLast('Share');
  const handleExport = () => setLast('Export');
  return (
    <div className='flex flex-col gap-12'>
      <SpeedDial aria-label='Report actions' data-testid='speed-dial'>
        <SpeedDialTrigger aria-label='Open report actions' />
        <SpeedDialActions aria-label='Report actions list'>
          <SpeedDialAction value='copy' onClick={handleCopy}>
            <Copy aria-hidden />
            Copy
          </SpeedDialAction>
          <SpeedDialAction value='share' onClick={handleShare}>
            <Share aria-hidden />
            Share
          </SpeedDialAction>
          <SpeedDialAction value='export' onClick={handleExport}>
            <Download aria-hidden />
            Export
          </SpeedDialAction>
        </SpeedDialActions>
      </SpeedDial>
      <p className='text-sm text-text-secondary' data-testid='speed-dial--last'>
        Last action: {last}
      </p>
    </div>
  );
};

/** Controlled: `open` and `onOpenChange` keep the state outside. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const handleOpenChange = (next: boolean) => setOpen(next);
  return (
    <div className='flex flex-col gap-12'>
      <SpeedDial
        aria-label='Quick actions'
        open={open}
        onOpenChange={handleOpenChange}
        data-testid='speed-dial'
      >
        <SpeedDialTrigger aria-label='Open quick actions' />
        <SpeedDialActions aria-label='Quick actions list'>
          <SpeedDialAction value='copy'>Copy</SpeedDialAction>
          <SpeedDialAction value='share'>Share</SpeedDialAction>
        </SpeedDialActions>
      </SpeedDial>
      <p className='text-sm text-text-secondary' data-testid='speed-dial--state'>
        Open: {String(open)}
      </p>
    </div>
  );
};
