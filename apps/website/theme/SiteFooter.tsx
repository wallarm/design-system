import { usePage, withBase } from '@rspress/core/runtime';
import { Link } from '@rspress/core/theme-original';
import { Logo } from '@wallarm-org/design-system/Logo';
import { STORYBOOK_URL } from './storybookRedirect';

const GITHUB_URL = 'https://github.com/wallarm/design-system';

interface FooterLink {
  text: string;
  href: string;
  external?: boolean;
}

/** The whole site once more, as three short lists: what to read, what to build with, where else. */
const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Docs',
    links: [
      { text: 'Get started', href: '/get-started/' },
      { text: 'Guides', href: '/guides/' },
      { text: 'Foundations', href: '/foundations/' },
      { text: 'Patterns', href: '/patterns/' },
      { text: 'AI', href: '/ai/' },
    ],
  },
  {
    title: 'Build',
    links: [
      { text: 'Components', href: '/components/' },
      { text: 'Templates', href: '/templates/' },
      { text: 'Brand', href: '/brand/' },
      { text: 'Playground', href: '/ai/generative-ui-playground' },
    ],
  },
  {
    title: 'More',
    links: [
      { text: "What's new", href: '/get-started/changelog' },
      { text: 'Storybook', href: STORYBOOK_URL, external: true },
      { text: 'GitHub', href: GITHUB_URL, external: true },
    ],
  },
];

const linkClass = 'text-sm text-text-secondary transition-colors hover:text-text-primary';

/**
 * The footer. On the landing page it is one black card that closes the page, the same in both
 * themes and as wide as the cards above it: the logo on the left, the site's sections as three
 * columns on the right, the year and the version under them, and the site's address cut by the
 * bottom edge. The card is always in the dark theme, so everything inside it reads from the dark
 * tokens. Every other page gets one quiet line with the year and the version, nothing else.
 */
export function SiteFooter() {
  const { pageType } = usePage().page;
  if (pageType !== 'home') {
    return (
      <footer
        data-slot='site-footer'
        className='rp-not-doc flex flex-wrap items-center justify-between gap-8 border-t border-border-primary-light px-48 py-16 text-xs text-text-secondary max-lg:px-24 max-sm:px-16'
      >
        <span>© {new Date().getFullYear()} Wallarm</span>
        <span className='font-mono'>v{import.meta.env.DS_VERSION}</span>
      </footer>
    );
  }
  return (
    <footer
      data-slot='site-footer'
      data-anchor='Footer'
      className='rp-not-doc mx-auto -mt-16 w-full max-w-[1344px] px-48 pb-48 max-sm:px-16 max-sm:pb-16'
    >
      <div data-theme='dark' className='site-footer-card rounded-24 px-48 max-sm:px-24'>
        <div aria-hidden='true' className='site-footer-dots' />
        <div className='flex flex-wrap items-start justify-between gap-x-64 gap-y-48 py-64 max-sm:py-48'>
          <a href={withBase('/')} className='flex shrink-0'>
            <Logo
              type='full'
              size='lg'
              color='full-white'
              aria-hidden='true'
              className='opacity-95'
            />
            <span className='sr-only'>Wallarm Design System, home</span>
          </a>
          <nav aria-label='Footer' className='flex flex-wrap gap-x-64 gap-y-32 max-sm:gap-x-48'>
            {COLUMNS.map(column => (
              <div key={column.title} className='flex min-w-[112px] flex-col gap-12'>
                <span className='text-sm font-medium text-text-primary'>{column.title}</span>
                <ul className='m-0 flex list-none flex-col gap-8 p-0'>
                  {column.links.map(link => (
                    <li key={link.href}>
                      {link.external ? (
                        <a href={link.href} className={linkClass}>
                          {link.text}
                        </a>
                      ) : (
                        <Link href={withBase(link.href)} className={linkClass}>
                          {link.text}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className='flex flex-wrap items-center justify-between gap-8 border-t border-white/10 py-24 text-xs text-text-secondary'>
          <span>© {new Date().getFullYear()} Wallarm</span>
          <span className='font-mono'>v{import.meta.env.DS_VERSION}</span>
        </div>
        <div aria-hidden='true' className='site-footer-wordmark'>
          <span>wallarm.design</span>
        </div>
      </div>
    </footer>
  );
}
