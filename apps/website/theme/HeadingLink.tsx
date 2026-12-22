import { type ComponentProps, useEffect, useRef, useState } from 'react';

import { Button } from '@wallarm-org/design-system/Button';
import { Copyable, useCopyable } from '@wallarm-org/design-system/Copyable';
import { Check } from '@wallarm-org/design-system/icons/Check';
import { Link as LinkIcon } from '@wallarm-org/design-system/icons/Link';
import { createPortal } from 'react-dom';

// Every heading of a page that has an anchor: the headings of running text and of overview groups.
const HEADINGS = '.rp-doc h2[id], .rp-doc h3[id], .rp-doc h4[id]';

/**
 * The button itself: a link icon, and a tick for a moment after the link was copied. The icon is
 * the button's own child, not a wrapper around it: that is how Button knows it holds an icon
 * alone and stays square. `Copyable` hands it the click and the tooltip through its props.
 */
function LinkButton(props: ComponentProps<typeof Button>) {
  const { copied } = useCopyable();
  return (
    <Button
      {...props}
      variant='ghost'
      color='neutral'
      size='small'
      aria-label='Copy link to this section'
    >
      {copied ? <Check /> : <LinkIcon />}
    </Button>
  );
}

interface Target {
  heading: HTMLElement;
  id: string;
  left: number;
  top: number;
}

/**
 * Where the heading's text ends on the page: the button sits right after the last word, centred
 * on the letters. The text's box is taller than its letters (it includes room above and below
 * them), so centring on the box leaves the button visibly high. Headings are mostly lowercase,
 * so the optical middle lies between the middle of a capital and the middle of a lowercase
 * letter: a zero-width probe that tall, set on the baseline after the last word, gives the spot
 * at any heading size. It is measured and removed in the same task, so it never paints.
 *
 * The spot is in page coordinates, not screen ones: the button is laid out in the document and
 * scrolls with its heading, so scrolling never has to move or hide it.
 */
function place(heading: HTMLElement): Target {
  const probe = document.createElement('span');
  probe.style.cssText =
    'display:inline-block;width:0;height:calc((1cap + 1ex) / 2);vertical-align:baseline';
  heading.append(probe);
  const rect = probe.getBoundingClientRect();
  probe.remove();
  return {
    heading,
    id: heading.id,
    left: rect.right + 8 + window.scrollX,
    top: rect.top + rect.height / 2 + window.scrollY,
  };
}

/**
 * One "copy link to this section" button for the whole site: it appears to the right of the
 * heading under the pointer and copies the page address with that heading's anchor. Replaces
 * the stock "#" that showed up to the left of a heading on hover (hidden in global.css).
 *
 * The copy is confirmed in the button itself: its icon turns into a tick and the tooltip says
 * "Link copied" for a moment. No toast.
 *
 * It must hold still. It shows when the pointer enters a heading, stays while the pointer is on
 * the heading or the button, and goes a beat after the pointer has left both. Nothing else hides
 * it: not scrolling, not moving within the heading, not crossing from the heading to the button.
 */
export default function HeadingLink() {
  const [target, setTarget] = useState<Target | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const button = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const keep = () => clearTimeout(hide.current);
    const leave = () => {
      keep();
      // A beat to travel between the heading and the button.
      hide.current = setTimeout(() => setTarget(null), 200);
    };
    const headingOf = (node: EventTarget | null) =>
      node instanceof Element ? node.closest<HTMLElement>(HEADINGS) : null;
    const onButton = (node: EventTarget | null) =>
      node instanceof Node && !!button.current?.contains(node);

    const onOver = (event: MouseEvent) => {
      if (onButton(event.target)) return keep();
      const heading = headingOf(event.target);
      if (!heading) return;
      keep();
      // The same heading again (the pointer moved between its words): nothing to do.
      setTarget(current => (current?.heading === heading ? current : place(heading)));
    };
    const onOut = (event: MouseEvent) => {
      const from = headingOf(event.target) ?? (onButton(event.target) ? button.current : null);
      if (!from) return;
      // Still on the heading or the button: the pointer only crossed between their parts.
      const to = event.relatedTarget;
      if (onButton(to) || (headingOf(to) && headingOf(to) === headingOf(event.target))) return;
      leave();
    };
    // The page was laid out anew, so the measured spot is stale.
    const onResize = () => setTarget(null);
    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseout', onOut);
    window.addEventListener('resize', onResize);
    return () => {
      keep();
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // The heading left the page (a route change): the button goes with it.
  if (!target?.heading.isConnected) return null;

  const link = () => `${window.location.origin}${window.location.pathname}#${target.id}`;

  return createPortal(
    <div
      ref={button}
      className='rp-not-doc absolute z-30 -translate-y-1/2'
      style={{ left: target.left, top: target.top }}
    >
      <Copyable
        text={link}
        tooltip={{ idle: 'Copy link to this section', copied: 'Link copied' }}
        resetDelay={1500}
      >
        <LinkButton />
      </Copyable>
    </div>,
    document.body,
  );
}
