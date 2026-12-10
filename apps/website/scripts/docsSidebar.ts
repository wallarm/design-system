import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Two tabs are one sidebar over several URL sections: Docs (get-started, guides, ai) and
// Foundations (brand, foundations). Rspress builds a sidebar per top-level directory from its
// `_meta.json`, so each section of a tab gets the same generated `_meta.json`: the tab's whole
// tree as links. A section's own page order lives in its `_section.json` (hand-written for
// get-started, guides, ai and brand; written by generate.ts for foundations).

type SectionEntry =
  | string
  | { type: 'file'; name: string; label?: string }
  | { type: 'dir'; name: string; label?: string }
  // Already a sidebar link or group (Brand writes its groups by hand): passed through as is.
  | SidebarLink
  | SidebarGroup;

interface SidebarLink {
  type: 'custom-link';
  label: string;
  link: string;
}

interface SidebarGroup {
  type: 'custom-link';
  label: string;
  collapsible: true;
  collapsed: boolean;
  items: (SidebarLink | SidebarGroup)[];
}

/** Docs groups in sidebar order: label and URL section. */
export const DOCS_SECTIONS = [
  { label: 'Get Started', dir: 'get-started' },
  { label: 'Guides', dir: 'guides' },
  { label: 'AI', dir: 'ai' },
] as const;

/** The groups of the Foundations tab in sidebar order: Brand first, then the tokens and rules. */
export const FOUNDATIONS_SECTIONS = [
  { label: 'Brand', dir: 'brand' },
  { label: 'Foundations', dir: 'foundations' },
] as const;

/** The Foundations tab opens on this page: a card per page of both groups. */
const FOUNDATIONS_OVERVIEW: SidebarLink = {
  type: 'custom-link',
  label: 'Overview',
  link: '/foundations/',
};

/** The Docs tab opens on this page: a card per page of its three groups. */
const DOCS_OVERVIEW: SidebarLink = {
  type: 'custom-link',
  label: 'Overview',
  link: '/get-started/',
};

/** Lifted out of Get Started into its own top-level sidebar entry. */
const WHATS_NEW = { name: 'changelog', label: "What's new" };

/** A page's sidebar label: frontmatter `title`, else its first `# ` heading, else the file name. */
export function pageTitle(source: string, fallback: string): string {
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(source)?.[1] ?? '';
  const title = /^title:\s*(.+)$/m.exec(frontmatter)?.[1];
  if (title) return title.trim().replace(/^(["'])(.*)\1$/, '$2');
  return /^#\s+(.+)$/m.exec(source)?.[1]?.trim() ?? fallback;
}

function readTitle(dir: string, name: string): string {
  const file = ['.mdx', '.md'].map(ext => path.join(dir, name + ext)).find(existsSync);
  return file ? pageTitle(readFileSync(file, 'utf8'), name) : name;
}

function readEntries(dir: string): SectionEntry[] {
  const file = ['_section.json', '_meta.json'].map(n => path.join(dir, n)).find(existsSync);
  return file ? (JSON.parse(readFileSync(file, 'utf8')) as SectionEntry[]) : [];
}

function sectionItems(dir: string, route: string, skip: string[] = []): SidebarGroup['items'] {
  return readEntries(dir).flatMap((entry): SidebarGroup['items'] => {
    if (typeof entry !== 'string' && entry.type === 'custom-link') return [entry];
    const item = typeof entry === 'string' ? { type: 'file' as const, name: entry } : entry;
    if (skip.includes(item.name)) return [];
    if (item.type === 'dir') {
      return [
        {
          type: 'custom-link',
          label: item.label ?? item.name,
          collapsible: true,
          collapsed: true,
          items: sectionItems(path.join(dir, item.name), `${route}${item.name}/`),
        },
      ];
    }
    return [
      {
        type: 'custom-link',
        label: item.label ?? readTitle(dir, item.name),
        link: item.name === 'index' ? route : `${route}${item.name}`,
      },
    ];
  });
}

export function buildDocsSidebar(docs: string): (SidebarLink | SidebarGroup)[] {
  const groups = DOCS_SECTIONS.map(
    ({ label, dir }): SidebarGroup => ({
      type: 'custom-link',
      label,
      collapsible: true,
      collapsed: false,
      // One overview for the whole tab (DOCS_OVERVIEW): a group has no overview page of its own.
      items: sectionItems(path.join(docs, dir), `/${dir}/`, [WHATS_NEW.name, 'index']),
    }),
  );
  const whatsNew: SidebarLink = {
    type: 'custom-link',
    label: WHATS_NEW.label,
    link: `/get-started/${WHATS_NEW.name}`,
  };
  const [first, ...rest] = groups;
  return first ? [DOCS_OVERVIEW, first, whatsNew, ...rest] : [DOCS_OVERVIEW, whatsNew];
}

export function buildFoundationsSidebar(docs: string): (SidebarLink | SidebarGroup)[] {
  return [
    FOUNDATIONS_OVERVIEW,
    ...FOUNDATIONS_SECTIONS.map(
      ({ label, dir }): SidebarGroup => ({
        type: 'custom-link',
        label,
        collapsible: true,
        collapsed: false,
        // The tab's overview is the Foundations index, already the first link of the sidebar.
        items: sectionItems(
          path.join(docs, dir),
          `/${dir}/`,
          dir === 'foundations' ? ['index'] : [],
        ),
      }),
    ),
  ];
}

/** Writes each shared sidebar (Docs, Foundations) into every section of its tab. */
export function writeDocsSidebar(docs: string): void {
  const write = (sections: readonly { dir: string }[], sidebar: unknown) => {
    const meta = `${JSON.stringify(sidebar, null, 2)}\n`;
    for (const { dir } of sections) writeFileSync(path.join(docs, dir, '_meta.json'), meta);
  };
  write(DOCS_SECTIONS, buildDocsSidebar(docs));
  write(FOUNDATIONS_SECTIONS, buildFoundationsSidebar(docs));
}
