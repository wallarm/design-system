// Every development message's code. Kept apart from `dev.ts` so the public `DEV_CODES` reaches
// production bundles without pulling the development checks along.

/** A development message's stable code, like `WDS-B020`. @experimental */
export type DevCode = `WDS-B${number}`;

/**
 * Every development message's code with its one-line meaning (R260). A code is never reused for
 * another meaning. `B012` (missing required ARIA) and `B013` (missing required part) are reserved
 * for phase 2 (R260a).
 * @experimental
 */
export const DEV_CODES: Readonly<Record<DevCode, string>> = {
  'WDS-B001': 'A controlled option became undefined; the component keeps its last value.',
  'WDS-B002': 'A controlled change was asked for, and the owner never passed the new value back.',
  'WDS-B003': 'Both an option and its `default` option were passed.',
  'WDS-B004': "A change's event is not one its reason lists.",
  'WDS-B005': 'An option is ignored in the mode the component is in.',
  'WDS-B006': 'List or menu data has entries that cannot render; they are left out.',
  'WDS-B007':
    'Two items of one list share a value; arrow keys skip one and choosing it picks the other.',
  'WDS-B008':
    "preventDefault() in a change callback stopped the browser's default, not the change.",
  'WDS-B010': 'A control has no accessible name.',
  'WDS-B011': 'A label names no element.',
  'WDS-B020': 'A part was made for a slot the primitive does not have.',
  'WDS-B021': 'A slot handles an event the adapter does not know.',
  'WDS-B022': 'A consumer `id` on a part whose id other parts reference.',
  'WDS-B023': "A slot's `attrs` set an attribute the kernel owns.",
  'WDS-B024': 'A part that inherits a required prop is outside the part it inherits from.',
  'WDS-B025': 'A slot with a focusable role declares no `focus`.',
  'WDS-B026': 'A part is outside its Root or the part it belongs to.',
  'WDS-B027': '`asChild` needs a single React element child.',
  'WDS-B028': "A hand-written part sets a role other than its slot's.",
  'WDS-B029': "A part can't take focus the way its slot says.",
  'WDS-B030': 'A controller method was called before its component attached.',
  'WDS-B031': "An action failed; its error is in the part's state.",
  'WDS-B032': "A controller method needs an option the component doesn't have; it does nothing.",
  'WDS-B040': 'An overlay opened, and no host renders it.',
  'WDS-B041': "A popup's content renders inside a form.",
  'WDS-B050':
    'A `data-agent-*` attribute is one or two letters off an agent mark, so it does nothing.',
  'WDS-B051': "`registerTools` couldn't register a tool with the browser's WebMCP.",
  'WDS-B060': 'A shortcut is registered twice in the same scope; the newest one wins.',
  'WDS-B070':
    'Chart data is not what the utility expects (mixed x types, a repeated x, an invalid time).',
};
