import { isEqualPath, routePathToMdPath, usePages, withSiteOrigin } from '@rspress/core/runtime';

import { GRID, SectionCard } from './SectionOverview';

/** A page linked from a Related section, with the note that says why it is related. */
export interface RelatedLink {
  text: string;
  link: string;
  note?: string;
}

/**
 * The Related section of a page: the same cards as an overview, one per linked page, instead of
 * a list of links. A card says why the page is related when the guideline gave a reason, and
 * falls back to the page's own description.
 */
export function RelatedCards({ links }: { links: RelatedLink[] }) {
  const { pages } = usePages();
  const cards = links.map(({ text, link, note }) => {
    const page = pages.find(p => isEqualPath(p.routePath, link))?.frontmatter;
    return {
      // The page's own name, so a card reads the same here as on its overview.
      title: page?.title ?? text,
      link,
      description: note ?? page?.description ?? '',
    };
  });

  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {cards.map(c => (
          <li key={c.link}>
            <a href={withSiteOrigin(routePathToMdPath(c.link))}>{c.title}</a>
            {c.description && `: ${c.description}`}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className='rp-not-doc' data-slot='related-cards'>
      <ul className={GRID}>
        {cards.map(c => (
          <SectionCard key={c.link} card={c} heading='h3' />
        ))}
      </ul>
    </div>
  );
}

RelatedCards.displayName = 'RelatedCards';

export default RelatedCards;
