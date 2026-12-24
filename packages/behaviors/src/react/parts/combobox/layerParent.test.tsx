// Ours: a combobox or autocomplete list nests its layer in the overlay it renders in
// (`useLayerParent`), as a Select does, so the parent closing closes it.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render } from '@testing-library/react';

import { pushLayer } from '../../../behaviors/popups-and-layers/layers';
import { settle } from '../../../testing/input';
import { LayerParentContext } from '../../LayerParentContext';
import * as Autocomplete from '../autocomplete/Autocomplete';
import * as Combobox from './Combobox';

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

const parentLayer = () =>
  pushLayer({
    preset: 'popover',
    element: document.body.appendChild(document.createElement('div')),
    onDismiss: () => undefined,
  });

describe('a list layer under its LayerParentContext', () => {
  it('combobox: closes when the parent layer is removed', async () => {
    const parent = parentLayer();
    const onOpenChange = rs.fn();
    render(
      <LayerParentContext value={() => parent}>
        <Combobox.Root defaultOpen onOpenChange={onOpenChange}>
          <Combobox.Input aria-label='Country' />
          <Combobox.Content>
            <Combobox.Item value='fr'>France</Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      </LayerParentContext>,
    );
    await act(settle);
    expect(onOpenChange).not.toHaveBeenCalled();
    act(() => parent.remove());
    // Upstream has no `parent-close`: the list closes as `imperative`.
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'imperative' }),
    );
  });

  it('autocomplete: closes when the parent layer is removed', async () => {
    const parent = parentLayer();
    const onOpenChange = rs.fn();
    render(
      <LayerParentContext value={() => parent}>
        <Autocomplete.Root defaultOpen onOpenChange={onOpenChange}>
          <Autocomplete.Input aria-label='Brand' />
          <Autocomplete.Content>
            <Autocomplete.Item value='Coca-Cola'>Coca-Cola</Autocomplete.Item>
          </Autocomplete.Content>
        </Autocomplete.Root>
      </LayerParentContext>,
    );
    await act(settle);
    expect(onOpenChange).not.toHaveBeenCalled();
    act(() => parent.remove());
    // Upstream has no `parent-close`: the list closes as `imperative`.
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'imperative' }),
    );
  });
});
