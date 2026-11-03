import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { cn } from '@wallarm-org/design-system/utils/cn';

export interface SurfaceRecipe {
  /** The surface in plain words: "Anchored panel". */
  name: string;
  /** What in the system is built this way. */
  use: string;
  /** The classes that make it, in the order to read them. */
  classes: string[];
  /** The radius and the shadow as CSS, from the tokens. */
  radius: string;
  shadow: string;
  /** The fill: the in-flow surface or the floating one. */
  fill: 'surface-1' | 'surface-2';
}

export interface SurfaceRecipesProps {
  rows: SurfaceRecipe[];
}

const FILL = { 'surface-1': 'bg-bg-surface-1', 'surface-2': 'bg-bg-surface-2' };

/**
 * The surfaces of the system as recipes: a corner, a fill, an edge and a shadow that go
 * together. A card a surface: the surface itself on the canvas, then its name, what is built
 * this way and the classes that make it.
 */
export function SurfaceRecipes({ rows }: SurfaceRecipesProps) {
  // The Markdown output keeps the recipes as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.name}>
            {row.name} ({row.use}): <code>{row.classes.join(' ')}</code>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div data-slot='surface-recipes' className='rp-not-doc grid grid-cols-1 gap-16 sm:grid-cols-2'>
      {rows.map(row => (
        <div
          key={row.name}
          className='overflow-hidden rounded-12 border border-border-primary-light'
        >
          <div aria-hidden className='doc-canvas flex h-[160px] items-center justify-center'>
            <span
              style={{ borderRadius: row.radius, boxShadow: row.shadow }}
              className={cn(
                'flex h-[80px] w-[144px] flex-col justify-center gap-8 border border-border-primary-light px-16',
                FILL[row.fill],
              )}
            >
              <span className='h-2 w-[64px] rounded-full bg-bg-strong-primary' />
              <span className='h-2 w-[96px] rounded-full bg-bg-primary' />
            </span>
          </div>
          <div className='flex flex-col gap-8 border-t border-border-primary-light bg-bg-surface-1 px-16 py-12'>
            <div className='flex flex-col gap-4'>
              <span className='text-sm font-medium text-text-primary'>{row.name}</span>
              <span className='text-sm text-text-primary'>{row.use}</span>
            </div>
            <div className='flex flex-wrap gap-4'>
              {row.classes.map(cls => (
                <InlineCodeSnippet key={cls} code={cls} size='sm' />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

SurfaceRecipes.displayName = 'SurfaceRecipes';

// Rspress injects markdown.globalComponents as default imports.
export default SurfaceRecipes;
