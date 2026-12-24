import type { BehaviorsMetadata } from '@wallarm-org/mcp-core';

import type { SkillPage } from '../behaviors';
import { paginate } from './format';

type Page = BehaviorsMetadata['guides'][number] | SkillPage;

const topicList = (pages: Page[]) => pages.map(g => `- \`${g.topic}\` — ${g.title}`).join('\n');

/** `get_behaviors_guide`: a guide or a page of the `wallarm-ui` skill; no topic lists them all. */
export function getBehaviorsGuideText(
  guides: BehaviorsMetadata['guides'],
  skill: SkillPage[],
  topic?: string,
  page = 1,
): string {
  const pages: Page[] = [...skill, ...guides];
  if (!topic) {
    return `# Behaviors guides\n\nStart with \`skill\` (the wallarm-ui skill), then the pages it points to.\n\n${topicList(pages)}`;
  }
  const key = topic
    .trim()
    .toLowerCase()
    .replace(/^references\//, 'skill/')
    .replace(/\.md$/, '');
  // A bare reference name (`create-component`) finds `skill/create-component`.
  const found = pages.find(g => g.topic === key) ?? pages.find(g => g.topic === `skill/${key}`);
  if (!found) return `Topic "${topic}" not found. Topics:\n\n${topicList(pages)}`;
  return paginate(
    `# ${found.title}\n\n${found.text}`,
    page,
    next => `\`{ topic: '${found.topic}', page: ${next} }\``,
  );
}
