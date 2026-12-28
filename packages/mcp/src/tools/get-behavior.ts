import type { BehaviorsMetadata } from '@wallarm-org/mcp-core';

import { paginate } from './format';
import { call } from './get-component';
import { resultName, searchPrimitives } from './search-primitive';

/** `get_behavior`: a behavior's exports with signatures. Takes its name or one of its exports'. */
export function getBehaviorText(metadata: BehaviorsMetadata, name: string, page = 1): string {
  const key = name.trim().toLowerCase();
  const behavior =
    metadata.behaviors.find(b => b.name.toLowerCase() === key) ??
    metadata.behaviors.find(b => b.exports.some(e => e.name.toLowerCase() === key));
  if (!behavior) {
    const close = searchPrimitives(metadata, name).slice(0, 3).map(resultName);
    return `Behavior "${name}" not found.${close.length > 0 ? `\n\nDid you mean: ${close.join(', ')}?` : ''}`;
  }
  const line = (signature: string, doc: string) => `- \`${signature}\`${doc ? `: ${doc}` : ''}`;
  const entries = [...new Set(behavior.exports.map(e => e.entry))].map(entry =>
    [
      `## from '@wallarm-org/behaviors${entry.slice(1)}'\n`,
      ...behavior.exports
        .filter(e => e.entry === entry)
        .flatMap(e => [
          line(e.signature, e.doc),
          ...(e.members ?? []).map(m => `  ${line(m.signature, m.doc)}`),
        ]),
    ].join('\n'),
  );
  return paginate([`# ${behavior.name}`, behavior.summary, ...entries].join('\n\n'), page, next =>
    call({ name: behavior.name, page: next }),
  );
}
