import { afterEach, describe, expect, it, rs } from '@rstest/core';

import {
  activeLayers,
  type Layer,
  lastClosed,
  layerCount,
  pushLayer,
  subscribeLayers,
} from './layers';

const opened: Layer[] = [];
const push = (owner: string, element = document.createElement('div')) => {
  const layer = pushLayer({ preset: 'popover', element, owner, onDismiss: rs.fn() });
  opened.push(layer);
  return layer;
};

afterEach(() => {
  for (const layer of opened.splice(0)) layer.remove();
});

describe('layer queries', () => {
  it('activeLayers lists open layers oldest first with their owner', () => {
    push('dialog');
    const menu = push('menu');
    expect(activeLayers().map(l => l.owner)).toEqual(['dialog', 'menu']);
    menu.remove();
    expect(activeLayers().map(l => l.owner)).toEqual(['dialog']);
  });

  it('layerCount only grows', () => {
    const before = layerCount();
    push('dialog');
    push('menu').remove();
    expect(layerCount()).toBe(before + 2);
  });

  it('subscribeLayers hears each push and remove, until stopped', () => {
    const heard = rs.fn();
    const stop = subscribeLayers(heard);
    const layer = push('popover');
    layer.remove();
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
    push('popover');
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("lastClosed names the removed layer's element until the task ends", async () => {
    const el = document.createElement('div');
    push('popover', el).remove();
    expect(lastClosed()).toBe(el);
    await new Promise(r => setTimeout(r));
    expect(lastClosed()).toBeUndefined();
  });

  it('a second copy sees the same layers', async () => {
    const layer = push('dialog');
    rs.resetModules();
    const copy: typeof import('./layers') = await import('./layers');
    expect(copy.activeLayers).not.toBe(activeLayers);
    expect(copy.activeLayers()).toContain(layer);
  });
});
