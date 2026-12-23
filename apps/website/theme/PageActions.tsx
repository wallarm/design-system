import { useRef, useState } from 'react';

import { useMdUrl } from '@rspress/core/theme-original';
import { Button } from '@wallarm-org/design-system/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@wallarm-org/design-system/DropdownMenu';
import { ArrowUpRight } from '@wallarm-org/design-system/icons/ArrowUpRight';
import { Check } from '@wallarm-org/design-system/icons/Check';
import { ChevronDown } from '@wallarm-org/design-system/icons/ChevronDown';
import { Copy } from '@wallarm-org/design-system/icons/Copy';
import { Link as LinkIcon } from '@wallarm-org/design-system/icons/Link';
import { SplitButton } from '@wallarm-org/design-system/SplitButton';
import { useToast } from '@wallarm-org/design-system/Toast';

import { BrandMark } from './brandMarks';

/**
 * The actions under a page title: copy the page as Markdown, or open it elsewhere. Same behavior
 * as the stock Rspress pair of buttons, drawn with the design system's SplitButton and menu.
 * Rspress mounts this as its `LlmsContainer`; the stock buttons it passes in are dropped.
 */
export function LlmsContainer() {
  const { pathname } = useMdUrl();
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const buttons = useRef<HTMLDivElement>(null);
  if (!pathname) return null;

  const markdownUrl = () => new URL(pathname, window.location.origin).toString();
  const ask = () => `Read ${markdownUrl()}, I want to ask questions about it.`;

  const copyMarkdown = async () => {
    try {
      const response = await fetch(pathname);
      // The .md twin of a page exists only in a built site, not under the dev server.
      if (!response.ok) {
        toast.create({ title: 'Markdown is available in the built site only', type: 'default' });
        return;
      }
      await navigator.clipboard.writeText(await response.text());
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      toast.create({ title: 'Could not copy the page', type: 'error' });
    }
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(markdownUrl());
      toast.create({ title: 'Markdown link copied', type: 'default' });
    } catch {
      toast.create({ title: 'Could not copy the link', type: 'error' });
    }
  };
  const open = (href: string) => window.open(href, '_blank', 'noopener');

  return (
    <div className='rp-not-doc flex' data-slot='page-actions'>
      {/* The menu hangs from the whole pair, not from the small arrow: its left edge meets the
          left edge of "Copy Markdown". */}
      <DropdownMenu
        positioning={{
          placement: 'bottom-start',
          gutter: 4,
          overflowPadding: 4,
          // oxlint-disable-next-line typescript/no-deprecated -- a rect read on each reposition; switching to getAnchorElement changes how Zag tracks and measures the anchor
          getAnchorRect: () => buttons.current?.getBoundingClientRect() ?? null,
        }}
      >
        <SplitButton ref={buttons}>
          <Button variant='outline' color='neutral' size='medium' onClick={copyMarkdown}>
            {copied ? <Check /> : <Copy />}
            Copy Markdown
          </Button>
          <DropdownMenuTrigger asChild>
            <Button variant='outline' color='neutral' size='medium' aria-label='More page actions'>
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
        </SplitButton>
        <DropdownMenuContent className='min-w-[240px]'>
          <DropdownMenuItem onSelect={copyLink}>
            <LinkIcon />
            Copy Markdown link
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => open(markdownUrl())}>
            <ArrowUpRight />
            Open as Markdown
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              open(`https://chatgpt.com/?${new URLSearchParams({ hints: 'search', q: ask() })}`)
            }
          >
            <BrandMark name='chatgpt' />
            Open in ChatGPT
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => open(`https://claude.ai/new?${new URLSearchParams({ q: ask() })}`)}
          >
            <BrandMark name='claude' />
            Open in Claude
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
