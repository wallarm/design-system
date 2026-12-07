import {
  type ChangeDetails,
  createChange,
  definePrimitive,
  isComposing,
  type Layer,
  pushLayer,
} from '@wallarm-org/behaviors';

export type InlineEditReason = 'input-commit' | 'imperative';

export interface InlineEditOptions {
  value?: string | undefined;
  defaultValue?: string | undefined;
  disabled?: boolean | undefined;
  onValueChange?: ((value: string, details: ChangeDetails<InlineEditReason>) => void) | undefined;
}

export interface InlineEditState {
  value: string;
  draft: string;
  editing: boolean;
  disabled: boolean;
}

/** Text that turns into a field on press: Enter or blur saves, Escape cancels. */
export const inlineEdit = definePrimitive({
  name: 'inline-edit',
  state: (options: InlineEditOptions): InlineEditState => ({
    value: options.value ?? options.defaultValue ?? '',
    draft: '',
    editing: false,
    disabled: false,
  }),
  sync: options => ({ disabled: options.disabled ?? false }),
  options: { value: 'string', disabled: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    // Focus goes back to the preview only when the edit ended from the keyboard, not on a blur.
    let refocus = false;
    const close = (back: boolean) => {
      refocus = back;
      ctx.store.set({ editing: false });
    };
    return {
      edit: () => {
        const { disabled, value } = ctx.store.get();
        if (disabled) return false;
        ctx.store.set({ editing: true, draft: value });
        return true;
      },
      type: (draft: string) => ctx.store.set({ draft }),
      commit: (event?: Event) => {
        const { editing, draft } = ctx.store.get();
        if (!editing) return;
        close(event?.type === 'keydown');
        change('value', draft, { reason: 'input-commit', event });
      },
      cancel: () => close(true),
      setValue: (value: string) => change('value', value, { reason: 'imperative' }),
      takeRefocus: () => {
        const back = refocus;
        refocus = false;
        return back;
      },
    };
  },
  agent: {
    actions: { setValue: (api, value: string) => api.setValue(value) },
    read: state => ({ editing: state.editing }),
  },
  slots: {
    root: {
      role: 'group',
      attrs: (state, view) => ({
        id: view.id('root'),
        'data-state': state.editing ? 'editing' : 'idle',
        'data-disabled': state.disabled ? '' : undefined,
      }),
    },
    preview: {
      role: 'button',
      focus: 'native',
      present: state => !state.editing,
      attrs: (state, view) => ({
        type: 'button',
        id: view.id('preview'),
        // The field's name, then the value it shows.
        'aria-labelledby': `${view.id('root')} ${view.id('preview')}`,
        'aria-disabled': state.disabled || undefined,
        'data-placeholder': state.value === '' ? '' : undefined,
      }),
      press: ctx => {
        ctx.api.edit();
      },
      bind: (el, ctx) => {
        if (ctx.api.takeRefocus()) el.focus();
      },
    },
    input: {
      role: 'textbox',
      focus: 'native',
      present: state => state.editing,
      attrs: (state, view) => ({
        type: 'text',
        value: state.draft,
        'aria-labelledby': view.id('root'),
      }),
      on: {
        input: (event, ctx) => ctx.api.type((event.target as HTMLInputElement).value),
        keydown: (event, ctx) => {
          if (event.key !== 'Enter' || isComposing(event)) return;
          event.preventDefault();
          ctx.api.commit(event);
        },
        blur: (event, ctx) => ctx.api.commit(event),
      },
      bind: (el, ctx) => {
        (el as HTMLInputElement).select();
        el.focus();
        // A layer, so Escape cancels the edit before it reaches a drawer or dialog around it.
        const layer: Layer = pushLayer({
          preset: 'tooltip',
          element: el,
          onDismiss: reason => {
            if (reason === 'escape') ctx.api.cancel();
          },
        });
        return () => layer.remove();
      },
    },
  },
});
