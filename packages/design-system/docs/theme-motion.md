# Theme changes

ThemeProvider switches the `data-theme` attribute on `<html>` before paint. When
an existing theme changes, it temporarily adds `data-theme-changing`; the theme
stylesheet disables transitions on the document, descendants and their before/after
pseudo-elements. The new palette is flushed while suppression is active, then
the attribute is removed on the next animation frame. Ordinary hover, focus and
feedback transitions resume immediately afterwards.

An unchanged theme or the first assignment does not suppress component entries.
A second toggle cancels the previous frame callback, and unmounting removes the
temporary attribute. Animations and their presence-completion events are left intact.

The provider tests cover toggling, persistence, rapid toggles, initial assignment
and cleanup. A real browser check must also verify that computed colours switch
immediately, no colour transition starts, and later control transitions still run.
