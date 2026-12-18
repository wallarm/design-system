/**
 * jsdom has no find in page: `onbeforematch` on every element makes the virtualizer add its
 * `hidden="until-found"` stand-ins, as in Chromium. Returns the restore.
 */
export function stubFindInPage(): () => void {
  Object.defineProperty(HTMLElement.prototype, 'onbeforematch', {
    value: null,
    writable: true,
    configurable: true,
  });
  return () => {
    delete (HTMLElement.prototype as { onbeforematch?: unknown }).onbeforematch;
  };
}

/** The Text nodes under `root` that read `text`, stand-ins included. */
export function textNodes(root: Element, text: string): Text[] {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeValue === text) found.push(node as Text);
  }
  return found;
}
