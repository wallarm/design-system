import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';

import { Dialog, DialogContent } from '../Dialog';
import { Drawer } from './Drawer';
import { DrawerContent } from './DrawerContent';

afterEach(() => rs.restoreAllMocks());

// jsdom does not run CSS. Give both real Ark presence machines the same hold,
// then finish both in one task to guard the synchronous removal dependency.
const animateExit = () => {
  const getComputedStyle = window.getComputedStyle.bind(window);
  rs.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    const style = getComputedStyle(element, pseudo);
    if (element.getAttribute('data-testid')?.match(/--(content|overlay)$/)) {
      Object.defineProperties(style, {
        animationName: {
          get: () =>
            element.getAttribute('data-state') === 'closed' ? 'ds-presence-hold' : 'none',
        },
        animationDuration: { value: '0.15s' },
      });
    }
    return style;
  });
};

const finishExit = async (testId: string, backdropFirst: boolean) => {
  const content = screen.getByTestId(`${testId}--content`);
  const overlay = screen.queryByTestId(`${testId}--overlay`);
  await waitFor(() => expect(content).toHaveAttribute('data-state', 'closed'));
  // Allow presence's rAF to enter unmountSuspended before animationend.
  await act(() => new Promise(resolve => setTimeout(resolve, 50)));
  await act(async () => {
    const nodes = backdropFirst ? [overlay, content] : [content, overlay];
    for (const node of nodes) node?.dispatchEvent(new Event('animationend'));
  });
};

describe.each([
  { name: 'Drawer', Root: Drawer, Content: DrawerContent },
  { name: 'Dialog', Root: Dialog, Content: DialogContent },
])('$name exit completion', ({ Root, Content }) => {
  it.each([
    { modal: true, backdropFirst: true },
    { modal: true, backdropFirst: false },
    { modal: false, backdropFirst: true },
  ])(
    'fires once for modal=$modal, backdropFirst=$backdropFirst',
    async ({ modal, backdropFirst }) => {
      animateExit();
      const onExitComplete = rs.fn();
      const { rerender } = render(
        <Root open modal={modal} overlay={modal} onExitComplete={onExitComplete} data-testid='exit'>
          <Content aria-label='Panel'>Body</Content>
        </Root>,
      );
      rerender(
        <Root
          open={false}
          modal={modal}
          overlay={modal}
          onExitComplete={onExitComplete}
          data-testid='exit'
        >
          <Content aria-label='Panel'>Body</Content>
        </Root>,
      );
      await finishExit('exit', backdropFirst);
      await waitFor(() => expect(screen.queryByTestId('exit--content')).toBeNull());
      expect(screen.queryByTestId('exit--overlay')).toBeNull();
      expect(onExitComplete).toHaveBeenCalledTimes(1);
    },
  );

  it('fires once per level when a nested panel closes before its parent', async () => {
    animateExit();
    const parentExit = rs.fn();
    const childExit = rs.fn();
    const panels = (parentOpen: boolean, childOpen: boolean) => (
      <Root open={parentOpen} onExitComplete={parentExit} data-testid='parent'>
        <Content aria-label='Parent'>
          <Root open={childOpen} onExitComplete={childExit} data-testid='child'>
            <Content aria-label='Child'>Body</Content>
          </Root>
        </Content>
      </Root>
    );
    const { rerender } = render(panels(true, true));
    rerender(panels(true, false));
    await finishExit('child', true);
    await waitFor(() => expect(childExit).toHaveBeenCalledTimes(1));
    expect(parentExit).not.toHaveBeenCalled();
    rerender(panels(false, false));
    await finishExit('parent', false);
    await waitFor(() => expect(parentExit).toHaveBeenCalledTimes(1));
    expect(childExit).toHaveBeenCalledTimes(1);
  });
});
