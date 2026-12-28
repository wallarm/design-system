// An agent previews an option and a person decides (L4-08). Not upstream's: UI SDK's preview has no
// agent action.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, render, screen, within } from '@testing-library/react';

import { createRovingFocus } from '../behaviors/focus-and-keys/rovingFocus';
import { createPreview, type PreviewReason } from '../behaviors/moving-and-resizing/preview';
import { createChange } from '../kernel/createChange';
import { definePrimitive, slotProps } from '../kernel/definePrimitive';
import type { ChangeDetails } from '../kernel/types';
import { createParts } from '../react/createParts';
import { keys } from '../testing/input';
import { createAgent, createHistory } from './index';
import { offPage } from './registry';

interface DensityState {
  value: string;
  preview: string | null;
  stop: string | null;
  name: string | undefined;
}

interface DensityOptions {
  name?: string;
  onValueChange?: (value: string, details: ChangeDetails<'item-press'>) => void;
  onPreviewChange?: (preview: string | null, details: ChangeDetails<PreviewReason>) => void;
}

const density = definePrimitive({
  name: 'density',
  controlled: ['value', 'preview'],
  options: { name: 'string', value: 'string', preview: 'string' },
  state: (options: DensityOptions): DensityState => ({
    value: 'default',
    preview: null,
    stop: 'default',
    name: options.name,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'stop', preferred: state => state.value }),
      preview: createPreview<DensityState>(ctx, {
        key: 'preview',
        slot: 'option',
        value: () => ctx.store.get().value,
        set: (value, details) => change('preview', value, details),
        choose: (key, details) => change('value', key, details),
      }),
    };
  },
  agent: { actions: { preview: (api, value: string | null) => api.preview.show(value) } },
  slots: {
    root: {
      role: 'radiogroup',
      on: {
        focusout: (event, { el, api }) => {
          if (
            api.preview.dragging() ||
            (event.relatedTarget instanceof Node && el.contains(event.relatedTarget))
          ) {
            return;
          }
          api.preview.clear({ reason: 'focus-out', event });
        },
      },
    },
    option: {
      role: 'radio',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { key, api }) => ({
        type: 'button',
        'aria-checked': state.value === key,
        'data-previewing': state.preview === key ? '' : undefined,
        tabIndex: api.roving.tabIndex(state.stop, String(key)),
      }),
      on: {
        keydown: (event, { api, key }) => {
          if (api.preview.keydown(event, String(key))) return;
          const moved = api.roving.keydown(event);
          if (moved) api.preview.show(moved, { reason: 'list-navigation', event });
        },
      },
      bind: (el, { api, key }) => api.roving.register(String(key), el, { disabled: false }),
    },
    'form-input': { attrs: state => ({ type: 'hidden', name: state.name, value: state.value }) },
  },
});

const Density = createParts(density, { root: 'div', option: 'button', 'form-input': 'input' });

afterEach(() => {
  cleanup();
  offPage.clear();
});

function setup() {
  const agent = createAgent();
  const history = createHistory(agent);
  const onValueChange = rs.fn();
  const onPreviewChange = rs.fn();
  render(
    <form data-testid='form'>
      <Density.Root
        aria-label='Density'
        name='density'
        data-testid='density'
        onValueChange={onValueChange}
        onPreviewChange={onPreviewChange}
      >
        <Density.Option value='default'>Default</Density.Option>
        <Density.Option value='compact'>Compact</Density.Option>
        <Density.Option value='cozy'>Cozy</Density.Option>
        <Density.FormInput />
      </Density.Root>
      <button type='button' data-testid='next'>
        Next
      </button>
    </form>,
  );
  const option = (name: string) =>
    within(screen.getByTestId('density')).getByRole('radio', { name });
  const sent = () => new FormData(screen.getByTestId<HTMLFormElement>('form')).get('density');
  const preview = (value: string | null) =>
    act(() => agent.act({ steps: [{ ref: 'Density', action: 'preview', args: [value] }] }));
  return { agent, history, onValueChange, onPreviewChange, option, sent, preview };
}

describe('a preview an agent proposes', () => {
  it('an agent previews, the person keeps it, and the history has one entry, theirs', async () => {
    const { history, onValueChange, onPreviewChange, option, preview } = setup();
    expect((await preview('compact')).ok).toBe(true);
    expect(onPreviewChange).toHaveBeenCalledWith(
      'compact',
      expect.objectContaining({ reason: 'imperative', source: 'agent' }),
    );
    expect(option('Compact').hasAttribute('data-previewing')).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(history.entries()).toEqual([]);

    act(() => option('Compact').focus());
    await act(() => keys(document, ['Enter']));
    expect(history.entries()).toMatchObject([
      { key: 'value', value: 'compact', source: 'keyboard' },
    ]);
    expect(option('Compact').hasAttribute('data-previewing')).toBe(false);
    history.destroy();
  });

  it.each(['Enter', ' '])('%j on another option chooses that one', async key => {
    const { history, option, sent, preview } = setup();
    await preview('compact');
    act(() => option('Cozy').focus());
    await act(() => keys(document, [key]));
    expect(sent()).toBe('cozy');
    expect(option('Compact').hasAttribute('data-previewing')).toBe(false);
    history.destroy();
  });

  it('a preview nobody kept never reaches the form', async () => {
    const { agent, history, option, sent, preview } = setup();
    const previewed = () => agent.snapshot().find(({ label }) => label === 'Density')?.preview;
    await preview('compact');
    expect(previewed()).toBe('compact');
    expect(sent()).toBe('default');

    act(() => option('Default').focus());
    expect(previewed()).toBe('compact');
    act(() => screen.getByTestId('next').focus());
    expect(previewed()).toBeNull();
    expect(sent()).toBe('default');
    history.destroy();
  });
});
