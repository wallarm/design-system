import { createListCollection } from '@ark-ui/react/collection';
import { describe, expect, it } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { type Pattern, patternProblems, STRICTER_THAN_APG } from '@wallarm-org/behaviors/testing';

import { Button } from './components/Button';
import { Dialog } from './components/Dialog/Dialog';
import { DialogBody } from './components/Dialog/DialogBody';
import { DialogContent } from './components/Dialog/DialogContent';
import { DialogHeader } from './components/Dialog/DialogHeader';
import { DialogTitle } from './components/Dialog/DialogTitle';
import { DialogTrigger } from './components/Dialog/DialogTrigger';
import { DropdownMenu } from './components/DropdownMenu/DropdownMenu';
import { DropdownMenuContent } from './components/DropdownMenu/DropdownMenuContent';
import { DropdownMenuItem } from './components/DropdownMenu/DropdownMenuItem';
import { DropdownMenuTrigger } from './components/DropdownMenu/DropdownMenuTrigger';
import { Select } from './components/Select/Select';
import { SelectButton } from './components/Select/SelectButton';
import { SelectContent } from './components/Select/SelectContent';
import { SelectOption } from './components/Select/SelectOption';
import { SelectOptionText } from './components/Select/SelectOptionText';
import { SelectPositioner } from './components/Select/SelectPositioner';
import { Tabs } from './components/Tabs/Tabs';
import { TabsContent } from './components/Tabs/TabsContent';
import { TabsList } from './components/Tabs/TabsList';
import { TabsTrigger } from './components/Tabs/TabsTrigger';

// Baseline: APG problems of today's Zag/Ark-based components, recorded in the snapshot.
// Each entry is a current gap or possibly a jsdom/timing artifact (dialog focus trap, dialog Escape);
// the future behaviors kernel must clear the real ones. Menu ArrowDown was one: it went away once
// every key ran inside its own act.
// DateInput is skipped: it has no spinbutton pattern to check.

const exempt = STRICTER_THAN_APG;

// React useId values depend on render order and on the React version's format
// (_r_e_ in 19.2+, «re» in 19.1, :re: in 18 and 19.0); strip them so the snapshot stays stable.
// Zag moves focus into an opened overlay a frame later; wait for it (up to 500ms) so the
// snapshot is deterministic. A component that never moves focus in still records the gap.
// patternProblems dispatches raw DOM events, which RTL's act wrappers don't see, so it gets
// RTL's act to run every key press inside.
const reactId = /_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:/g;
// After the composing Escape closes the Ark dialog, reopening it with Enter moves focus in on
// about nine runs in ten and leaves it on the trigger on the tenth (jsdom timing), so drop that line.
const racy = /opened with Enter, but focus stayed on button#dialog:/;
const problems = async (root: Element, pattern: Pattern, overlay = true) => {
  if (overlay) {
    await waitFor(() => expect(root.contains(document.activeElement)).toBe(true), {
      timeout: 500,
    }).catch(() => undefined);
  }
  const found = await patternProblems(root, pattern, { exempt, act });
  return found.filter(p => !racy.test(p)).map(p => p.replace(reactId, '_r_'));
};
const items = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
];

describe('APG pattern baseline', () => {
  it('tabs', async () => {
    render(
      <Tabs defaultValue='one' data-testid='tabs'>
        <TabsList>
          <TabsTrigger value='one'>One</TabsTrigger>
          <TabsTrigger value='two' disabled>
            Two
          </TabsTrigger>
          <TabsTrigger value='three'>Three</TabsTrigger>
        </TabsList>
        <TabsContent value='one'>Body one</TabsContent>
        <TabsContent value='two'>Body two</TabsContent>
        <TabsContent value='three'>Body three</TabsContent>
      </Tabs>,
    );
    expect(await problems(screen.getByTestId('tabs'), 'tabs', false)).toMatchSnapshot();
  });

  it('menu', async () => {
    const user = userEvent.setup();
    const noop = () => undefined;
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button data-testid='trigger'>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent data-testid='menu'>
          <DropdownMenuItem value='a' onSelect={noop}>
            Alpha
          </DropdownMenuItem>
          <DropdownMenuItem value='b' onSelect={noop}>
            Beta
          </DropdownMenuItem>
          <DropdownMenuItem value='c' onSelect={noop}>
            Gamma
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await user.click(screen.getByTestId('trigger'));
    const menu = await screen.findByRole('menu');
    expect(await problems(menu, 'menu')).toMatchSnapshot();
  });

  it('dialog', async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger data-testid='trigger'>Open</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
          <DialogBody>Body</DialogBody>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByTestId('trigger'));
    const content = await screen.findByRole('dialog');
    expect(await problems(content, 'dialog')).toMatchSnapshot();
  });

  it('listbox', async () => {
    const user = userEvent.setup();
    const collection = createListCollection({ items });
    render(
      <Select collection={collection}>
        <SelectButton data-testid='trigger' />
        <SelectPositioner>
          <SelectContent data-testid='content'>
            {items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>,
    );
    await user.click(screen.getByTestId('trigger'));
    await screen.findByTestId('content');
    const listbox = await screen.findByRole('listbox');
    expect(await problems(listbox, 'listbox')).toMatchSnapshot();
  });
});
