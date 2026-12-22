// Storybook reprints a story's source with Babel's generator, which drops the file's line breaks:
// JSX props land on one long line and nesting loses its parentheses. Re-format it the way Biome
// formats the repo, narrower so the "Show code" panel doesn't scroll. Prettier loads on first use,
// so a page that never opens the code pays nothing.
export const formatSource = async (code: string): Promise<string> => {
  try {
    const [prettier, babel, estree] = await Promise.all([
      import('prettier/standalone'),
      import('prettier/plugins/babel'),
      import('prettier/plugins/estree'),
    ]);
    const formatted = await prettier.format(code, {
      parser: 'babel-ts',
      plugins: [babel, estree],
      printWidth: 80,
      singleQuote: true,
      jsxSingleQuote: true,
      arrowParens: 'avoid',
      trailingComma: 'all',
    });
    // The source is a bare expression (`() => {...}`); Prettier ends it with a statement `;`.
    return formatted.trim().replace(/;$/, '');
  } catch {
    return code;
  }
};
