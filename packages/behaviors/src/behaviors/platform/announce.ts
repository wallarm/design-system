// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A polite and an assertive live region per document, each made on first use, for text that
// changes without a region of its own, like a canvas zoom key's "Zoom 150%".

/**
 * How urgently a screen reader reads an announcement: `"polite"` waits for a pause, `"assertive"` interrupts.
 * @experimental
 */
type AnnouncePriority = 'polite' | 'assertive';

const regions = new WeakMap<Document, Partial<Record<AnnouncePriority, HTMLElement>>>();
let announcer: ((text: string, priority: AnnouncePriority) => void) | undefined;
const timers = new WeakMap<
  HTMLElement,
  { pending?: ReturnType<typeof setTimeout>; clearing?: ReturnType<typeof setTimeout> }
>();

/**
 * Replaces how text is announced, like in unit tests. Undefined goes back to the live regions.
 * @stable
 */
function setAnnouncer(announce: ((text: string, priority: AnnouncePriority) => void) | undefined) {
  announcer = announce;
}

function regionIn(doc: Document, priority: AnnouncePriority) {
  let found = regions.get(doc);
  if (!found) {
    found = {};
    regions.set(doc, found);
  }
  const existing = found[priority];
  if (existing?.isConnected) return existing;
  const region = doc.createElement('div');
  region.setAttribute('role', priority === 'assertive' ? 'alert' : 'status');
  region.setAttribute('aria-live', priority);
  region.setAttribute('aria-atomic', 'true');
  region.setAttribute('data-announcer', priority);
  region.style.cssText =
    'position:fixed;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  doc.body.append(region);
  found[priority] = region;
  return region;
}

/**
 * Creates both live regions ahead of time, so the first announcement isn't missed by screen
 * readers that only notice regions present before a change.
 * @experimental
 */
function prepareAnnouncements(doc: Document) {
  if (announcer || !doc.body) return;
  regionIn(doc, 'polite');
  regionIn(doc, 'assertive');
}

/**
 * Has screen readers read `text` once they're idle, or at once with `priority: "assertive"`. The
 * same text twice is read twice. The live region empties again after seven seconds.
 * @experimental
 */
function announce(
  text: string,
  {
    priority = 'polite',
    doc = typeof document === 'undefined' ? undefined : document,
  }: { priority?: AnnouncePriority; doc?: Document } = {},
) {
  if (!text) return;
  if (announcer) return announcer(text, priority);
  if (!doc?.body) return;
  const region = regionIn(doc, priority);
  region.textContent = '';
  // Screen readers only notice text that changes after the region exists, and the same text twice
  // only after it was cleared. A newer text replaces one still waiting in the same region.
  const waiting = timers.get(region) ?? {};
  timers.set(region, waiting);
  clearTimeout(waiting.pending);
  clearTimeout(waiting.clearing);
  waiting.pending = setTimeout(() => {
    region.textContent = text;
    // Text left in the region is read again later as page content, by a virtual cursor or
    // read-all, so it goes once there was time to read it.
    waiting.clearing = setTimeout(() => {
      region.textContent = '';
    }, 7000);
  }, 100);
}

export { type AnnouncePriority, announce, prepareAnnouncements, setAnnouncer };
