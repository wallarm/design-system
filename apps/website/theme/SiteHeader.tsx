import { useEffect, useState, useSyncExternalStore } from 'react';
import { useDark, usePage, withBase } from '@rspress/core/runtime';
import { Link, useThemeState } from '@rspress/core/theme-original';
import { Button } from '@wallarm-org/design-system/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@wallarm-org/design-system/DropdownMenu';
import { AudioWaveform } from '@wallarm-org/design-system/icons/AudioWaveform';
import { Bot } from '@wallarm-org/design-system/icons/Bot';
import { GithubNeutral } from '@wallarm-org/design-system/icons/GithubNeutral';
import { Menu } from '@wallarm-org/design-system/icons/Menu';
import { Moon } from '@wallarm-org/design-system/icons/Moon';
import { Sun } from '@wallarm-org/design-system/icons/Sun';
import { User } from '@wallarm-org/design-system/icons/User';
import { Logo } from '@wallarm-org/design-system/Logo';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { ToggleButton } from '@wallarm-org/design-system/ToggleButton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@wallarm-org/design-system/Tooltip';
import { cn } from '@wallarm-org/design-system/utils/cn';
import nav from '../docs/_nav.json';
import { LandingSearch } from './landing/LandingSearch';
import { SiteFeedback } from './SiteFeedback';
import { onSoundChange, play, setSoundEnabled, soundEnabled } from './sound';
import { STORYBOOK_URL } from './storybookRedirect';

const GITHUB_URL = 'https://github.com/wallarm/design-system';

const STORYBOOK_PATH =
  'M16.71.243l-.12 2.71a.18.18 0 00.29.15l1.06-.8.9.7a.18.18 0 00.28-.14l-.1-2.76 1.33-.1a1.2 1.2 0 011.279 1.2v21.596a1.2 1.2 0 01-1.26 1.2l-16.096-.72a1.2 1.2 0 01-1.15-1.16l-.75-19.797a1.2 1.2 0 011.13-1.27L16.7.222zM13.64 9.3c0 .47 3.16.24 3.59-.08 0-3.2-1.72-4.89-4.859-4.89-3.15 0-4.899 1.72-4.899 4.29 0 4.45 5.999 4.53 5.999 6.959 0 .7-.32 1.1-1.05 1.1-.96 0-1.35-.49-1.3-2.16 0-.36-3.649-.48-3.769 0-.27 4.03 2.23 5.2 5.099 5.2 2.79 0 4.969-1.49 4.969-4.18 0-4.77-6.099-4.64-6.099-6.999 0-.97.72-1.1 1.13-1.1.45 0 1.25.07 1.19 1.87z';

export interface SiteHeaderProps {
  /**
   * Home page: the header floats over the first screen, fixed and transparent, and takes its
   * backdrop from --landing-p. Everywhere else it is the sticky bar at the top of the layout.
   */
  floating?: boolean;
}

const AUDIENCE_KEY = 'wds-audience';
const AUDIENCES = [
  { value: 'human', label: 'For humans', Icon: User },
  { value: 'agent', label: 'For agents', Icon: Bot },
] as const;

/**
 * Who the site is being read by: a person or an agent. Two icons, named on hover, last in the
 * header on every page. For now it only remembers the choice and marks the page with
 * `data-audience`; what each side shows is still to be designed.
 */
function AudienceSwitch() {
  const [audience, setAudience] = useState<string>('human');
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(AUDIENCE_KEY);
      if (stored === 'agent') setAudience(stored);
    } catch {
      // Storage is blocked: start as a human.
    }
  }, []);
  useEffect(() => {
    document.documentElement.dataset.audience = audience;
  }, [audience]);
  const choose = (next: string) => {
    setAudience(next);
    try {
      window.localStorage.setItem(AUDIENCE_KEY, next);
    } catch {
      // Storage is blocked: the choice lasts until the page is closed.
    }
  };
  return (
    <SegmentedControl
      value={audience}
      onChange={choose}
      aria-label='Who is reading'
      className='max-md:hidden'
    >
      {AUDIENCES.map(({ value, label, Icon }) => (
        // The tooltip hangs on a span inside the segment, not on the segment itself: both mark
        // their state with `data-state`, and the tooltip's would hide which segment is chosen.
        <SegmentedControlItem key={value} value={value} aria-label={label}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className='-mx-8 -my-6 flex items-center px-8 py-6'>
                <Icon />
              </span>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

// The server and the first client render agree on "on"; the stored choice arrives right after.
const soundOnServer = () => true;

/**
 * Sound on or off. Only the landing page makes sounds, so only its header has the switch. The
 * button is pressed while sound is on, and answers with its own two notes either way.
 */
function SoundToggle() {
  const on = useSyncExternalStore(onSoundChange, soundEnabled, soundOnServer);
  const label = on ? 'Turn sound off' : 'Turn sound on';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <ToggleButton
          variant='ghost'
          color='neutral'
          size='medium'
          active={on}
          aria-label={label}
          aria-pressed={on}
          onToggle={next => {
            setSoundEnabled(next);
            play(next ? 'on' : 'off', true);
          }}
        >
          <AudioWaveform />
        </ToggleButton>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** The one header of the site: logo, the four sections, search, theme and the two outside links. */
export function SiteHeader({ floating = false }: SiteHeaderProps) {
  const dark = useDark();
  const [, setTheme] = useThemeState();
  const { routePath, pageType } = usePage().page;
  const home = pageType === 'home';
  const go = (href: string) => window.location.assign(href);
  const themeLabel = dark ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <header
      data-slot='site-header'
      className={cn(
        // One height on every page (the layout's --rp-nav-height), so the header does not shift
        // between the home page and the rest.
        'z-60 flex h-(--rp-nav-height) items-center gap-48 px-48 whitespace-nowrap max-lg:gap-32 max-lg:px-24 max-sm:px-16',
        floating
          ? 'landing-header landing-rise fixed inset-x-0 top-0 [animation-delay:500ms]'
          : 'sticky top-0 border-b border-border-primary-light bg-bg-page-bg',
      )}
    >
      {/* A plain link on purpose: a click reloads the home page and replays its entrance. */}
      <a href={withBase('/')} className='flex shrink-0'>
        <Logo type='full' size='md' aria-hidden='true' />
        <span className='sr-only'>Wallarm Design System, home</span>
      </a>
      <nav className='flex items-center gap-32 text-[15px] max-lg:gap-24 max-md:hidden'>
        {nav.map(({ text, link, activeMatch }) => {
          const current = !floating && new RegExp(activeMatch).test(routePath);
          return (
            <Link
              key={link}
              href={withBase(link)}
              aria-current={current ? 'page' : undefined}
              // The current tab is medium and dark, the rest regular and quiet. `data-text`
              // feeds a hidden medium copy of the label (site-nav-link in global.css) that sets
              // the link's width, so the tabs do not shift when the weight changes.
              data-text={text}
              className={cn(
                'site-nav-link transition-colors hover:text-text-primary',
                current ? 'font-medium text-text-primary' : 'font-normal text-text-secondary',
              )}
            >
              {text}
            </Link>
          );
        })}
      </nav>
      <div className='ml-auto flex items-center gap-4'>
        <LandingSearch />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant='ghost'
              color='neutral'
              size='medium'
              aria-label={themeLabel}
              onClick={() => setTheme(dark ? 'light' : 'dark')}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{themeLabel}</TooltipContent>
        </Tooltip>
        {home && <SoundToggle />}
        <span className='flex items-center gap-4 max-md:hidden'>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant='ghost' color='neutral' size='medium' asChild>
                <a href={STORYBOOK_URL}>
                  <svg
                    viewBox='0 0 24 24'
                    className='size-16'
                    fill='currentColor'
                    aria-hidden='true'
                  >
                    <path d={STORYBOOK_PATH} />
                  </svg>
                  <span className='sr-only'>Storybook</span>
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Storybook</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant='ghost' color='neutral' size='medium' asChild>
                <a href={GITHUB_URL}>
                  <GithubNeutral />
                  <span className='sr-only'>GitHub</span>
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>GitHub</TooltipContent>
          </Tooltip>
        </span>
        {/* Last on the right, after the icon buttons. */}
        <SiteFeedback />
        <AudienceSwitch />
        {/* Phones: the sections and the two outside links fold into a menu. */}
        <span className='md:hidden'>
          <DropdownMenu positioning={{ placement: 'bottom-end' }}>
            <DropdownMenuTrigger asChild>
              <Button variant='ghost' color='neutral' size='medium' aria-label='Menu'>
                <Menu />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {nav.map(({ text, link }) => (
                <DropdownMenuItem key={link} onSelect={() => go(withBase(link))}>
                  {text}
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem onSelect={() => go(STORYBOOK_URL)}>Storybook</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => go(GITHUB_URL)}>GitHub</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      </div>
    </header>
  );
}
