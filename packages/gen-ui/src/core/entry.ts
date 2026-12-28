/**
 * Checks one catalog entry before it joins a catalog, for entries an agent built: the rules every
 * format needs, and sample props against its schema. What it draws is for behaviors'
 * `checkComponent` to judge, on `guarded(entry)`.
 */
import { checkNodes, type GenUiIssue } from './check';
import type { GenUiComponent } from './define';

/** Names A2UI puts next to a component's props. */
const RESERVED = ['id', 'component', 'children', 'child'];

/**
 * The issues with an entry and with the sample props it must accept; none when it may join.
 * @experimental
 */
export const checkEntry = (
  entry: GenUiComponent,
  samples: readonly Record<string, unknown>[],
): GenUiIssue[] => {
  const at = { id: entry.name, component: entry.name };
  const issues: GenUiIssue[] = RESERVED.filter(prop => prop in entry.props.shape).map(prop => ({
    ...at,
    prop,
    message: `No prop may be named "${prop}": A2UI puts its own next to the props.`,
  }));
  if (!entry.description.trim()) {
    issues.push({
      ...at,
      message: 'It has no description; the model reads it to know when to use it.',
    });
  }
  return issues.concat(
    samples.flatMap((props, index) => {
      const id = `sample-${index + 1}`;
      const node = { id, type: entry.name, props, children: [], actions: [] };
      return checkNodes([node], id, () => false, { components: [entry], actions: [] });
    }),
  );
};
