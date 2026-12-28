// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// `menu-pending.test.ts` and the menu rows of `popup-payload.test.ts` and `popup-presets.test.ts`,
// on the React parts; plus ours for `modal`, `tab` and `window-blur`.
import type { ComponentProps, ReactNode } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { createController } from '../../../kernel/controller';
import type { MenuInternals } from '../../../primitives/menu/menuPrimitive';
import { keys, settle } from '../../../testing/input';
import { defined } from '../../../tests/dom';
import { Portal } from '../../Portal';
import { Content, Item, Positioner, Root, Trigger, useMenuState } from './Menu';

type Props = ComponentProps<typeof Root> & { items?: ReactNode; triggers?: ReactNode };

function Fixture({ items, triggers, ...props }: Props) {
  return (
    <>
      <button type='button'>before</button>
      <Root {...props}>
        {triggers ?? <Trigger>Actions</Trigger>}
        <Portal>
          <Positioner>
            <Content>
              {items ?? (
                <>
                  <Item value='save'>Save</Item>
                  <Item value='close'>Close</Item>
                </>
              )}
            </Content>
          </Positioner>
        </Portal>
      </Root>
      <button type='button'>after</button>
    </>
  );
}

const menu = () => screen.queryByRole('menu');
const item = (name: string) => screen.getByRole('menuitem', { name });
const button = (name: string) => screen.getByRole('button', { name });
const mouse = { pointerType: 'mouse' };
const pointer = (type: string, target: Element) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, ...mouse }),
  );
async function click(target: Element) {
  fireEvent.click(target);
  await act(settle);
}
const deferred = () => {
  const box: { resolve?: () => void; reject?: (reason: unknown) => void } = {};
  const promise = new Promise<void>((done, fail) => {
    box.resolve = done;
    box.reject = fail;
  });
  return {
    promise,
    resolve: defined(box.resolve, 'resolve'),
    reject: defined(box.reject, 'reject'),
  };
};
const flush = () => act(async () => await settle());

describe('a menu item whose action returns a Promise', () => {
  it('stays pending, and the menu open, until it resolves', async () => {
    const save = deferred();
    const onAction = rs.fn(() => save.promise);
    render(<Fixture onAction={onAction} />);
    await click(button('Actions'));
    await click(item('Save'));
    expect(item('Save')).toHaveAttribute('aria-busy', 'true');
    expect(item('Save')).toHaveAttribute('aria-disabled', 'true');
    expect(item('Save')).toHaveAttribute('data-pending', '');
    expect(menu()).not.toBe(null);
    await click(item('Save'));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith(
      'save',
      expect.objectContaining({ source: expect.any(String) }),
    );
    await act(async () => save.resolve());
    await flush();
    expect(menu()).toBe(null);
  });

  it("a rejection keeps the menu open and puts the reason in the state's errors", async () => {
    const save = deferred();
    let errors: Record<string, unknown> = {};
    function Errors() {
      // oxlint-disable-next-line react/globals -- the probe hands the hook's value to the test
      errors = useMenuState(state => state.errors) ?? {};
      return null;
    }
    render(
      <Fixture
        triggers={
          <>
            <Trigger>Actions</Trigger>
            <Errors />
          </>
        }
        items={
          <Item value='save' onSelect={() => save.promise}>
            Save
          </Item>
        }
      />,
    );
    await click(button('Actions'));
    await click(item('Save'));
    await act(async () => {
      save.reject('offline');
      await save.promise.catch(() => undefined);
    });
    await flush();
    expect(item('Save')).not.toHaveAttribute('data-pending');
    expect(item('Save')).not.toHaveAttribute('aria-disabled');
    expect(errors).toEqual({ save: 'offline' });
    expect(menu()).not.toBe(null);
  });

  it('resolving after the menu closed and reopened leaves it open', async () => {
    const save = deferred();
    const controller = createController<MenuInternals>();
    render(<Fixture controller={controller} onAction={() => save.promise} />);
    await click(button('Actions'));
    await click(item('Save'));
    act(() => controller.setOpen(false));
    act(() => controller.setOpen(true));
    await act(async () => save.resolve());
    await flush();
    expect(menu()).not.toBe(null);
  });

  it('a canceled onSelect keeps the menu open after it resolves', async () => {
    const save = deferred();
    render(
      <Fixture
        items={
          <Item
            value='save'
            onSelect={details => {
              details.cancel();
              return save.promise;
            }}
          >
            Save
          </Item>
        }
      />,
    );
    await click(button('Actions'));
    await click(item('Save'));
    await act(async () => save.resolve());
    await flush();
    expect(menu()).not.toBe(null);
  });
});

describe('menu payload (one menu, many triggers)', () => {
  function Rows(props: Props) {
    return (
      <Fixture
        {...props}
        triggers={
          <>
            <Trigger value='a' payload='Ada'>
              Row A
            </Trigger>
            <Trigger value='b' payload='Grace'>
              Row B
            </Trigger>
          </>
        }
      />
    );
  }

  it('reports the payload it opens with, then the trigger that takes it over, with no open change', async () => {
    const onOpenChange = rs.fn();
    const onPayloadChange = rs.fn();
    const controller = createController<MenuInternals>();
    render(
      <Rows
        controller={controller}
        onOpenChange={onOpenChange}
        onPayloadChange={onPayloadChange}
      />,
    );
    await click(button('Row A'));
    expect(onPayloadChange).toHaveBeenLastCalledWith(
      'Ada',
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(button('Row A')).toHaveAttribute('aria-expanded', 'true');
    // Another trigger is no outside press: the menu neither closes nor swallows its click.
    pointer('pointerdown', button('Row B'));
    pointer('pointerup', button('Row B'));
    await click(button('Row B'));
    expect(onPayloadChange).toHaveBeenLastCalledWith(
      'Grace',
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(onPayloadChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(controller.payload()).toBe('Grace');
    expect(button('Row A')).toHaveAttribute('aria-expanded', 'false');
    expect(button('Row B')).toHaveAttribute('aria-expanded', 'true');
    expect(menu()).toHaveAttribute('aria-labelledby', button('Row B').id);
    // A press on the trigger it is open for closes it.
    await click(button('Row B'));
    expect(menu()).toBe(null);
  });

  it('the payload changes before the open, so onOpenChange reads the new one', async () => {
    const payloads: unknown[] = [];
    const controller = createController<MenuInternals>();
    render(
      <Rows controller={controller} onOpenChange={() => payloads.push(controller.payload())} />,
    );
    await click(button('Row A'));
    expect(payloads).toEqual(['Ada']);
  });

  it('canceling a handover keeps the previous payload', async () => {
    const controller = createController<MenuInternals>();
    render(
      <Rows
        controller={controller}
        onPayloadChange={(payload, details) => payload === 'Grace' && details.cancel()}
      />,
    );
    await click(button('Row A'));
    await click(button('Row B'));
    expect(controller.payload()).toBe('Ada');
    expect(button('Row B')).toHaveAttribute('aria-expanded', 'true');
  });

  it("a controller's new payload keeps the trigger that opened it", async () => {
    const controller = createController<MenuInternals>();
    render(<Rows controller={controller} />);
    await click(button('Row A'));
    act(() => {
      controller.open({ payload: 'Linus' });
    });
    expect(controller.payload()).toBe('Linus');
    expect(button('Row A')).toHaveAttribute('aria-expanded', 'true');
  });

  it('a canceled open puts the previous payload back', async () => {
    const controller = createController<MenuInternals>();
    render(
      <Rows controller={controller} onOpenChange={(open, details) => open && details.cancel()} />,
    );
    await click(button('Row A'));
    expect(menu()).toBe(null);
    expect(controller.payload()).toBe(undefined);
  });
});

describe('menu modal', () => {
  it("'pointer' (default): an outside press closes it and never reaches what it hit", async () => {
    const onClick = rs.fn();
    render(
      <>
        <Fixture />
        <button type='button' onClick={onClick}>
          under
        </button>
      </>,
    );
    await click(button('Actions'));
    const under = button('under');
    const down = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, ...mouse });
    under.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    pointer('pointerup', under);
    fireEvent.click(under);
    await act(settle);
    expect(onClick).not.toHaveBeenCalled();
    expect(menu()).toBe(null);
    // The swallow is spent: the next click reaches the page.
    pointer('pointerdown', under);
    fireEvent.click(under);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('false (the DS twin): an outside press closes it and reaches what it hit', async () => {
    const onClick = rs.fn();
    render(
      <>
        <Fixture modal={false} />
        <button type='button' onClick={onClick}>
          under
        </button>
      </>,
    );
    await click(button('Actions'));
    pointer('pointerdown', button('under'));
    pointer('pointerup', button('under'));
    fireEvent.click(button('under'));
    await act(settle);
    expect(onClick).toHaveBeenCalledOnce();
    expect(menu()).toBe(null);
  });

  it('true: the rest of the page is inert and scroll is locked while open', async () => {
    render(<Fixture modal />);
    await click(button('Actions'));
    expect(button('before').closest('[inert]')).not.toBe(null);
    expect(button('Actions').closest('[inert]')).toBe(null);
    expect(screen.getByRole('menu').closest('[inert]')).toBe(null);
    act(() => screen.getByRole('menu').focus());
    await keys(document, ['Tab']);
    expect(menu()).not.toBe(null);
    await keys(document, ['Escape']);
    expect(menu()).toBe(null);
    expect(button('before').closest('[inert]')).toBe(null);
  });
});

describe('menu Tab and window blur', () => {
  it("tab 'close' (default): Tab closes it, and focus moves on from the trigger", async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    act(() => button('Actions').focus());
    await keys(document, ['Enter']);
    expect(document.activeElement).toBe(menu());
    await keys(document, ['Tab']);
    expect(menu()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'focus-out' }),
    );
    expect(document.activeElement).toBe(button('after'));
  });

  it('the window losing focus closes it with window-blur', async () => {
    const onOpenChange = rs.fn();
    render(<Fixture onOpenChange={onOpenChange} />);
    await click(button('Actions'));
    act(() => {
      window.dispatchEvent(new FocusEvent('blur'));
    });
    expect(menu()).toBe(null);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'window-blur' }),
    );
  });
});
