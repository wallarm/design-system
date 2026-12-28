<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Report a bug

Bugs in `@wallarm-org/behaviors` and `@wallarm-org/design-system` go to GitHub issues on `wallarm/design-system`; a behaviors bug carries the `behaviors` label. A report helps when someone else can run it and see the same thing. Take these steps in order. Nothing is posted until step 4, and only after the user says yes to the exact text.

## 1. Check it's ours

- Read the part's page in the installed docs again (`node_modules/@wallarm-org/behaviors/docs/llms.txt` is the index; its topic part leads to it), or the component's entry on the DS MCP. If the page describes what you saw, it isn't a bug: fix the app.
- Reproduce it away from the app, in one small test file that holds only behaviors parts or DS components. [testing.md](testing.md) has the setup. Assert what the docs say should happen, so the test fails now and would pass once the bug is fixed. If it passes, the cause is in the app.
- When only a real browser shows it, like layout or color, use one small page and the steps to take instead.
- Read the installed versions from `node_modules/@wallarm-org/behaviors/package.json` and `node_modules/@wallarm-org/design-system/package.json`, and the newest DS with `npm view @wallarm-org/design-system version`. When the project is behind, say so in your offer: the fix may already be out.

A bug that lets someone read or do what they shouldn't, like an agent getting past `data-agent-confirm` or reading a `data-agent-secret` value, doesn't go in a public issue. Tell the user to report it privately to the design-system maintainers, and stop here.

## 2. Look for an existing issue

Search open and closed issues with the part's name and two or three words from the symptom:

```bash
gh issue list --repo wallarm/design-system --state all --search "listbox focus lost remove"
```

Without `gh`, read `https://github.com/wallarm/design-system/issues?q=is%3Aissue+listbox+focus+lost+remove`.

- **An open issue matches.** Give the user its link and stop. Offer a comment only when their case adds something the issue lacks, like a smaller reproduction.
- **A closed issue matches.** A newer version likely has the fix: tell the user. Go on only if it still happens on the newest version, and link the closed issue in yours.

## 3. Write the issue

The title is the package and part, then what goes wrong, in one sentence: `behaviors(listbox): <what goes wrong>`.

The body has four sections, under these headings:

````md
### Package and version

@wallarm-org/behaviors (from @wallarm-org/design-system 1.2.3), React 19.2

### Minimal reproduction

```tsx
// repro.test.tsx
// The test from step 1, whole: imports, markup and the assertion that fails.
```

Run with `npx rstest run repro.test.tsx`. It fails on the last assertion.

### Expected and actual

Expected: "<the sentence from the docs>" (`docs/primitives/listbox.md`, Keyboard).

Actual: what happens instead, with the test's failure output or the full error text.

### Checked

- Newest version: still happens on 1.2.3.
- Runs in: jsdom. Not tried in a browser.
- Every time: yes, 5 of 5 runs.
````

- **The reproduction is one test file.** Whoever picks the issue up can run it, see the same failure, and keep it as the regression test once it passes.
- **Only behaviors parts and DS components in it.** Nothing from the user's app: no product names, customer data, file paths, URLs, keys or tokens.
- **Quote the docs for what's expected.** The sentence and the page it's on, not your summary of it. When no page says it, say that.
- **Checked holds facts, one line each.** Write "not tried" where that's true.
- **Say how to verify it, not how to fix it.** The command to run and the failure it prints are enough.

## 4. Show it, then file it

Show the user the title and the body as they'll be posted, and say where they go: a public issue on github.com/wallarm/design-system, from their GitHub account. File it only after a yes to that text.

Write the body to a file, so backticks and quotes survive the shell, and delete the file after:

```bash
gh issue create --repo wallarm/design-system --label behaviors --title "<title>" --body-file <file>
```

Leave out `--label behaviors` for a DS component's bug, or when `gh` says the label doesn't exist. When `gh` is missing or signed out (`gh auth status`), give the user a link that opens the form filled in, with each field URL-encoded:

```text
https://github.com/wallarm/design-system/issues/new?labels=behaviors&title=…&body=…
```

They read it and submit it themselves. A long body can make the link too long to open: then leave `body` out of the link and hand it to the user to paste.

## 5. Back to the task

Give the user the issue's link. Keep your workaround, with one comment line next to it that links the issue, so it can come out when the fix ships.
