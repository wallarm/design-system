// A toggle group: toggle buttons with aria-pressed in a named role="group",
// one tab stop and arrows between them, as Ark and Radix build it. The APG has
// no pattern of its own for it; the items are APG toggle buttons and the
// roving follows the APG toolbar, so it nests inside a toolbar.
import { hasBoolean, isDisabledElement, isGone, isRtl, withRole } from './aria';
import { type Composite, checkNavigation, checkTabStop, enter, returnTo } from './composite';
import { arrowsFor, findWidget, type PatternContext, requireName } from './patternContext';
import { checkToggles } from './patternControls';

/** Toggle group: a name, aria-pressed on every button, one tab stop, arrows, Space and Enter toggle. */
async function toggleGroup(context: PatternContext) {
  const group = findWidget(context, ['group']);
  if (!group) {
    context.problem(
      context.root,
      "has no element with role group, so it isn't a toggle group (APG toolbar).",
    );
    return;
  }
  requireName(context, group, 'toolbar');
  const composite: Composite = {
    container: group,
    items: () => withRole(group, ['button']).filter(el => !isGone(el)),
    noun: 'toggle button',
    source: 'toolbar',
  };
  const items = composite.items();
  for (const item of items) {
    if (!hasBoolean(item, 'aria-pressed')) {
      context.problem(
        item,
        `has no aria-pressed; a toggle button is pressed, "true", or not, "false" (APG button).`,
      );
    }
  }
  const enabled = items.filter(el => !isDisabledElement(el));
  // Every item disabled: no tab stop, nothing to press.
  checkTabStop(context, composite, enabled.length > 0);
  if (!enabled.length) {
    return;
  }
  // role="group" takes no aria-orientation, so the layout's data-orientation says which arrows move.
  const orientation =
    group.getAttribute('data-orientation') === 'vertical' ? 'vertical' : 'horizontal';
  const arrows = arrowsFor(orientation, isRtl(group));
  const start = await enter(context, composite);
  await checkNavigation(context, composite, {
    next: [arrows.next],
    previous: [arrows.previous],
    homeEnd: false,
  });
  await returnTo(context, composite, start, arrows);
  const button = start && !isDisabledElement(start) ? start : enabled[0]!;
  for (const key of ['Space', 'Enter']) {
    await checkToggles(context, button, key, () => button.getAttribute('aria-pressed') ?? '', {
      name: 'aria-pressed',
      source: 'button',
    });
  }
}

export { toggleGroup };
