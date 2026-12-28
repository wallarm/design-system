// The lab WallyAssistant against the DS: the same markup and look per story, the same public API.
// The DS unit suites run on the twin in the *.ds.test files, the analytics suites in *.analytics.test,
// the e2e scenarios in WallyAssistant.scenarios.test.
import { describe, expect, it } from '@rstest/core';
import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import * as DsIndex from '../../../components/WallyAssistant';
import * as DsStories from '../../../components/WallyAssistant/WallyAssistant.stories';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import * as LabIndex from './index';
import * as LabStories from './WallyAssistant.stories';

// The lab twins' own parity options, merged: their buttons' and popovers' slots are the kernel's
// (MIGRATION.md chat-api #1, chat-permissions-api #4, message-actions, conversation, chat-input; a
// DropdownMenuTrigger asChild leaves the lab Button its `button` slot), their `data-disabled` /
// `aria-disabled` recipe tokens are lab-only (lab/components/Button's parity), and a markdown code block is
// the lab CodeSnippet on the lab ScrollArea (AssistantMessage.test.tsx's options).
const CLIP = '[&:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip';
const area = scrollAreaParity();
const PARITY = {
  aliases: {
    'chat-trigger': 'button',
    'chat-input-submit': 'button',
    'conversation-scroll-button': 'button',
    'message-action': 'button',
    'chat-permissions-trigger': 'button',
    'chat-permissions-content': 'popover-content',
    'chat-permissions-item': 'switch',
    'tooltip-trigger': 'button',
    'menu-trigger': 'button',
    'assistant-message-markdown-link': 'button',
  },
  classAliases: {
    ...area.classAliases,
    '[&_[data-part=viewport]:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip': '',
  },
  // Ark-only markup on the DS side, the lab's own parts on the other; neither draws anything.
  // A closed chain-of-thought step's content is `hidden` in the lab, a 0-height box in the DS
  // (chain-of-thought-api #1): hidden elements are compared too, the content box itself is not.
  ignoreSlots: [
    'popover-trigger',
    'switch-input',
    'popover-positioner',
    'popover-title',
    'chain-of-thought-step-content',
    'select-hidden-select',
  ],
  extraAttrs: ['hidden'],
  ignoreAttrs: {
    'scroll-area-corner': ['data-state'],
    button: ['data-disabled', 'aria-disabled'],
  },
  labOnlyClasses: {
    ...area.labOnlyClasses,
    'scroll-area-viewport': `${area.labOnlyClasses['scroll-area-viewport']} ${CLIP}`,
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
};

// The DS Button has no data-slot of its own and lookParity pairs elements by it; the lab Button's
// kernel writes `button` (lab/components/Button/Button.test.tsx). Every other unslotted <button> is the same
// DS markup on both sides, so naming them all `button` pairs the halves without hiding anything.
const slotButtons = async () => {
  // oxlint-disable-next-line wds/no-data-slot-locator -- writes the slot lookParity pairs by, nothing is located for an assertion
  for (const el of document.body.querySelectorAll('button:not([data-slot]):not([data-part])')) {
    el.setAttribute('data-slot', 'button');
  }
};

const STORIES = Object.entries(LabStories).filter(([name]) => name !== 'default');
const argsOf = (name: string) => (name === 'StreamingSimulation' ? { speed: 1 } : {});

describe('look parity with components/WallyAssistant', () => {
  it.each(STORIES)('%s looks the same', async (name, story) => {
    const Ds = storyComponent(DsStories, name);
    expect(
      await lookParity(labStory(story, argsOf(name)), <Ds {...argsOf(name)} />, {
        ...PARITY,
        prepare: slotButtons,
      }),
    ).toBe('');
  });

  it('Conversation: the permissions menu open', async () => {
    const prepare = async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Permission settings' }));
      await screen.findByTestId('wally--input--permissions--content');
      await slotButtons();
    };
    const Ds = storyComponent(DsStories, 'Conversation');
    expect(
      await lookParity(labStory(LabStories.Conversation), <Ds />, {
        ...PARITY,
        prepare,
      }),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('re-exports the Ark-free DS pieces, twins the rest', () => {
    const same = [
      'useApprovalDockFocus',
      'useChatLabels',
      'useWallyComposer',
      'withItemAttributes',
      'copyTextOf',
      'deriveChatState',
      'DEFAULT_CHAT_LABELS',
      'WallyContextChip',
      'useWallyComposerContext',
      'WallyComposerProvider',
    ] as const;
    const lab: Record<string, unknown> = LabIndex;
    const dsIndex: Record<string, unknown> = DsIndex;
    for (const name of same) expect(lab[name]).toBe(dsIndex[name]);
    for (const [name, ds] of Object.entries(DsIndex)) {
      if (!same.some(kept => kept === name)) expect(lab[name]).not.toBe(ds);
    }
  });
});
