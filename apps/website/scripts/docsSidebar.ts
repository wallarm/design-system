import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// The Docs tab is one sidebar over five URL sections. Rspress builds a sidebar per top-level
// directory from its `_meta.json`, so each section gets the same generated `_meta.json`: the whole
// Docs tree as links. A section's own page order lives in its `_section.json` (hand-written for
// get-started, guides and ai; written by generate.ts for foundations and patterns).

type SectionEntry =
  | string
  | { type: 'file'; name: string; label?: string }
  | { type: 'dir'; name: string; label?: string };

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
  { label: 'Foundations', dir: 'foundations' },
  { label: 'Patterns', dir: 'patterns' },
  { label: 'AI', dir: 'ai' },
] as const;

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
      items: sectionItems(path.join(docs, dir), `/${dir}/`, [WHATS_NEW.name]),
    }),
  );
  const whatsNew: SidebarLink = {
    type: 'custom-link',
    label: WHATS_NEW.label,
    link: `/get-started/${WHATS_NEW.name}`,
  };
  const [first, ...rest] = groups;
  return first ? [first, whatsNew, ...rest] : [whatsNew];
}

/** Writes the shared Docs sidebar into every Docs section. */
export function writeDocsSidebar(docs: string): void {
  const meta = `${JSON.stringify(buildDocsSidebar(docs), null, 2)}\n`;
  for (const { dir } of DOCS_SECTIONS) writeFileSync(path.join(docs, dir, '_meta.json'), meta);
}
