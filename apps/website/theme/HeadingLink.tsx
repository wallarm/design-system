import { useEffect, useRef, useState } from 'react';
import { Button } from '@wallarm-org/design-system/Button';
import { Link as LinkIcon } from '@wallarm-org/design-system/icons/Link';
import { useToast } from '@wallarm-org/design-system/Toast';
import { Tooltip, TooltipContent, TooltipTrigger } from '@wallarm-org/design-system/Tooltip';

const HEADINGS = '.rp-doc h2[id], .rp-doc h3[id], .rp-doc h4[id]';

interface Target {
  id: string;
  left: number;
  top: number;
}

/**
 * Where the heading's text ends on screen: the button sits right after the last word, centred
 * on the letters. The text's box is taller than its letters (it includes room above and below
 * them), so centring on the box leaves the button visibly high. Headings are mostly lowercase,
 * so the optical middle lies between the middle of a capital and the middle of a lowercase
 * letter: a zero-width probe that tall, set on the baseline after the last word, gives the spot
 * at any heading size. It is measured and removed in the same task, so it never paints.
 */
function place(heading: HTMLElement): Target {
  const probe = document.createElement('span');
  probe.style.cssText =
    'display:inline-block;width:0;height:calc((1cap + 1ex) / 2);vertical-align:baseline';
  heading.append(probe);
  const rect = probe.getBoundingClientRect();
  probe.remove();
  return { id: heading.id, left: rect.right + 8, top: rect.top + rect.height / 2 };
}

/**
 * One "copy link to this section" button for the whole page: it appears to the right of the doc
 * heading under the pointer and copies the page address with that heading's anchor. Replaces
 * the stock "#" that showed up to the left of a heading on hover (hidden in global.css).
 */
export default function HeadingLink() {
  const [target, setTarget] = useState<Target | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toast = useToast();

  useEffect(() => {
    const keep = () => clearTimeout(hide.current);
    const leave = () => {
      keep();
      // A beat to travel from the heading to the button.
      hide.current = setTimeout(() => setTarget(null), 200);
    };
    const onOver = (event: MouseEvent) => {
      const heading = (event.target as HTMLElement).closest<HTMLElement>(HEADINGS);
      if (!heading) return;
      keep();
      setTarget(place(heading));
    };
    const onOut = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest(HEADINGS)) leave();
    };
    // The button is fixed to the viewport, so it lets go of the heading on scroll.
    const onScroll = () => setTarget(null);
    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseout', onOut);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      keep();
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  if (!target) return null;

  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${target.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.create({ title: 'Link copied', type: 'success' });
    } catch {
      toast.create({ title: 'Could not copy the link', type: 'error' });
    }
  };

  return (
    <div
      className='rp-not-doc fixed z-30 -translate-y-1/2'
      style={{ left: target.left, top: target.top }}
      onMouseEnter={() => clearTimeout(hide.current)}
      onMouseLeave={() => setTarget(null)}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant='ghost'
            color='neutral'
            size='small'
            aria-label='Copy link to this section'
            onClick={copy}
          >
            <LinkIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Copy link to this section</TooltipContent>
      </Tooltip>
    </div>
  );
}
