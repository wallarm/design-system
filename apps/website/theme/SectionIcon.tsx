import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Layers,
  LayoutTemplate,
  Play,
  Shapes,
  Workflow,
} from '@wallarm-org/design-system/icons';

/**
 * The icon of a link in the search: it says where the link leads, not what kind of hit it is.
 * One icon a section, the same in the list of sections and beside every result from it, so the
 * reader learns six pictures once:
 * - Docs (get started, guides, AI): an open book, something to read.
 * - Foundations and Brand: layers, what everything stands on.
 * - Components: shapes, the single parts.
 * - Patterns: a flow, parts wired together.
 * - Templates: a page layout, the whole screen.
 * - Playground: play, try it live.
 * A link that leaves the site wears an arrow; a page outside these sections, a plain page.
 */
const SECTIONS: [RegExp, typeof FileText][] = [
  [/\/(get-started|guides|ai)(\/|\.|#|$)/, BookOpen],
  [/\/(foundations|brand)(\/|\.|#|$)/, Layers],
  [/\/components(\/|\.|#|$)/, Shapes],
  [/\/patterns(\/|\.|#|$)/, Workflow],
  [/\/templates(\/|\.|#|$)/, LayoutTemplate],
  [/\/playground(\/|\.|#|$)/, Play],
];

export function SectionIcon({ link }: { link: string }) {
  if (/^https?:/.test(link)) return <ArrowUpRight />;
  const Icon = SECTIONS.find(([route]) => route.test(link))?.[1] ?? FileText;
  return <Icon />;
}

SectionIcon.displayName = 'SectionIcon';
