// Shows each story's code as written in its `.stories.tsx` (Biome-formatted), not as Storybook's
// CSF transform regenerates it: sets `parameters.docs.source.code` per exported story, which both
// "Show code" on the docs page and the Code panel read first.
// A story is `export const Name: StoryFn<typeof meta> = () => (` or `() => {`, closed by `);` or
// `};` at column 0. `() => ( … )` shows the JSX alone; `() => { … }` shows the whole function.
const STORY = /^export const (\w+): StoryFn<typeof meta> = (\(\) => [({])\n([\s\S]*?)\n([)}]);$/gm;

const dedent = text => {
  const lines = text.split('\n');
  const indent = Math.min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)));
  return lines.map(line => line.slice(indent)).join('\n');
};

module.exports = function storySource(source) {
  const assignments = [...source.matchAll(STORY)].map(([, name, open, body, close]) => {
    const code = open.endsWith('(') ? dedent(body) : `${open}\n${body}\n${close}`;
    return `${name}.parameters = { ...${name}.parameters, docs: { ...${name}.parameters?.docs, source: { ...${name}.parameters?.docs?.source, code: ${JSON.stringify(code)} } } };`;
  });
  return `${source}\n${assignments.join('\n')}\n`;
};
