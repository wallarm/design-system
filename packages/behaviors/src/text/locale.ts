// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// A language tag Intl accepts, read from a BCP 47 or POSIX one (`en_US`), or
// undefined. Pages and systems hand out tags every Intl constructor rejects
// with a RangeError: `lang="en_US"` is common, and headless Chromium on Linux
// reports `navigator.language` as `en-US@posix`.
function toLocale(tag: string | null | undefined): string | undefined {
  // A POSIX locale's encoding and modifier go, as in `de_DE.UTF-8@euro`.
  try {
    return Intl.getCanonicalLocales(tag ? tag.replace(/[.@].*$/, '').replaceAll('_', '-') : [])[0];
  } catch {
    // Intl rejected the tag: no locale.
  }
}

// The user's language, which their typing is in. Undefined on the server.
function userLocale(): string | undefined {
  if (typeof navigator === 'undefined') {
    return undefined;
  }
  return toLocale(navigator.languages?.[0] ?? navigator.language);
}

export { toLocale, userLocale };
