import { createRovingFocus, definePrimitive, slotProps } from '@wallarm-org/behaviors';

// A lab-local primitive (not scanned for an agent surface, as the Canvas examples): a vertical list
// of nav links with one tab stop, on `createRovingFocus`. The DS `useArrowNav`, rebuilt: Up/Down
// wrap (`loop`), Home/End jump, the stop starts on the `aria-current` link (`preferred`) and stays
// on the link reached last (`remember`, the default). Left/Right are left alone by a vertical
// roving focus, so the rail's root hands ArrowRight to the NavPanel.

export interface NavRailState {
  stop: string | null;
  current: string | null;
}

export const navRail = definePrimitive({
  name: 'nav-rail',
  state: (_options: Record<never, never>): NavRailState => ({ stop: null, current: null }),
  controlled: [],
  options: {},
  api: ctx => ({
    roving: createRovingFocus(ctx, {
      key: 'stop',
      orientation: () => 'vertical',
      loop: () => true,
      preferred: state => state.current,
    }),
    setCurrent(key: string, current: boolean) {
      const state = ctx.store.get();
      if (current && state.current !== key) ctx.store.set({ current: key });
      else if (!current && state.current === key) ctx.store.set({ current: null });
    },
  }),
  slots: {
    root: {},
    item: {
      focus: 'roving',
      props: slotProps<{ value: string; current?: boolean }>({ value: true, current: true }),
      attrs: (state, view) => ({
        tabIndex: view.api.roving.tabIndex(state.stop, String(view.key)),
      }),
      on: { keydown: (event, ctx) => ctx.api.roving.keydown(event) },
      bind: (el, ctx) => {
        const key = String(ctx.key);
        ctx.api.setCurrent(key, !!ctx.props.current);
        const leave = ctx.api.roving.register(key, el, { disabled: false });
        return () => {
          ctx.api.setCurrent(key, false);
          leave();
        };
      },
      update: (_el, ctx) => ctx.api.setCurrent(String(ctx.key), !!ctx.props.current),
    },
  },
});
