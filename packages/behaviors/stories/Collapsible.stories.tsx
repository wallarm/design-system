import { useState } from 'react';

import { createCollapsibleController } from '@wallarm-org/behaviors';
import {
  CollapsiblePanel,
  CollapsibleRoot,
  CollapsibleTrigger,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronDown, ChevronRight, Shield } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Collapsible',
  component: CollapsibleRoot,
} satisfies Meta<typeof CollapsibleRoot>;

export default meta;

const details = createCollapsibleController();

/** Press "Searched for blocked requests", or focus it and press Enter or Space: the steps under it open with a height transition, and the chevron turns. Press again to close them. */
export const Basic: StoryFn<typeof meta> = () => (
  <CollapsibleRoot data-testid='collapsible'>
    <CollapsibleTrigger>
      <ChevronDown />
      Searched for blocked requests
    </CollapsibleTrigger>
    <CollapsiblePanel>
      Found 42 requests blocked by the SQL injection rule in the last hour.
    </CollapsiblePanel>
  </CollapsibleRoot>
);

/** The panel is closed but `hiddenUntilFound`: search the page (Ctrl+F or ⌘F) for "rate limit" in Chrome, and the section opens at once on the match. */
export const FindInPage: StoryFn<typeof meta> = () => (
  <CollapsibleRoot data-testid='collapsible-find'>
    <CollapsibleTrigger>
      <ChevronDown />
      Advanced settings
    </CollapsibleTrigger>
    <CollapsiblePanel hiddenUntilFound>
      The rate limit applies to every API host of the application.
    </CollapsiblePanel>
  </CollapsibleRoot>
);

/** A navigation group: press Security to open its links. The closed group is `hidden` (`keepMounted`), so Tab skips its links. */
export const NavGroup: StoryFn<typeof meta> = () => (
  <nav aria-label='Settings' data-testid='collapsible-nav'>
    <CollapsibleRoot>
      <CollapsibleTrigger>
        <Shield />
        Security
        <ChevronRight />
      </CollapsibleTrigger>
      <CollapsiblePanel keepMounted role='group'>
        <a href='#rules'>Rules</a>
        <a href='#triggers'>Triggers</a>
      </CollapsiblePanel>
    </CollapsibleRoot>
  </nav>
);

/** `disabled`: the trigger stays focusable with `aria-disabled`, and a press does nothing. */
export const Disabled: StoryFn<typeof meta> = () => (
  <CollapsibleRoot disabled data-testid='collapsible-disabled'>
    <CollapsibleTrigger>
      <ChevronDown />
      Thought for 5s
    </CollapsibleTrigger>
    <CollapsiblePanel>Never shown.</CollapsiblePanel>
  </CollapsibleRoot>
);

const openDetails = () => details.open();
const closeDetails = () => details.close();

/** A controller opens and closes it from outside, with the reason `imperative`: Open and Close below drive the section above them, and the page owns `open`. */
export const Controller: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <CollapsibleRoot
        controller={details}
        open={open}
        onOpenChange={setOpen}
        data-testid='collapsible-controller'
      >
        <CollapsibleTrigger>
          <ChevronDown />
          Worked for 3m 45s
        </CollapsibleTrigger>
        <CollapsiblePanel>Checked 12 rules and 3 triggers.</CollapsiblePanel>
      </CollapsibleRoot>
      <div>
        <button type='button' onClick={openDetails}>
          Open
        </button>
        <button type='button' onClick={closeDetails}>
          Close
        </button>
        <output data-testid='collapsible-controller-state'>{open ? 'Open' : 'Closed'}</output>
      </div>
    </>
  );
};

/** `defaultOpen`: the section starts open. Close and open it: the line under it names each change once its transition has ended (`onOpenChangeComplete`). */
export const OpenAtFirst: StoryFn<typeof meta> = () => {
  const [log, setLog] = useState<string[]>([]);
  const handleComplete = (open: boolean) => setLog(lines => [...lines, open ? 'opened' : 'closed']);

  return (
    <>
      <CollapsibleRoot
        defaultOpen
        onOpenChangeComplete={handleComplete}
        data-testid='collapsible-default'
      >
        <CollapsibleTrigger>
          <ChevronDown />
          Read 3 files
        </CollapsibleTrigger>
        <CollapsiblePanel>rules.yaml, triggers.yaml and nodes.yaml.</CollapsiblePanel>
      </CollapsibleRoot>
      <output data-testid='collapsible-log'>{log.join(' · ') || 'Nothing finished yet'}</output>
    </>
  );
};
