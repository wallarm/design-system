import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';

/** Scroll the real masked viewport; its frame stays outside the mask. */
export function ScrollFadeDemo() {
  if (import.meta.env.SSG_MD) {
    return <p>Use scroll-fade on the viewport to indicate hidden content at its edges.</p>;
  }
  return (
    <div
      data-slot='scroll-fade-demo'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div className='doc-canvas flex items-center justify-center p-24'>
        <div className='w-320 rounded-8 border border-border-primary bg-bg-surface-1 focus-within:ring-2 focus-within:ring-focus-primary'>
          <div
            data-testid='scroll-fade-demo'
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Text-only scroll regions need keyboard focus for native scrolling.
            tabIndex={0}
            role='region'
            aria-label='Scrollable endpoints'
            className='h-192 scroll-fade overflow-y-auto overscroll-contain outline-none'
          >
            {Array.from({ length: 16 }, (_, index) => (
              <div
                key={index}
                className='flex h-32 items-center justify-between px-12 text-sm text-text-primary'
              >
                <span>Endpoint {index + 1}</span>
                <span className='text-text-secondary'>200 OK</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className='flex flex-wrap items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-12 text-sm text-text-primary'>
        <InlineCodeSnippet code='scroll-fade overflow-y-auto' size='sm' />
        <span>Scroll to reveal the hidden edges.</span>
      </div>
    </div>
  );
}

ScrollFadeDemo.displayName = 'ScrollFadeDemo';

// Rspress registers global Markdown components through default imports.
export default ScrollFadeDemo;
