import type { BehaviorsMetadata, DesignSystemMetadata } from '@wallarm-org/mcp-core';

import { paginate } from './format';
import { call, findSubComponentOwner, getComponent } from './get-component';

const section = (title: string, guarantees: string[] = []) =>
  guarantees.length > 0
    ? `# ${title}\n\nWhat its tests check (\`*\` is any text):\n\n${guarantees.map(g => `- ${g}`).join('\n')}`
    : `# ${title}\n\nThis version lists no guarantees for it.`;

/**
 * `get_component_guarantees`: the test titles of a DS component, a behaviors primitive, or both when
 * they share a name (`Popover`, `popover`). Undefined when neither exists.
 */
export function getGuaranteesText(
  metadata: DesignSystemMetadata,
  behaviors: BehaviorsMetadata | undefined,
  name: string,
  page = 1,
): string | undefined {
  const component =
    getComponent(metadata, name) ?? findSubComponentOwner(metadata, name)?.component;
  const primitive = behaviors?.primitives.find(p => p.name.toLowerCase() === name.toLowerCase());
  const sections = [
    component && section(`${component.name} (design system)`, component.guarantees),
    primitive && section(`${primitive.name} (behaviors primitive)`, primitive.guarantees),
  ].filter(Boolean);
  if (sections.length === 0) return undefined;
  return paginate(sections.join('\n\n'), page, next => call({ component: name, page: next }));
}
