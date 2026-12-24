// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A step's name means what an open modal leaves in reach (49a1ba0a). Ours: jsdom
// doesn't make the page behind a modal inert, so the rows sit in `<div inert>`,
// as `agentPlaces.test.tsx` does, and a test-local button primitive stands in
// for upstream's `Button`.
import { afterEach, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';

import { definePrimitive } from '../kernel/definePrimitive';
import { createParts } from '../react/createParts';
import * as Dialog from '../react/parts/dialog/Dialog';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);

const button = definePrimitive({
  name: 'button',
  state: () => ({}),
  api: () => ({}),
  slots: { root: {} },
});
const Button = createParts(button, { root: 'button' });

const people = (count: number, domain = 'example.com') =>
  Array.from({ length: count }, (_, at) => `person${at}@${domain}`);

function People({
  emails,
  action,
  onRowPress,
}: {
  emails: string[];
  action: string;
  onRowPress: () => void;
}) {
  return (
    <table>
      <tbody>
        {emails.map(email => (
          <tr key={email}>
            <td>{email}</td>
            <td>
              <Button.Root onClick={onRowPress}>{action}</Button.Root>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

async function mountWithDialog() {
  const onRowPress = rs.fn();
  const onDelete = rs.fn();
  render(
    <>
      <div inert>
        <People emails={people(30)} action='Delete' onRowPress={onRowPress} />
        <People emails={people(3, 'example.org')} action='Archive' onRowPress={onRowPress} />
      </div>
      <Dialog.Root defaultOpen>
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Title>Delete person0@example.com?</Dialog.Title>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button.Root data-agent-confirm='Deletes the user' onClick={onDelete}>
              Delete
            </Button.Root>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    </>,
  );
  await settle();
  return { onRowPress, onDelete };
}

it("a button's name in an open modal dialog means the dialog's button, not the ones behind it", async () => {
  const { onRowPress, onDelete } = await mountWithDialog();
  const outcome = await createAgent().act({ steps: [{ ref: 'Delete', action: 'press' }] });
  expect(outcome.error?.message).toMatch(/^Needs a person: "Deletes the user"/);
  expect(onDelete).not.toHaveBeenCalled();
  expect(onRowPress).not.toHaveBeenCalled();
});

it('a name only the page behind an open modal dialog holds fails with what is open, not the rows', async () => {
  const { onRowPress } = await mountWithDialog();
  const outcome = await createAgent().act({ steps: [{ ref: 'Archive', action: 'press' }] });
  expect(outcome.error?.message).toMatch(
    /^"Archive" is behind Delete person0@example\.com\? \(c\d+\), which is open\. Finish that or close it first\./,
  );
  expect(outcome.error?.message).not.toContain('person1@example.org');
  expect(onRowPress).not.toHaveBeenCalled();
});

it('a name that fits many components lists 30 of them and counts the rest', async () => {
  const onRowPress = rs.fn();
  render(<People emails={people(40)} action='Archive' onRowPress={onRowPress} />);
  await settle();
  const outcome = await createAgent().act({ steps: [{ ref: 'Archive', action: 'press' }] });
  expect(outcome.error?.message).toMatch(
    /^"Archive" names 40 components: .*person29@example\.com\), and 10 more\. Use a ref/,
  );
  expect(outcome.error?.message).not.toContain('person30@example.com');
  expect(onRowPress).not.toHaveBeenCalled();
});
