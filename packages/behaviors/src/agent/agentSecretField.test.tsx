// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A field's error text describes its control, so a field around a secret
// control keeps that text from agents. Ours: `Field` parts stand in for the web
// field, and a plain input joins through `useNativeField`.

import type { ReactNode } from 'react';

import { afterEach, describe, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createPortal } from 'react-dom';

import { ErrorText, Label, Root } from '../react/parts/field/Field';
import { useNativeField } from '../react/useNativeField';
import { byTestId, ofType } from '../tests/dom';
import { createAgent } from './agent';

afterEach(() => {
  // Ours: the registry is realm-global, so one test's components would reach the next.
  cleanup();
});

const settle = () => act(async () => undefined);

const fields = () =>
  createAgent()
    .snapshot()
    .filter(entry => entry.component === 'field');

// Ours: the DS field shows its error while invalid; validity isn't read (fieldPrimitive.ts).
function SecretField({
  label,
  error,
  children,
}: {
  label: string;
  error: string;
  children: ReactNode;
}) {
  return (
    <form>
      <Root invalid data-testid='field'>
        <Label>{label}</Label>
        {children}
        <ErrorText>{error}</ErrorText>
      </Root>
    </form>
  );
}

function Input(props: { type?: string; defaultValue?: string; autoComplete?: string }) {
  return <input data-testid='input' required ref={useNativeField()} {...props} />;
}

describe('agent secret field', () => {
  it('a field around a password input keeps its error text secret', async () => {
    render(
      <SecretField label='Password' error='Enter your password.'>
        <Input type='password' />
      </SecretField>,
    );
    await settle();
    const [field] = fields();
    // Ours: no `errors` key, since the field reads no validity; its error part's text is `text`.
    expect(field?.text).toEqual(['[redacted]']);
    expect(JSON.stringify(createAgent().snapshot())).not.toContain('Enter your password');
  });

  it('a field around a password input showing its text keeps its error text secret', async () => {
    // Ours: the input is read as secret before it sits in the field, then shows its text, like a
    // password input's toggle, so only the input's own entry still knows it's a secret.
    const host = document.body.appendChild(document.createElement('div'));
    render(
      <SecretField label='Password' error='Enter your password.'>
        <div data-testid='slot' />
        {createPortal(<Input type='password' />, host)}
      </SecretField>,
    );
    await settle();
    createAgent().snapshot();
    const input = byTestId('input', HTMLInputElement);
    input.type = 'text';
    expect(input.type).toBe('text');
    screen.getByTestId('slot').append(host);
    expect(JSON.stringify(createAgent().snapshot())).not.toContain('Enter your password');
  });

  it.each([
    ['in a secret region, joined', <SecretRegionJoined key='a' />],
    ['in a secret region, plain', <SecretRegionPlain key='b' />],
    ['a card select', <CardSelect key='c' />],
  ])('a field around a secret control keeps its error text secret: %s', async (_name, control) => {
    render(
      <SecretField label='Secret' error='Fill this in.'>
        {control}
      </SecretField>,
    );
    await settle();
    expect(JSON.stringify(createAgent().snapshot())).not.toContain('Fill this in');
  });

  it('a field around a plain input keeps its error text', async () => {
    render(
      <SecretField label='Email' error='Enter your email.'>
        <Input type='email' />
      </SecretField>,
    );
    await settle();
    const [field] = fields();
    expect(field?.text).toEqual(['Enter your email.']);
  });

  it("a nested field that keeps its element's own slot keeps a password's error text secret", async () => {
    render(
      <form>
        <Root>
          <Label>Account</Label>
          <Root asChild invalid>
            <div id='addon' data-slot='input-group-addon'>
              <Label>PIN</Label>
              <Input type='password' />
              <ErrorText>Enter your PIN.</ErrorText>
            </div>
          </Root>
        </Root>
      </form>,
    );
    const addon = ofType(document.getElementById('addon'), HTMLElement, '#addon');
    new MutationObserver(() => {
      if (addon.getAttribute('data-slot') !== 'input-group-addon') {
        addon.setAttribute('data-slot', 'input-group-addon');
      }
    }).observe(addon, { attributeFilter: ['data-slot'] });
    addon.setAttribute('data-slot', 'input-group-addon');
    await settle();
    expect(addon.getAttribute('data-slot')).toBe('input-group-addon');
    expect(JSON.stringify(createAgent().snapshot())).not.toContain('Enter your PIN');
  });

  it("a field's error text around a password input reads [redacted]", async () => {
    render(
      <SecretField label='Password' error='Wrong password: hunter2 is too short.'>
        <Input type='password' defaultValue='hunter2' />
      </SecretField>,
    );
    await settle();
    const [field] = fields();
    // Ours: the field reads no validity, so there is no `errors` key to redact (ruling, Task 4).
    expect(field?.errors).toBeUndefined();
    expect(field?.text).toEqual(['[redacted]']);
    const all = JSON.stringify(createAgent().snapshot());
    expect(all).not.toContain('Wrong password');
    expect(all).not.toContain('hunter2');
  });
});

function SecretRegionJoined() {
  return (
    <div data-agent-secret>
      <Input />
    </div>
  );
}

function SecretRegionPlain() {
  return (
    <div data-agent-secret>
      <input required />
    </div>
  );
}

function CardSelect() {
  return (
    <select required autoComplete='cc-exp-month' aria-label='Expiry month'>
      <option value=''>Month</option>
    </select>
  );
}
