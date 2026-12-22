import type { DesignSystemMetadata, IconMetadata } from '@wallarm-org/mcp-core';

import { words } from './search-component';

/** Import path of every icon export. */
export const ICONS_IMPORT = '@wallarm-org/design-system/icons';

/**
 * Words people type for an action → the icons that draw it (names are Lucide-style glyph names).
 * Keys are normalized words (see `words`, no stop words); every target must be a real icon
 * (checked by tests).
 */
export const ICON_ALIASES: Record<string, string[]> = {
  delete: ['Trash', 'Trash2'],
  remove: ['Trash', 'Trash2', 'X'],
  close: ['X'],
  dismiss: ['X'],
  cancel: ['X', 'OctagonX'],
  edit: ['Pencil', 'PencilLine'],
  add: ['Plus', 'CirclePlus'],
  create: ['Plus'],
  new: ['Plus'],
  more: ['Ellipsis', 'CircleEllipsis'],
  kebab: ['Ellipsis'],
  overflow: ['Ellipsis'],
  menu: ['Menu', 'Ellipsis'],
  hamburger: ['Menu'],
  reload: ['RefreshCcw'],
  refresh: ['RefreshCcw'],
  warning: ['TriangleAlert'],
  error: ['OctagonAlert', 'OctagonX'],
  success: ['CircleCheck', 'Check'],
  done: ['Check', 'CircleCheck'],
  help: ['CircleHelp'],
  question: ['CircleHelp'],
  notification: ['Bell'],
  logout: ['LogOut'],
  'sign out': ['LogOut'],
  login: ['LogIn'],
  drag: ['GripVertical', 'GripHorizontal'],
  handle: ['GripVertical', 'GripHorizontal'],
  visible: ['Eye'],
  show: ['Eye'],
  hide: ['EyeOff'],
  hidden: ['EyeOff'],
  open: ['ExternalLink'],
  external: ['ExternalLink'],
  clipboard: ['Copy'],
  duplicate: ['Copy'],
  email: ['Mail'],
  time: ['Clock'],
  date: ['Calendar'],
  config: ['Settings', 'SlidersHorizontal'],
  preference: ['Settings', 'SlidersHorizontal'],
  team: ['Users'],
  person: ['User'],
  account: ['User', 'UserRound'],
  lock: ['Lock'],
  unlock: ['LockOpen'],
  home: ['Home'],
};

interface IconResult extends IconMetadata {
  score: number;
}

const hit = (q: string, field: string[]) =>
  field.some(f => f === q || (q.length >= 4 && f.startsWith(q)));

/** Alias phrases (as whole words) in the query → their words and target icons. */
const aliasMatches = (query: string) => {
  const q = ` ${words(query).join(' ')} `;
  return Object.entries(ICON_ALIASES)
    .map(([phrase, targets]) => ({ words: words(phrase), targets }))
    .filter(a => q.includes(` ${a.words.join(' ')} `));
};

/**
 * Icon search over export names (`ArrowUpRight` → arrow, up, right), the `ICON_ALIASES` map and
 * the gallery category. A query word is covered by a name word, or — for an alias word — by the
 * name containing one of its targets (`add user` → `UserPlus`, as `add` → `Plus`). A name match
 * needs every query word; an alias target scores by the share it covers; results under half the
 * best score are dropped.
 */
export function searchIcons(metadata: DesignSystemMetadata, query: string): IconResult[] {
  const q = query
    .toLowerCase()
    .replace(/icon\s*$/, '')
    .replace(/[^a-z0-9]/g, '');
  const qw = words(query).filter(w => w !== 'icon');
  const aliases = aliasMatches(query);
  const scored = (metadata.icons ?? [])
    .map(icon => {
      const nameWords = words(icon.name);
      const covers = (w: string) =>
        hit(w, nameWords) ||
        aliases.some(
          a =>
            a.words.includes(w) &&
            a.targets.some(t => words(t).every(tw => nameWords.includes(tw))),
        );
      // A stand-in only completes a direct hit: "close" alone must not pull in every `*X` icon.
      const direct = qw.some(w => hit(w, nameWords));
      const share = qw.length > 0 && direct ? qw.filter(covers).length / qw.length : 0;
      // An alias target scores by the share of query words its phrases explain.
      const own = aliases.filter(a => a.targets.includes(icon.name)).flatMap(a => a.words);
      const aliasShare = qw.length > 0 ? qw.filter(w => own.includes(w)).length / qw.length : 0;
      let score = 0;
      if (icon.name.toLowerCase() === q) score = 100;
      else if (own.length > 0) score = 90 * Math.max(share, aliasShare);
      else if (share === 1) score = 70 - nameWords.length;
      else if (qw.length > 0 && qw.every(w => covers(w) || hit(w, words(icon.category ?? '')))) {
        score = 30;
      }
      return { ...icon, score: Math.round(score) };
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || a.name.length - b.name.length);
  const best = scored[0]?.score ?? 0;
  return scored.filter(r => r.score >= best / 2);
}

/** `search_icon` text: up to 20 icons with their import, or what to try on a miss. */
export function formatIconResults(metadata: DesignSystemMetadata, query: string): string {
  if (!metadata.icons) {
    return `Icons are not available: @wallarm-org/design-system v${metadata.version} ships no icon list. Upgrade the design system, or read the exports of \`${ICONS_IMPORT}\`.`;
  }
  const results = searchIcons(metadata, query);
  if (results.length === 0) {
    const categories = [...new Set(metadata.icons.map(i => i.category).filter(Boolean))];
    return `No icons found for "${query}". Search by what the glyph draws ("trash", "arrow up", "shield") or a category: ${categories.join(', ')}.\n\nIf the icon really is missing, do not inline an SVG or add an icon library — ask for it to be added to the design system.`;
  }
  const shown = results.slice(0, 20);
  const list = shown
    .map(r => `- \`${r.name}\`${r.category ? ` _(${r.category})_` : ''}`)
    .join('\n');
  const more =
    results.length > shown.length
      ? `\n\n…and ${results.length - shown.length} more — narrow the query.`
      : '';
  return `${list}${more}\n\nImport: \`import { ${shown[0]?.name} } from '${ICONS_IMPORT}'\`. Size with \`size\` (\`xs\`–\`2xl\`, default inherits the font size); pass \`title\` when the icon carries meaning on its own.`;
}
