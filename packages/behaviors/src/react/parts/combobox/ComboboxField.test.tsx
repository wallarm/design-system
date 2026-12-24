// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// From packages/react/test/combobox-field-popup-input.test.tsx (0129097e, 57c49f91, 6eb12cca),
// packages/core/test/combobox-field-trigger.test.ts (6eb12cca; the sheet case left out, our
// combobox has no sheet) and the combobox case of packages/react/test/author-attributes.test.tsx
// (57c49f91), titles upstream's. Ours: RTL's render, elements located by test id, the server's
// HTML case left out (our field finds its control once mounted), and a native `<label for>` names
// an input beside the trigger (Ark), so the input carries no `aria-labelledby`.
import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { captureNameWarnings } from '../../../tests/nameWarnings';
import { Description, Root as FieldRoot, Label } from '../field/Field';
import { Content, Input, Item, List, Root, Trigger } from './Combobox';

afterEach(cleanup);

function Project({
  inPopup,
  triggerLabel = 'Project: Studio library',
  invalid,
  defaultOpen = true,
}: {
  inPopup: boolean;
  triggerLabel?: string;
  invalid?: boolean;
  defaultOpen?: boolean;
}) {
  return (
    <FieldRoot invalid={invalid}>
      <Label data-testid='label'>Project</Label>
      <Root data-testid='combobox' defaultOpen={defaultOpen}>
        <Trigger aria-label={triggerLabel || undefined}>Studio library</Trigger>
        {!inPopup && <Input />}
        <Content>
          {inPopup && <Input aria-label='Search projects' />}
          <List>
            <Item value='studio'>Studio library</Item>
          </List>
        </Content>
      </Root>
      <Description data-testid='description'>Where the file goes.</Description>
    </FieldRoot>
  );
}

const settle = () => act(async () => new Promise(resolve => setTimeout(resolve, 10)));

async function mount(props: Parameters<typeof Project>[0]) {
  const view = render(<Project {...props} />);
  await settle();
  return view;
}

const trigger = () => screen.getByTestId('combobox--trigger');
const input = () => screen.getByTestId('combobox--input');
const label = () => screen.getByTestId('label');
const description = () => screen.getByTestId('description');

function nameOf(el: Element) {
  const ids = el.getAttribute('aria-labelledby');
  return ids
    ? ids
        .split(' ')
        .map(id => document.getElementById(id)?.textContent)
        .join(' ')
    : el.getAttribute('aria-label');
}

function expectOwnName() {
  expect(input().getAttribute('aria-label')).toBe('Search projects');
  expect(input().hasAttribute('aria-labelledby')).toBe(false);
  expect(input().getAttribute('aria-describedby') ?? '').not.toContain(description().id);
  expect(label().getAttribute('for')).not.toBe(input().id);
}

describe('UI SDK c0159a7b combobox in a field', () => {
  // 0129097e
  it('a search input in the popup keeps its own name in a Field', async () => {
    await mount({ inPopup: true });
    expectOwnName();
  });

  // Ours: without a trigger, which 6eb12cca made the control ahead of the popup, so only the
  // popup's closing keeps the field off its search input.
  it('a search input in the popup keeps its own name in a Field without a trigger', async () => {
    const warnings = captureNameWarnings();
    render(
      <FieldRoot>
        <Label data-testid='label'>Project</Label>
        <Root data-testid='combobox' defaultOpen>
          <Content>
            <Input aria-label='Search projects' />
            <List>
              <Item value='studio'>Studio library</Item>
            </List>
          </Content>
        </Root>
        <Description data-testid='description'>Where the file goes.</Description>
      </FieldRoot>,
    );
    await settle();
    expectOwnName();
    // The field has no control then, which its label says.
    expect((await warnings()).map(warning => String(warning).split(':')[0])).toEqual([
      '[behaviors] field.label labels nothing',
    ]);
  });

  it("an input beside the trigger is the Field's control", async () => {
    await mount({ inPopup: false });
    expect(label().getAttribute('for')).toBe(input().id);
    expect(input().getAttribute('aria-describedby')).toBe(description().id);
  });

  // 6eb12cca
  it("the trigger is the Field's control when the input is in the popup", async () => {
    await mount({ inPopup: true, triggerLabel: '' });
    expect(nameOf(trigger())).toBe('Project Studio library');
    expect(trigger().getAttribute('aria-describedby')).toBe(description().id);
    expectOwnName();
  });

  it("the trigger's own aria-label names it in place of the Field's label", async () => {
    await mount({ inPopup: true });
    expect(nameOf(trigger())).toBe('Project: Studio library');
    expect(trigger().hasAttribute('aria-labelledby')).toBe(false);
    expect(trigger().getAttribute('aria-describedby')).toBe(description().id);
  });

  it("the trigger isn't the Field's control beside an input", async () => {
    await mount({ inPopup: false });
    expect(trigger().hasAttribute('aria-labelledby')).toBe(false);
    expect(trigger().hasAttribute('aria-describedby')).toBe(false);
  });

  it('a field takes the trigger as its control when the input is in the popup', async () => {
    await mount({ inPopup: true, triggerLabel: '', invalid: true, defaultOpen: false });
    expect(trigger().id).not.toBe('');
    expect(trigger().getAttribute('aria-labelledby')?.split(' ')).toEqual([
      label().id,
      trigger().id,
    ]);
    expect(trigger().getAttribute('aria-describedby')).toBe(description().id);
    expect(trigger().getAttribute('aria-invalid')).toBe('true');
    fireEvent.click(label());
    expect(document.activeElement).toBe(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger());
    await settle();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(input().hasAttribute('aria-labelledby')).toBe(false);
    expect(input().getAttribute('aria-describedby') ?? '').not.toContain(description().id);
    expect(trigger().getAttribute('aria-labelledby')?.split(' ')).toContain(label().id);
  });

  it('a field takes the input, not the trigger, when the input sits beside it', async () => {
    await mount({ inPopup: false, triggerLabel: 'Show projects', invalid: true });
    expect(label().getAttribute('for')).toBe(input().id);
    expect(trigger().hasAttribute('aria-labelledby')).toBe(false);
    expect(trigger().hasAttribute('aria-invalid')).toBe(false);
  });

  // 57c49f91, from author-attributes.test.tsx
  it('a combobox input beside its trigger in a field is named by the label passed to it', async () => {
    render(
      <FieldRoot>
        <Label>Project</Label>
        <Root data-testid='combobox'>
          <Input aria-label='Search projects' />
        </Root>
      </FieldRoot>,
    );
    await settle();
    expect(input().getAttribute('aria-label')).toBe('Search projects');
    expect(input().hasAttribute('aria-labelledby')).toBe(false);
  });
});
