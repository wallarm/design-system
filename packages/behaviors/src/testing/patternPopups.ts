// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The patterns that open over the page: menu (with its menu button),
// dialog, alert dialog, combobox and tooltip. Each checks the open popup and its
// trigger, drives its keys, and opens it again when a key closed it.
import {
  byId,
  describe,
  focusables,
  ids,
  isDisabledElement,
  isRtl,
  roleOf,
  tabStops,
  withRole,
} from './aria';
import {
  type Composite,
  checkNavigation,
  checkTabStop,
  checkTypeahead,
  currentItem,
  expectStep,
  returnTo,
} from './composite';
import {
  arrowsFor,
  checkOwned,
  findWidget,
  isShown,
  orientationOf,
  type PatternContext,
  popupOf,
  requireName,
  rootOf,
  triggerOf,
} from './patternContext';
import { menuItemRoles, ownItems } from './patternLists';

// Presses `key` on the trigger, and checks it opened the popup with focus inside.
async function reopen(
  context: PatternContext,
  trigger: Element,
  key: string,
  roles: string[],
  source: string,
) {
  if (context.doc.activeElement !== trigger) {
    return undefined;
  }
  await context.press(key);
  const popup = popupOf(trigger, roles);
  if (!popup || !isShown(popup)) {
    context.problem(trigger, `${key} should open its ${roles[0]} (APG ${source}).`);
    return undefined;
  }
  context.watch(popup);
  if (!popup.contains(context.doc.activeElement)) {
    context.problem(
      popup,
      `opened with ${key}, but focus stayed on ${describe(context.doc.activeElement)}; it moves into the ${roles[0]} (APG ${source}).`,
    );
  }
  return popup;
}

// Escape closes the popup and returns focus to its trigger.
async function checkEscape(
  context: PatternContext,
  popup: Element,
  trigger: Element | undefined,
  source: string,
) {
  await context.press('Escape');
  const now = (popup.id && context.doc.getElementById(popup.id)) || popup;
  if (isShown(now)) {
    context.problem(popup, `Escape should close it (APG ${source}).`);
    return false;
  }
  const active = context.doc.activeElement;
  if (trigger && active !== trigger) {
    context.problem(
      trigger,
      `focus should return here when Escape closes ${describe(popup)}, but went to ${describe(active)} (APG ${source}).`,
    );
  }
  return true;
}

/** Menu: an open menu and its button, items with their states, arrows, Home and End, typeahead, Escape and Enter. */
async function menu(context: PatternContext) {
  const popup = findWidget(context, ['menu']);
  if (!popup || !isShown(popup)) {
    context.problem(context.root, 'has no open menu; open it before checking the menu pattern.');
    return;
  }
  context.watch(popup);
  const trigger = triggerOf(popup);
  if (trigger) {
    context.watch(trigger);
    if (!['menu', 'true'].includes(trigger.getAttribute('aria-haspopup') ?? '')) {
      context.problem(
        trigger,
        `opens a menu, so it has aria-haspopup="menu" or "true" (APG menu button).`,
      );
    }
    if (trigger.getAttribute('aria-expanded') !== 'true') {
      context.problem(
        trigger,
        `has aria-expanded="true" while its menu is open (APG menu button).`,
      );
    }
  }
  checkOwned(context, popup, menuItemRoles, 'menu');
  const items = ownItems(popup);
  if (!items.length) {
    context.problem(popup, "owns no menuitem; a menu's items have role menuitem (APG menu).");
  }
  for (const item of items) {
    const role = roleOf(item);
    const states = role === 'menuitemcheckbox' ? ['true', 'false', 'mixed'] : ['true', 'false'];
    if (role !== 'menuitem' && !states.includes(item.getAttribute('aria-checked') ?? '')) {
      context.problem(item, `has no aria-checked; a ${role} says whether it's checked (APG menu).`);
    }
  }
  const composite: Composite = {
    container: popup,
    items: () => ownItems(popup),
    noun: 'item',
    source: 'menu',
  };
  // Tab leaves a menu, so its items need no tab stop, but never more than one.
  checkTabStop(context, composite, false);
  const active = context.doc.activeElement;
  if (!popup.contains(active) && !active?.hasAttribute('aria-activedescendant')) {
    context.problem(
      popup,
      `is open, but focus is on ${describe(active)}; opening a menu moves focus into it (APG menu button).`,
    );
    return;
  }
  if (!items.length) {
    return;
  }
  const arrows = arrowsFor(orientationOf(context, popup), isRtl(popup));
  const start =
    currentItem(context, composite) ??
    (await expectStep(context, composite, arrows.next, true, undefined));
  await checkNavigation(context, composite, {
    next: [arrows.next],
    previous: [arrows.previous],
    homeEnd: true,
  });
  await checkTypeahead(context, composite, arrows);
  await checkSubmenu(context, composite, arrows);
  await returnTo(context, composite, start, arrows);
  if (!(await checkEscape(context, popup, trigger, 'menu button')) || !trigger) {
    return;
  }
  if (trigger.getAttribute('aria-expanded') === 'true') {
    context.problem(
      trigger,
      `still has aria-expanded="true" after its menu closed (APG menu button).`,
    );
  }
  const reopened = await reopen(context, trigger, 'Enter', ['menu'], 'menu button');
  if (reopened) {
    await checkEnterActivates(context, reopened, trigger);
  }
}

// An item that opens a submenu: the arrow toward it (Right, or Left right to left) opens it with
// focus, or the active descendant, inside; the arrow back closes it with the item current again.
async function checkSubmenu(
  context: PatternContext,
  composite: Composite,
  arrows: { next: string; previous: string },
) {
  const item = composite
    .items()
    .find(
      el =>
        ['menu', 'true'].includes(el.getAttribute('aria-haspopup') ?? '') && !isDisabledElement(el),
    );
  if (!item || arrows.next !== 'ArrowDown') {
    return;
  }
  await returnTo(context, composite, item, arrows);
  if (currentItem(context, composite) !== item) {
    return;
  }
  const [open, close] = isRtl(composite.container)
    ? ['ArrowLeft', 'ArrowRight']
    : ['ArrowRight', 'ArrowLeft'];
  await context.press(open);
  const sub = popupOf(item, ['menu']);
  if (!sub || !isShown(sub) || item.getAttribute('aria-expanded') !== 'true') {
    context.problem(item, `${open} should open its submenu, with aria-expanded="true" (APG menu).`);
    return;
  }
  context.watch(sub);
  const active = context.doc.activeElement;
  const descendant = active?.getAttribute('aria-activedescendant');
  const target = active && descendant ? byId(active, descendant) : null;
  if (!sub.contains(active) && !(target && sub.contains(target))) {
    context.problem(
      sub,
      `opened with ${open}, but focus stayed on ${describe(active)}; it moves into the submenu (APG menu).`,
    );
    // Closed again, so the checks after this one start from the menu.
    await context.press(close);
    return;
  }
  await context.press(close);
  const now = (sub.id && context.doc.getElementById(sub.id)) || sub;
  if (isShown(now) || item.getAttribute('aria-expanded') === 'true') {
    context.problem(sub, `${close} should close the submenu (APG menu).`);
  } else if (currentItem(context, composite) !== item) {
    context.problem(
      item,
      `${close} closed its submenu, but ${describe(context.doc.activeElement)} is current, not this item (APG menu).`,
    );
  }
}

// Enter on a plain item activates it, which runs its action, and closes the
// menu with focus back on the button. The menu opens again after.
async function checkEnterActivates(context: PatternContext, popup: Element, trigger: Element) {
  const composite: Composite = {
    container: popup,
    items: () => ownItems(popup),
    noun: 'item',
    source: 'menu',
  };
  const item = composite
    .items()
    .find(
      el =>
        roleOf(el) === 'menuitem' && !el.hasAttribute('aria-haspopup') && !isDisabledElement(el),
    );
  if (!item) {
    return;
  }
  await returnTo(context, composite, item, {
    next: 'ArrowDown',
    previous: 'ArrowUp',
  });
  if (currentItem(context, composite) !== item) {
    return;
  }
  await context.press('Enter');
  if (isShown(popup)) {
    context.problem(item, 'Enter should activate the item and close the menu (APG menu).');
    return;
  }
  if (context.doc.activeElement !== trigger) {
    context.problem(
      trigger,
      `focus should return here when an item's Enter closes the menu, but went to ${describe(context.doc.activeElement)} (APG menu button).`,
    );
  } else {
    await reopen(context, trigger, 'Enter', ['menu'], 'menu button');
  }
}

// jsdom keeps `inert` as a property and never writes the attribute.
function isInert(el: Element) {
  for (let node: Element | null = el; node; node = node.parentElement) {
    if ((node instanceof HTMLElement && node.inert === true) || node.hasAttribute('inert')) {
      return true;
    }
  }
  return false;
}

// The page, or a part of it: inert, or something to read or use, unlike a
// backdrop or a focus guard.
const isPage = (el: Element) =>
  !el.matches('script, style, template') &&
  (isInert(el) || !!el.textContent?.trim() || tabStops(el).length > 0);

// A modal dialog makes the page behind it inert: its trigger, or without one,
// all the content beside it, or beside the nearest element around it that has
// content beside it, like the page beside a dialog's container.
function isPageInert(popup: Element) {
  const trigger = triggerOf(popup);
  if (trigger) {
    return isInert(trigger);
  }
  for (let node = popup; node.parentElement; node = node.parentElement) {
    const page = [...node.parentElement.children].filter(el => el !== node && isPage(el));
    if (page.length) {
      return page.every(el => isInert(el));
    }
  }
  return false;
}

/**
 * Dialog and alert dialog: a name, focus inside, and Escape. A modal one, one
 * that makes the page behind it inert, also keeps Tab inside and needs
 * `aria-modal="true"`, which goes past the APG's letter: its dialog pattern is
 * modal, and says so only in prose. One that only keeps Tab inside leaves the
 * page usable, so it has no `aria-modal`. A non-modal one, like a popover with
 * role dialog, lets Tab move on.
 */
async function modal(context: PatternContext, role: 'dialog' | 'alertdialog') {
  const source = role === 'dialog' ? 'dialog (modal)' : 'alert dialog';
  const popup = findWidget(context, [role]);
  if (!popup || !isShown(popup)) {
    context.problem(
      context.root,
      `has no open ${role}; open it before checking the ${source} pattern.`,
    );
    return;
  }
  context.watch(popup);
  // Found while open: a popup unmounted on close is out of the page, where its trigger isn't.
  const trigger = triggerOf(popup);
  requireName(context, popup, source);
  if (role === 'alertdialog' && !ids(popup, 'aria-describedby').length) {
    context.problem(
      popup,
      'has no aria-describedby; an alert dialog points it at its message (APG alert dialog).',
    );
  }
  const inside = () => popup.contains(context.doc.activeElement);
  if (!inside()) {
    context.problem(
      popup,
      `is open, but focus is on ${describe(context.doc.activeElement)}; opening a dialog moves focus into it (APG ${source}).`,
    );
    return;
  }
  // A modal dialog keeps Tab and Shift+Tab inside, past the last stop and the
  // first; a non-modal one lets Tab move on, and focus comes back for Escape.
  const active = context.doc.activeElement;
  const first = active instanceof HTMLElement || active instanceof SVGElement ? active : null;
  const pageInert = isPageInert(popup);
  const stops = tabStops(popup).length;
  let trapped = true;
  for (const key of ['Tab', 'Shift+Tab']) {
    const from = context.doc.activeElement;
    let moved = false;
    for (let press = 0; press <= stops && trapped; press++) {
      await context.press(key);
      if (!inside()) {
        trapped = false;
      }
      if (context.doc.activeElement !== from) {
        moved = true;
      }
    }
    if (trapped && !moved && stops > 1) {
      context.problem(
        popup,
        `${key} keeps focus on ${describe(from)}; it moves through the dialog's ${stops} tab stops, wrapping at the ends (APG ${source}).`,
      );
    }
  }
  const modal = pageInert || popup.getAttribute('aria-modal') === 'true';
  if (modal && !trapped) {
    context.problem(
      popup,
      `is modal, but Tab moved focus out of it, to ${describe(context.doc.activeElement)}; it wraps inside (APG ${source}).`,
    );
  }
  if (
    modal &&
    popup.getAttribute('aria-modal') !== 'true' &&
    !(popup instanceof HTMLDialogElement)
  ) {
    context.problem(
      popup,
      `is modal but has no aria-modal="true", which tells screen readers the page behind it is inert (APG ${source}).`,
    );
  }
  let open: Element | undefined = popup;
  if (!isShown(popup)) {
    // A non-modal one, like a popover, may close when Tab moves focus out of
    // it; its trigger opens it again for Escape.
    open = undefined;
    if (trigger) {
      await context.focus(trigger);
      open = await reopen(context, trigger, 'Enter', [role], source);
    }
  } else if (!inside()) {
    await context.act(async () => first?.focus());
  }
  if (open && (await checkEscape(context, open, trigger, source)) && trigger) {
    await reopen(context, trigger, 'Enter', [role], source);
  }
}

const dialog = (context: PatternContext) => modal(context, 'dialog');
const alertdialog = (context: PatternContext) => modal(context, 'alertdialog');

/** Combobox: a name and aria-expanded, Down opening its popup, Down and Up moving the active option, and Escape. A list that's always open skips the open and close keys. */
async function combobox(context: PatternContext) {
  const box = findWidget(context, ['combobox']);
  if (!box) {
    context.problem(context.root, "has no element with role combobox, so it isn't a combobox.");
    return;
  }
  requireName(context, box, 'combobox');
  const expanded = () => box.getAttribute('aria-expanded') === 'true';
  if (!['true', 'false'].includes(box.getAttribute('aria-expanded') ?? '')) {
    context.problem(
      box,
      `has no aria-expanded; a combobox says whether its popup is open, "true" or "false" (APG combobox).`,
    );
  }
  if (!tabStops(box).includes(box)) {
    context.problem(box, "isn't a tab stop; a combobox takes Tab (APG combobox).");
  }
  const wasOpen = expanded();
  // A list shown before the check in the same layer as its input, like a
  // command palette's, is always open: it has no open or close key to check.
  const shownBefore = wasOpen ? popupOf(box, ['listbox', 'grid', 'tree', 'dialog']) : undefined;
  const layerOf = (element: Element) => element.closest('[popover], dialog');
  const alwaysOpen = !!shownBefore && isShown(shownBefore) && layerOf(shownBefore) === layerOf(box);
  await context.focus(box);
  if (!expanded()) {
    await context.press('ArrowDown');
  }
  if (!expanded()) {
    context.problem(
      box,
      'ArrowDown should open its popup, with aria-expanded="true" (APG combobox).',
    );
    return;
  }
  const popup = popupOf(box, ['listbox', 'grid', 'tree', 'dialog']);
  if (!popup || !isShown(popup)) {
    context.problem(
      box,
      'is expanded, but its aria-controls names no open listbox, grid, tree or dialog (APG combobox).',
    );
    return;
  }
  context.watch(popup);
  const kind = roleOf(popup);
  // A combobox's popup is a listbox unless aria-haspopup says otherwise (ARIA: combobox).
  if (kind !== 'listbox' && box.getAttribute('aria-haspopup') !== kind) {
    context.problem(
      box,
      `controls a ${kind}, so it has aria-haspopup="${kind}"; only a listbox popup goes without it (APG combobox).`,
    );
  }
  if (kind === 'listbox') {
    await checkActiveOption(context, box, popup);
    for (const item of withRole(popup, ['treeitem']).slice(0, 1)) {
      context.problem(
        item,
        'is a treeitem inside a listbox, which ARIA lets own only options and groups; a popup of levels is a tree (ARIA).',
      );
    }
  }
  if (kind === 'tree' && withRoleOwned(popup, ['treeitem']).length) {
    // Read from the combobox: a portalled popup sits outside its `dir`.
    await checkCascade(context, popup, isRtl(box));
  }
  if (alwaysOpen) {
    return;
  }
  await context.press('Escape');
  if (expanded()) {
    context.problem(box, 'Escape should close its popup (APG combobox).');
  }
  if (context.doc.activeElement !== box) {
    context.problem(
      box,
      `focus stays here when Escape closes the popup, but went to ${describe(context.doc.activeElement)} (APG combobox).`,
    );
  }
  if (wasOpen && !expanded()) {
    await context.press('ArrowDown');
  }
}

// With a listbox popup, DOM focus stays on the combobox while Down and Up move
// the active option, which aria-activedescendant names.
async function checkActiveOption(context: PatternContext, box: Element, popup: Element) {
  const composite: Composite = {
    container: popup,
    items: () => withRole(popup, ['option']),
    noun: 'option',
    source: 'combobox',
  };
  if (!composite.items().length) {
    return;
  }
  const stays = (key: string) => {
    if (context.doc.activeElement !== box) {
      context.problem(
        box,
        `${key} moved DOM focus to ${describe(context.doc.activeElement)}; it stays on the combobox, with aria-activedescendant naming the option (APG combobox).`,
      );
    }
    return context.doc.activeElement === box;
  };
  if (!currentItem(context, composite)) {
    await context.press('ArrowDown');
    if (!stays('ArrowDown')) {
      return;
    }
  }
  if (!currentItem(context, composite)) {
    context.problem(
      box,
      'ArrowDown should make an option active, with aria-activedescendant (APG combobox).',
    );
    return;
  }
  await expectStep(context, composite, 'ArrowDown', true, undefined);
  if (!stays('ArrowDown')) {
    return;
  }
  await expectStep(context, composite, 'ArrowUp', false, undefined);
  stays('ArrowUp');
}

// The elements with `roles` in `popup` and in what it owns (`aria-owns`): a select's levels in
// panels beside its List part.
const withRoleOwned = (popup: Element, roles: string[]) =>
  [popup, ...ids(popup, 'aria-owns').map(id => byId(popup, id))].flatMap(scope =>
    !scope
      ? []
      : scope !== popup && roles.includes(roleOf(scope))
        ? [scope, ...withRole(scope, roles)]
        : withRole(scope, roles),
  );

// A tree of levels (a cascade select): each level is a group, each treeitem says its depth with
// aria-level, and a treeitem that opens a level has aria-expanded and aria-controls. The arrow
// toward a level (Right, or Left right to left) opens the branch's with one of its treeitems
// active; the arrow back makes the branch active again. A content level is a dialog: see
// `checkContentLevel`.
async function checkCascade(context: PatternContext, popup: Element, rtl: boolean) {
  // A level is a group that owns a treeitem itself: a flat group, or one around levels, is not.
  const groups = withRoleOwned(popup, ['group']).filter(group =>
    withRole(group, ['treeitem']).some(item => item.closest('[role="group"]') === group),
  );
  for (const item of withRoleOwned(popup, ['treeitem'])) {
    if (!/^[1-9]\d*$/.test(item.getAttribute('aria-level') ?? '')) {
      context.problem(
        item,
        'has no aria-level; each treeitem of a cascade says its depth, counting from 1 (ARIA).',
      );
    }
  }
  const all: Composite = {
    container: popup,
    items: () => withRoleOwned(popup, ['treeitem']),
    noun: 'treeitem',
    source: 'combobox',
  };
  for (const item of all.items().filter(el => el.hasAttribute('aria-haspopup'))) {
    if (
      !['true', 'false'].includes(item.getAttribute('aria-expanded') ?? '') ||
      !ids(item, 'aria-controls').length
    ) {
      context.problem(
        item,
        'opens a level, so it has aria-expanded and aria-controls naming the level (ARIA).',
      );
    }
  }
  const [top] = groups;
  if (!top) {
    return;
  }
  const root: Composite = {
    ...all,
    items: () => all.items().filter(item => item.closest('[role="group"]') === top),
  };
  const [open, close] = rtl ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
  await checkBranch(context, root, all, open, close);
  await checkContentLevel(context, root, all, open);
}

const CASCADE_ARROWS = { next: 'ArrowDown', previous: 'ArrowUp' };

// The first enabled top treeitem that opens a level, made the active one.
async function goToOpener(context: PatternContext, root: Composite, dialog: boolean) {
  const item = root
    .items()
    .find(
      el =>
        el.hasAttribute('aria-haspopup') &&
        (el.getAttribute('aria-haspopup') === 'dialog') === dialog &&
        !isDisabledElement(el),
    );
  if (!item) {
    return undefined;
  }
  if (!currentItem(context, root)) {
    await context.press('ArrowDown');
  }
  await returnTo(context, root, item, CASCADE_ARROWS);
  return currentItem(context, root) === item ? item : undefined;
}

async function checkBranch(
  context: PatternContext,
  root: Composite,
  all: Composite,
  open: string,
  close: string,
) {
  const branch = await goToOpener(context, root, false);
  if (!branch) {
    return;
  }
  if (!currentItem(context, root)) {
    await context.press('ArrowDown');
  }
  await context.press(open);
  const level = popupOf(branch, ['group']);
  const now = currentItem(context, all);
  // A level still loading (`aria-busy`, ARIA) has no treeitem to take yet: the branch keeps it.
  if (
    level?.getAttribute('aria-busy') === 'true' &&
    isShown(level) &&
    branch.getAttribute('aria-expanded') === 'true' &&
    now === branch
  ) {
    return;
  }
  if (
    !level ||
    !isShown(level) ||
    branch.getAttribute('aria-expanded') !== 'true' ||
    !now ||
    !level.contains(now)
  ) {
    context.problem(
      branch,
      `${open} should open its level, with aria-expanded="true" and one of its treeitems active (APG combobox).`,
    );
    return;
  }
  await context.press(close);
  if (currentItem(context, all) !== branch) {
    context.problem(
      branch,
      `${close} should make this branch active again, but ${describe(currentItem(context, all))} is (APG combobox).`,
    );
  }
}

// A content level (a treeitem with aria-haspopup="dialog"): the dialog checks, as a non-modal
// popup. The arrow toward it opens it named, with the focus inside; Escape closes the level only,
// with its treeitem active again.
async function checkContentLevel(
  context: PatternContext,
  root: Composite,
  all: Composite,
  open: string,
) {
  const opener = await goToOpener(context, root, true);
  if (!opener) {
    return;
  }
  await context.press(open);
  const level = popupOf(opener, ['dialog']);
  if (!level || !isShown(level) || opener.getAttribute('aria-expanded') !== 'true') {
    context.problem(
      opener,
      `${open} should open its content level, with aria-expanded="true" (APG combobox).`,
    );
    return;
  }
  context.watch(level);
  // Beside the list (a select's List part), the dialog is fine; inside it, it isn't.
  if (level.parentElement?.closest('[role=listbox],[role=tree]')) {
    context.problem(
      level,
      'is a content level: a dialog inside a listbox or tree, which ARIA lets own only items and groups; render the list in a List part beside the level, or exempt "content level".',
    );
  }
  requireName(context, level, 'dialog');
  if (!level.contains(context.doc.activeElement)) {
    context.problem(
      level,
      `opened with ${open}, but focus stayed on ${describe(context.doc.activeElement)}; opening a dialog moves focus into it (APG dialog).`,
    );
    return;
  }
  await context.press('Escape');
  const now = (level.id && context.doc.getElementById(level.id)) || level;
  if (isShown(now)) {
    context.problem(level, 'Escape should close the content level (APG dialog).');
  } else if (currentItem(context, all) !== opener) {
    context.problem(
      opener,
      `focus should return here when Escape closes its content level, but ${describe(currentItem(context, all) ?? context.doc.activeElement)} is current (APG dialog).`,
    );
  }
}

// The open tooltip a trigger in the root names with aria-describedby, else
// the root's own, else the one open in the page: a portal renders it elsewhere.
function findTooltip(context: PatternContext) {
  const { root } = context;
  for (const el of [root, ...root.querySelectorAll('[aria-describedby]')]) {
    for (const id of ids(el, 'aria-describedby')) {
      const tip = byId(el, id);
      if (tip && roleOf(tip) === 'tooltip' && isShown(tip)) {
        return tip;
      }
    }
  }
  return (
    findWidget(context, ['tooltip']) ??
    withRole(context.doc.body, ['tooltip']).find(tip => isShown(tip))
  );
}

/**
 * Tooltip: an id the trigger's aria-describedby names while it's open, no
 * focusable element inside, and Escape closing it with focus left on the
 * trigger. An interactive tooltip may hold focusable elements; exempt
 * "holds a focusable" for one.
 */
async function tooltip(context: PatternContext) {
  const tip = findTooltip(context);
  if (!tip) {
    context.problem(
      context.root,
      'has no open tooltip; open it before checking the tooltip pattern.',
    );
    return;
  }
  context.watch(tip);
  if (!tip.id) {
    context.problem(tip, 'has no id, so no aria-describedby can name it (APG tooltip).');
  }
  for (const el of focusables(tip)) {
    context.problem(
      tip,
      `holds a focusable ${describe(el)}; a tooltip never takes focus, so an interactive one is exempt (APG tooltip).`,
    );
  }
  const trigger = tip.id
    ? [...rootOf(tip).querySelectorAll('[aria-describedby]')].find(
        el => !tip.contains(el) && ids(el, 'aria-describedby').includes(tip.id),
      )
    : undefined;
  if (!trigger) {
    context.problem(
      tip,
      'no element has aria-describedby naming it, so its trigger is not described by it (APG tooltip).',
    );
  } else {
    context.watch(trigger);
    if (context.doc.activeElement !== trigger) {
      await context.focus(trigger);
    }
  }
  const from = context.doc.activeElement;
  await context.press('Escape');
  const now = (tip.id && context.doc.getElementById(tip.id)) || tip;
  if (isShown(now)) {
    context.problem(tip, 'Escape should close it (APG tooltip).');
  } else if (context.doc.activeElement !== from) {
    context.problem(
      tip,
      `Escape closed it but moved focus from ${describe(from)} to ${describe(context.doc.activeElement)}; a tooltip leaves focus where it is (APG tooltip).`,
    );
  }
}

export { alertdialog, combobox, dialog, menu, tooltip };
