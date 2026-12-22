import { Component, type ReactNode } from 'react';

import { Head, withBase } from '@rspress/core/runtime';
import { Button } from '@wallarm-org/design-system/Button';
import { UtilityPage } from '@wallarm-org/design-system/UtilityPage';

/**
 * The whole-screen states of the site, all drawn by the design system's UtilityPage: a wrong
 * address, a page that crashed, and no connection. Each replaces the site frame (no header,
 * sidebar or footer) and leads out with a plain link to the landing page: a full page load, so
 * a broken state never survives the way out.
 */

const HomeButton = ({ secondary = false }: { secondary?: boolean }) => (
  <Button
    asChild
    variant={secondary ? 'secondary' : 'primary'}
    color={secondary ? 'neutral' : 'brand'}
    size='large'
  >
    <a href={withBase('/')}>Take me home</a>
  </Button>
);

const reload = () => window.location.reload();

/** 404: Rspress mounts this as its `NotFoundLayout`. */
export function NotFoundLayout() {
  return (
    <>
      <Head>
        <title>Page not found - Wallarm Design</title>
      </Head>
      <UtilityPage
        data-site-state='not-found'
        title='404'
        subtitle='Page not found.'
        description='Check the link or head back home.'
      >
        <HomeButton />
      </UtilityPage>
    </>
  );
}

function Crashed() {
  return (
    <UtilityPage
      data-site-state='error'
      title='Error'
      subtitle='Something broke.'
      description='On our side, not yours. Reload the page or head back home.'
    >
      <Button variant='primary' color='brand' size='large' onClick={reload}>
        Reload page
      </Button>
      <HomeButton secondary />
    </UtilityPage>
  );
}

function Offline() {
  return (
    <UtilityPage
      data-site-state='offline'
      title='Offline'
      subtitle='No connection.'
      description="This page isn't loaded yet. Reconnect and try again."
    >
      <Button variant='primary' color='brand' size='large' onClick={reload}>
        Try again
      </Button>
    </UtilityPage>
  );
}

interface SiteErrorBoundaryState {
  failed: boolean;
}

/**
 * Catches a page that failed to render or to load. Without a connection the cause is almost
 * always a page chunk that could not be fetched, so the reader sees Offline, not Error.
 */
export class SiteErrorBoundary extends Component<{ children: ReactNode }, SiteErrorBoundaryState> {
  state: SiteErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): SiteErrorBoundaryState {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return typeof navigator !== 'undefined' && !navigator.onLine ? <Offline /> : <Crashed />;
  }
}
