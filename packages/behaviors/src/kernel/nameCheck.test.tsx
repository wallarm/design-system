import { type ReactNode, StrictMode } from 'react';

import { afterEach, beforeEach, expect, it, rs } from '@rstest/core';
import { render } from '@testing-library/react';

import { Root as AccordionRoot, Heading, Item, Trigger } from '../react/parts/accordion/Accordion';
import { Root as FieldRoot, Label } from '../react/parts/field/Field';
import { Input, Root as NumberInputRoot } from '../react/parts/numberInput/NumberInput';
import { HiddenInput, Root as SliderRoot } from '../react/parts/slider/Slider';

const UNNAMED =
  '[behaviors] accordion.trigger has no accessible name. Add text, aria-label or aria-labelledby. (WDS-B010)';

// The check runs a microtask after the ref attached, and warns a task later.
const task = async () => {
  await Promise.resolve();
  await new Promise(resolve => setTimeout(resolve));
};

// R241: expected warnings stop at this spy, so the setup's drain never sees them.
let warn: ReturnType<typeof rs.spyOn>;
beforeEach(() => {
  warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  warn.mockRestore();
});

function Accordion({ children }: { children: ReactNode }) {
  return (
    <AccordionRoot>
      <Item value='a'>
        <Heading>{children}</Heading>
      </Item>
    </AccordionRoot>
  );
}

it('warns for an unnamed control part', async () => {
  render(
    <Accordion>
      <Trigger value='a' />
    </Accordion>,
  );
  await task();
  expect(warn.mock.calls).toEqual([[UNNAMED]]);
});

it('does not warn for asChild aria-label, a later label, or a hidden input', async () => {
  render(
    <>
      <Accordion>
        <Trigger value='a' asChild>
          <button type='button' aria-label='Close'>
            <svg aria-hidden='true' />
          </button>
        </Trigger>
      </Accordion>
      <NumberInputRoot ids={{ input: () => 'qty' }}>
        <Input />
      </NumberInputRoot>
      <label htmlFor='qty'>Quantity</label>
      <SliderRoot>
        <HiddenInput index={0} />
      </SliderRoot>
      <div aria-hidden='true'>
        <Accordion>
          <Trigger value='a' />
        </Accordion>
      </div>
    </>,
  );
  await task();
  expect(warn).not.toHaveBeenCalled();
});

it('warns for a label part that labels nothing', async () => {
  render(
    <FieldRoot>
      <Label htmlFor='missing'>Name</Label>
    </FieldRoot>,
  );
  await task();
  expect(warn.mock.calls).toEqual([
    ['[behaviors] field.label labels nothing: no element has id "missing". (WDS-B011)'],
  ]);
});

it('skips an element unmounted before the check', async () => {
  const { unmount } = render(
    <Accordion>
      <Trigger value='a' />
    </Accordion>,
  );
  unmount();
  await task();
  expect(warn).not.toHaveBeenCalled();
});

it('is silent for non-control roles', async () => {
  render(
    <AccordionRoot>
      <Item value='a' />
    </AccordionRoot>,
  );
  await task();
  expect(warn).not.toHaveBeenCalled();
});

it('warns once under StrictMode', async () => {
  render(
    <StrictMode>
      <Accordion>
        <Trigger value='a' />
      </Accordion>
    </StrictMode>,
  );
  await task();
  expect(warn.mock.calls).toEqual([[UNNAMED]]);
});
