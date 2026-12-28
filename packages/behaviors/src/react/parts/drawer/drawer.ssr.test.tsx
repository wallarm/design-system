// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// @rstest-environment node
// Ours: on our parts, with the backdrop and the positioner in place (no Portal on a server); the
// `modalAbove`, shortcut and controller cases are left out, as our drawer has none of them.

import { describe, expect, it } from '@rstest/core';
import { renderToString } from 'react-dom/server';

import {
  Backdrop,
  Close,
  Content,
  Description,
  Handle,
  Positioner,
  ResizeHandle,
  Root,
  Title,
  Trigger,
} from './Drawer';

// Runs with no DOM: any access to window or document during render throws.
describe('drawer server rendering', () => {
  const drawer = (open: boolean) => (
    <Root defaultOpen={open} snapPoints={[0.5, 1]} side='start' defaultSize={480}>
      <Trigger>Move goal</Trigger>
      <Backdrop />
      <Positioner>
        <Content>
          <Handle aria-label='Expand' />
          <ResizeHandle aria-label='Resize' />
          <Title>Move goal</Title>
          <Description>Set your daily activity goal.</Description>
          <Close>Cancel</Close>
        </Content>
      </Positioner>
    </Root>
  );

  it('a closed drawer renders its trigger only', () => {
    const html = renderToString(drawer(false));
    expect(typeof window).toBe('undefined');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).not.toContain('role="dialog"');
  });

  it('an open drawer renders its content in place, modal, at its first snap point', () => {
    const html = renderToString(drawer(true));
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('data-snap-point="0.5"');
    expect(html).toContain('<h2');
    // Ours: the size as a variable, and the resize handle as a separator.
    expect(html).toContain('--drawer-size:480px');
    expect(html).toContain('role="separator"');
  });

  it('a logical side renders as its left-to-right edge until the client reads the direction', () => {
    expect(renderToString(drawer(true))).toContain('data-side="left"');
  });
});
