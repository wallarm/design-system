import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { cn } from '@wallarm-org/design-system/utils/cn';

const FACES = [
  {
    name: 'Geist',
    cls: 'font-sans',
    font: 'font-sans',
    use: 'Everything you read: titles, body text, labels.',
  },
  {
    name: 'Geist Mono',
    cls: 'font-mono',
    font: 'font-mono',
    use: 'Code, IDs, hashes and paths.',
  },
];

/**
 * The two typefaces of the system side by side: a large sample on the canvas, then the name,
 * the class and what the face is for.
 */
export function TypeFaces() {
  // The Markdown output keeps the faces as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {FACES.map(face => (
          <li key={face.name}>
            {face.name} (<code>{face.cls}</code>): {face.use}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div data-slot='type-faces' className='rp-not-doc grid grid-cols-1 gap-16 sm:grid-cols-2'>
      {FACES.map(face => (
        <div
          key={face.name}
          className='overflow-hidden rounded-12 border border-border-primary-light'
        >
          <div
            aria-hidden
            className={cn(
              'doc-canvas flex h-[200px] flex-col items-center justify-center gap-12 text-text-primary',
              face.font,
            )}
          >
            <span className='text-[88px] leading-[88px] font-medium'>Ag</span>
            <span className='text-sm text-text-secondary'>ABCDEFG abcdefg 0123456789</span>
          </div>
          <div className='flex flex-col gap-4 border-t border-border-primary-light bg-bg-surface-1 px-16 py-12'>
            <div className='flex items-center justify-between gap-12'>
              <span className='text-sm font-medium text-text-primary'>{face.name}</span>
              <InlineCodeSnippet code={face.cls} size='sm' />
            </div>
            <span className='text-sm text-text-primary'>{face.use}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

TypeFaces.displayName = 'TypeFaces';

// Rspress injects markdown.globalComponents as default imports.
export default TypeFaces;
