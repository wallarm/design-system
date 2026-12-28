import { useEffect, useState } from 'react';

import { afterEach, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { createController } from '../../kernel/controller';
import type { ChangeDetails } from '../../kernel/types';
import { Content, Positioner, Root, Title, useDialogState } from '../../react/parts/dialog/Dialog';
import { Portal } from '../../react/Portal';
import { settle, trustedEvent } from '../../testing/input';
import type { DialogApi, DialogReason } from '../dialog/dialogPrimitive';

let api: DialogApi | undefined;
function Probe() {
  const instance = useDialogState((_state, next) => next);
  useEffect(() => {
    api = instance;
  }, [instance]);
  return null;
}

function Fixture(props: {
  onOpenChange?: (open: boolean, details: ChangeDetails<DialogReason>) => void;
  controller?: DialogApi;
}) {
  return (
    <Root data-testid='dialog' {...props}>
      <Probe />
      <Portal>
        <Positioner>
          <Content data-testid='content'>
            <Title>Title</Title>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

const dialogApi = () => {
  if (!api) throw new Error('no dialog');
  return api;
};
const content = () => screen.queryByTestId('content');
const flush = () => act(() => settle());

afterEach(() => {
  api = undefined;
});

it('open resolves with the reason and source of the close', async () => {
  render(<Fixture />);
  let result: ReturnType<DialogApi['open']> | undefined;
  act(() => {
    result = dialogApi().open();
  });
  await flush();
  expect(content()).not.toBeNull();
  act(() => {
    document.dispatchEvent(
      trustedEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    );
  });
  expect(await result).toEqual({ reason: 'escape-key', source: 'keyboard' });
});

it('a canceled open resolves at once', async () => {
  const cancel = (_open: boolean, details: ChangeDetails<DialogReason>) => details.cancel();
  render(<Fixture onOpenChange={cancel} />);
  const result = dialogApi().open();
  expect(await result).toEqual({ reason: 'imperative', source: 'programmatic' });
  expect(content()).toBeNull();
});

it('unmounting resolves unmount', async () => {
  const { unmount } = render(<Fixture />);
  let result: ReturnType<DialogApi['open']> | undefined;
  act(() => {
    result = dialogApi().open();
  });
  unmount();
  expect(await result).toEqual({ reason: 'unmount', source: 'programmatic' });
});

it("a close hands its returnValue to open's promise", async () => {
  render(<Fixture />);
  let result: ReturnType<DialogApi['open']> | undefined;
  act(() => {
    result = dialogApi().open();
  });
  act(() => {
    dialogApi().setOpen(false, 'imperative', undefined, { returnValue: 'saved' });
  });
  expect(await result).toEqual({
    reason: 'imperative',
    source: 'programmatic',
    returnValue: 'saved',
  });
});

it('an aborted signal closes with imperative, and one aborted before never opens', async () => {
  render(<Fixture />);
  const c = new AbortController();
  let result: ReturnType<DialogApi['open']> | undefined;
  act(() => {
    result = dialogApi().open({ signal: c.signal });
  });
  expect(content()).not.toBeNull();
  act(() => c.abort());
  expect(await result).toEqual({ reason: 'imperative', source: 'programmatic' });
  await flush();
  expect(content()).toBeNull();

  let early: ReturnType<DialogApi['open']> | undefined;
  act(() => {
    early = dialogApi().open({ signal: AbortSignal.abort() });
  });
  expect(await early).toEqual({ reason: 'imperative', source: 'programmatic' });
  expect(dialogApi().isOpen()).toBe(false);
  expect(content()).toBeNull();
});

it('open hands its payload to the content until the close', async () => {
  render(<Fixture />);
  act(() => {
    dialogApi().open({ payload: { row: 3 } });
  });
  expect(dialogApi().payload()).toEqual({ row: 3 });
  act(() => {
    dialogApi().setOpen(false);
  });
  expect(dialogApi().payload()).toBeUndefined();
});

it('a controller opens a dialog rendered elsewhere', async () => {
  const dialog = createController<DialogApi>();
  render(<Fixture controller={dialog} />);
  expect(content()).toBeNull();
  let result: ReturnType<DialogApi['open']> | undefined;
  act(() => {
    result = dialog.open();
  });
  expect(screen.getByTestId('content')).not.toBeNull();
  act(() => {
    dialog.setOpen(false, 'close-press');
  });
  expect(await result).toEqual({ reason: 'close-press', source: 'programmatic' });
});

// An unsaved-changes guard: the owner ignores a close it is asked for, says so, and closes later.
let closeOwner: () => void = () => undefined;
function Guarded() {
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState(0);
  useEffect(() => {
    closeOwner = () => setOpen(false);
  }, []);
  const handleOpenChange = (next: boolean) => {
    if (next) setOpen(true);
    else setRefused(count => count + 1);
  };
  return (
    <Root open={open} onOpenChange={handleOpenChange}>
      <Probe />
      <output data-testid='refused'>{refused}</output>
      <Portal>
        <Positioner>
          <Content data-testid='content'>
            <Title>Title</Title>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}

it("a close the owner refused does not name the owner's own later close", async () => {
  render(<Guarded />);
  let result: ReturnType<DialogApi['open']> | undefined;
  act(() => {
    result = dialogApi().open();
  });
  await flush();
  act(() => {
    document.dispatchEvent(
      trustedEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
    );
  });
  expect(screen.getByTestId('refused')).toHaveTextContent('1');
  expect(content()).not.toBeNull();
  act(() => closeOwner());
  await flush();
  expect(await result).toEqual({ reason: 'imperative', source: 'programmatic' });
});
