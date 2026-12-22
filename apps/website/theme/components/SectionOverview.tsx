import { Fragment, type ReactNode } from 'react';

import type { FrontMatterMeta, SidebarData } from '@rspress/core';
import {
  isEqualPath,
  routePathToMdPath,
  usePage,
  usePages,
  useSidebar,
  withBase,
  withSiteOrigin,
} from '@rspress/core/runtime';
import { Link } from '@rspress/core/theme-original';
import { cn } from '@wallarm-org/design-system/utils/cn';

import { PageTag, pageTagOf } from '../PageTag';
import {
  BRAND_SCHEMATICS,
  DOC_MARK,
  DOC_ROUTE,
  PATTERN_SCHEMATICS,
  SCHEMATICS,
  TEMPLATE_SCHEMATICS,
} from './overviewSchematics';
import { SPECIMENS } from './overviewSpecimens';

// Stretched over the card, so the whole card follows the link.
const STRETCHED =
  'cursor-pointer bg-transparent p-0 text-left font-sans-display text-inherit outline-none after:absolute after:inset-0';

/** The card's focus ring (foundations/focus), drawn while its stretched `data-card-link` has focus. */
const CARD_FOCUS = cn(
  'has-[[data-card-link]:focus-visible]:border-border-strong-primary',
  'has-[[data-card-link]:focus-visible]:ring-3 has-[[data-card-link]:focus-visible]:ring-focus-primary',
);

/**
 * One card for every overview page: a white card with a hairline and smooth corners, and inside
 * it, set in from the edge, a gray panel holding the picture. Opened by its stretched link. Hover
 * darkens the hairline and the panel a step; there is no colored border and no arrow. A ring on
 * focus.
 */
const CARD = cn(
  'group/card landing-round relative flex h-full flex-col overflow-hidden border border-border-primary-light bg-bg-surface-1 p-8 transition-colors hover:border-border-primary',
  CARD_FOCUS,
);
/** The panel inside the card: the drafting sheet the picture stands on. */
const PANEL =
  'overview-sheet landing-smooth flex h-[152px] items-center justify-center overflow-hidden rounded-12 bg-bg-light-primary transition-colors group-hover/card:bg-bg-primary';

/** The specimen of a page, whatever its trailing slash or `.html`. */
const specimenOf = (link: string): ReactNode => {
  const route = link.replace(/(\/index)?(\.html)?\/?$/, '');
  return (
    SPECIMENS[route] ??
    SCHEMATICS[route] ??
    TEMPLATE_SCHEMATICS[route] ??
    PATTERN_SCHEMATICS[route] ??
    BRAND_SCHEMATICS[route] ??
    (DOC_ROUTE.test(route) ? DOC_MARK : undefined)
  );
};

/** Docs cards share one small mark, so their panel is low: a band, not a stage. */
const lowPanel = (link: string): boolean => DOC_ROUTE.test(link);

export interface OverviewCard {
  title: string;
  link: string;
  description: string;
  tag?: string;
}

/** Cards under an optional heading: a linkless sidebar group (a component category) has one. */
export interface OverviewGroup {
  title?: string;
  cards: OverviewCard[];
}

type SidebarEntry = SidebarData[number];
type Page = { routePath: string; frontmatter: FrontMatterMeta };

/**
 * The section's sidebar as card groups, in sidebar order, without the overview page itself. A group
 * with a page of its own (Migration guides) is one card; a linkless one becomes a heading.
 */
export function overviewGroups(
  sidebar: SidebarData,
  pages: Page[],
  routePath: string,
  joinLoose = false,
): OverviewGroup[] {
  const card = (text: string, link: string, tag?: string): OverviewCard => ({
    title: text,
    link,
    description: pages.find(p => isEqualPath(p.routePath, link))?.frontmatter.description ?? '',
    tag,
  });
  // Dividers and section headers carry no `text`.
  const cards = (items: SidebarEntry[]): OverviewCard[] =>
    items.flatMap(item => {
      if (!('text' in item)) return [];
      if (item.link) {
        return isEqualPath(item.link, routePath) ? [] : [card(item.text, item.link, item.tag)];
      }
      if (!('items' in item)) return [];
      // A folder with its own overview (Migration guides) is one card that opens it, not a card
      // per page inside.
      const [first] = item.items;
      if (first && 'text' in first && first.text === 'Overview' && first.link) {
        return [card(item.text, first.link)];
      }
      return cards(item.items);
    });

  const groups: OverviewGroup[] = [];
  for (const item of sidebar) {
    if ('items' in item && !item.link) {
      groups.push({ title: item.text, cards: cards(item.items) });
      continue;
    }
    const loose = cards([item]);
    const last = groups.at(-1);
    // A loose page after a titled group starts a row of its own, unless the page asks for it to
    // join that group (What's new after Get Started in Docs).
    if (last && (joinLoose || !last.title)) last.cards.push(...loose);
    else if (loose.length) groups.push({ cards: loose });
  }
  return groups.filter(g => g.cards.length);
}

// As many cards a row as fit at 240px or wider, and never more than four: a card is at least a
// quarter of the row (less the three 16px gaps), so a fifth column cannot open.
export const GRID =
  'm-0 grid grid-cols-[repeat(auto-fill,minmax(max(240px,calc((100%-48px)/4)),1fr))] gap-16 p-0';

// Descriptions are frontmatter text; a card shows their `code` spans as plain words.
const plain = (text: string): string =>
  text.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');

/** `heading` is the card title's level: h3 under a group heading, h2 when the group has none. */
export function SectionCard({ card, heading: H }: { card: OverviewCard; heading: 'h2' | 'h3' }) {
  const specimen = specimenOf(card.link);
  const tag = pageTagOf(card.link, card.tag);
  return (
    <li className='list-none'>
      <div
        data-slot='overview-card'
        // Without a panel to darken, the card itself takes the hover.
        className={cn(CARD, !specimen && 'hover:bg-bg-light-primary')}
      >
        {specimen && (
          <div aria-hidden className={cn(PANEL, lowPanel(card.link) && 'h-[88px]')}>
            {/* Pictures are drawn at full size and shown a little smaller, to fit the compact card. */}
            <div className='flex [zoom:0.85] items-center justify-center'>{specimen}</div>
          </div>
        )}
        <div className='flex flex-1 flex-col gap-4 px-12 pt-16 pb-12'>
          <H className='m-0 flex items-center gap-8 font-sans-display text-lg font-medium tracking-tight text-text-primary'>
            <Link href={withBase(card.link)} data-card-link className={STRETCHED}>
              {card.title}
            </Link>
            {/* The same tag the page wears in the left navigation. */}
            {tag && <PageTag tag={tag} />}
          </H>
          {card.description && (
            <p className='m-0 line-clamp-2 text-sm text-text-primary'>{plain(card.description)}</p>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * One line under a group heading of the Components overview: what the group is for, in plain
 * words. Keyed by the group's title in the sidebar; a group without a line shows only its heading.
 */
const COMPONENT_GROUP_NOTES: Record<string, string> = {
  Actions: 'Buttons and menus that make something happen.',
  Inputs: 'Controls for typing, picking and switching values.',
  'Date & Time': 'Fields and a calendar for dates, ranges and times.',
  'Data Display': 'Tables, lists and formatted values for showing data.',
  Charts: 'Compact charts for the numbers on a card or a dashboard.',
  Status: 'Badges, tags and dots that label a state.',
  Messaging: 'Alerts, banners and toasts that tell the reader something.',
  Overlay: 'Surfaces that open on top of the page.',
  Navigation: 'Ways to move between pages, sections and steps.',
  Layout: 'The frame of a page and the spacing inside it.',
  Pages: 'Whole-screen states: nothing here yet, or something went wrong.',
  'AI Assistant': 'The parts of the Wally chat, from the input to a full conversation.',
  'AI Characters': 'Wally and the agent characters, with their avatars and marks.',
  Typography: 'Headings, text and code.',
  Loading: 'Spinners, progress bars and placeholders for content on its way.',
  Primitives: 'Small building blocks the other components are made of.',
};

/** A group's anchor: its title in lowercase words joined by hyphens (`Date & Time` is `date-time`). */
const anchorOf = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The line of a group, only for groups of component pages. */
const groupNote = (group: OverviewGroup): string | undefined =>
  group.title && group.cards[0]?.link.startsWith('/components/')
    ? COMPONENT_GROUP_NOTES[group.title]
    : undefined;

/**
 * A section's landing page: a card per page of the section's sidebar, with its frontmatter
 * description. Reads both from the Rspress runtime, so a page added to a section's `_meta.json`
 * shows up here too.
 */
export function SectionOverview({ joinLoose }: { joinLoose?: boolean }) {
  const { routePath } = usePage().page;
  const groups = overviewGroups(useSidebar(), usePages().pages, routePath, joinLoose);

  // Truthy check: a boolean define in builds, a string env var under Rstest.
  if (import.meta.env.SSG_MD) {
    return (
      <>
        {groups.map(g => (
          <Fragment key={g.title ?? g.cards[0]?.link}>
            {g.title && <h2>{g.title}</h2>}
            {groupNote(g) && <p>{groupNote(g)}</p>}
            <ul>
              {g.cards.map(c => (
                <li key={c.link}>
                  <a href={withSiteOrigin(routePathToMdPath(c.link))}>{c.title}</a>
                  {c.description && `: ${c.description}`}
                </li>
              ))}
            </ul>
          </Fragment>
        ))}
      </>
    );
  }
  return (
    <div className='rp-not-doc my-24 flex flex-col gap-48'>
      {groups.map(g => (
        <section key={g.title ?? g.cards[0]?.link} className='flex flex-col gap-20'>
          {g.title && (
            <div className='flex flex-col gap-4'>
              <h2
                // An anchor, so the group can be linked to (HeadingLink shows its copy button).
                id={anchorOf(g.title)}
                className='m-0 scroll-mt-80 font-sans-display text-[24px] leading-[32px] font-medium tracking-tight text-text-primary'
              >
                {g.title}
              </h2>
              {groupNote(g) && <p className='m-0 text-base text-text-primary'>{groupNote(g)}</p>}
            </div>
          )}
          <ul className={GRID}>
            {g.cards.map(c => (
              <SectionCard key={c.link} card={c} heading={g.title ? 'h3' : 'h2'} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// Rspress injects markdown.globalComponents as default imports.
export default SectionOverview;
