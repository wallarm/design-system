// Hand choices the lab-ds-halves codemod (scripts/lab-ds-halves.ts) applies when it writes a DS
// half, so `--check` stays deterministic. Keyed by the lab stories file, from src/lab/components.

/**
 * A DS-story helper the codemod would otherwise copy as is (it takes props, so it is not a static
 * wrapper to inline): every `<Name />` of the DS half, with no props, becomes `jsx`.
 */
export const DS_HALF_SUBSTITUTIONS: Record<
  string,
  Record<string, { jsx: string; reason: string }>
> = {
  'Dialog/Dialog.stories.tsx': {
    ContentPlaceholder: {
      jsx: '<div className={placeholder} />',
      reason: 'the lab file already has the same 200px box as the `placeholder` class',
    },
  },
};
