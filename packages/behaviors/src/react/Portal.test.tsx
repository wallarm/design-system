import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { confirm } from '../primitives/dialog/confirm';
import { OverlayHost } from './OverlayHost';
import { Portal, PortalContainerContext } from './Portal';

describe('Portal', () => {
  it('Portal renders into body', () => {
    const { container } = render(
      <Portal>
        <div data-testid='content' />
      </Portal>,
    );
    const content = screen.getByTestId('content');
    expect(content.parentElement).toBe(document.body);
    expect(container.contains(content)).toBe(false);
  });

  it('Portal renders into container', () => {
    const target = document.createElement('section');
    document.body.append(target);
    render(
      <Portal container={target}>
        <div data-testid='content' />
      </Portal>,
    );
    expect(screen.getByTestId('content').parentElement).toBe(target);
    target.remove();
  });

  it('a null container falls back to body', () => {
    render(
      <Portal container={null}>
        <div data-testid='content' />
      </Portal>,
    );
    expect(screen.getByTestId('content').parentElement).toBe(document.body);
  });
});

describe('PortalContainerContext', () => {
  it('a Portal without a container renders into the context container', () => {
    const target = document.body.appendChild(document.createElement('section'));
    render(
      <PortalContainerContext value={target}>
        <Portal>
          <div data-testid='content' />
        </Portal>
      </PortalContainerContext>,
    );
    expect(screen.getByTestId('content').parentElement).toBe(target);
    target.remove();
  });

  it('a Portal inside a portaled one follows its container, a shadow root too', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const shadow = host.attachShadow({ mode: 'open' });
    render(
      <Portal container={shadow}>
        <div data-testid='outer' />
        <Portal>
          <div data-testid='inner' />
        </Portal>
      </Portal>,
    );
    expect(shadow.querySelector('[data-testid="outer"]')).not.toBe(null);
    expect(shadow.querySelector('[data-testid="inner"]')?.parentNode).toBe(shadow);
    host.remove();
  });

  it('an OverlayHost confirm renders into the context container', async () => {
    const target = document.body.appendChild(document.createElement('section'));
    render(
      <PortalContainerContext value={target}>
        <OverlayHost />
      </PortalContainerContext>,
    );
    await act(async () => {
      confirm({ title: 'Delete?' }).catch(() => undefined);
    });
    expect(target.querySelector('[role="alertdialog"]')).not.toBe(null);
    target.remove();
  });
});
