# Site feedback

The header of the docs site has a Feedback button. It opens a centered `Dialog` from the design system:
four answers (Love it, It's ok, Not great, Hate it) and an optional comment about the page the
reader is on. This file is the contract
between the site (done, `theme/SiteFeedback.tsx`) and the receiver (not built yet).

## How it works

1. The reader clicks Feedback, picks an answer and may add a comment.
2. The site posts one JSON object to the receiver.
3. The receiver checks it, then files it: a ticket in WDS when there is a comment, a counter
   otherwise, and a line in Slack.

The site is static (GitHub Pages) and public, so it holds no secrets. The Jira token and the
Slack webhook live only in the receiver.

## Status

- Site side: built. The button is hidden on the built site until `DOCS_FEEDBACK_ENDPOINT` is set
  at build time. Under `rspress dev` it always shows, and a submission is logged to the console
  instead of sent.
- Receiver: to build. Any small HTTP function works (a Cloudflare Worker, a Lambda, an internal
  service). Where it runs is engineering's call.

## Request

`POST <DOCS_FEEDBACK_ENDPOINT>` with `Content-Type: application/json`:

```json
{
  "score": 4,
  "comment": "Props table is hard to scan",
  "page": "/components/button",
  "version": "4.29.0",
  "theme": "light",
  "viewport": "1440x900",
  "elapsedMs": 8421
}
```

| Field | Type | Notes |
|---|---|---|
| `score` | integer, 1 to 4 | required. 4 Love it, 3 It's ok, 2 Not great, 1 Hate it |
| `comment` | string, up to 1000 characters | absent when empty |
| `page` | string, optional | route path, no origin, no query. Absent for general feedback: the reader removed the page tag in the dialog, or wrote from the home page |
| `version` | string | design-system version the site was built from |
| `theme` | `light` or `dark` | |
| `viewport` | string, `WxH` | |
| `elapsedMs` | integer | time from opening the card to sending |

No name, email or account is collected. Feedback is anonymous by design.

The request is cross-origin, so the receiver must answer the CORS preflight (`OPTIONS`) and
allow `Content-Type` from the site's origin only.

## Response

- `2xx`: accepted. The body is ignored.
- Anything else: the site shows "Feedback was not sent. Please try again later."

Answer `2xx` to submissions the receiver decides to drop as junk, so a script gets no signal.

## Protection against junk

The site already refuses to send:

- an answer given in under 1.5 seconds after the card opened;
- a second submission from the same browser within 30 seconds;
- more than 5 submissions a day from the same browser.

It also trims the comment, collapses whitespace and caps it at 1000 characters.

None of that is a defense: the endpoint is public and can be called directly. The receiver has
to check everything again. Minimum:

| Check | Why |
|---|---|
| `Origin` is the site's origin | drops casual cross-site posts |
| Body under 4 KB, valid JSON, fields match the table above | drops garbage and oversized payloads |
| `page`, when present, is a path of the site | drops made-up pages |
| `elapsedMs` at least 1500 | same rule as the site, enforced where it counts |
| Rate limit per IP, for example 5 an hour and 20 a day | stops a flood |
| Comment: strip control characters, reject when it is only links | the common spam shape |
| Never render the comment as HTML or Jira markup | it is untrusted text |

Worth adding if junk still gets through: Cloudflare Turnstile (invisible for most readers) with
the token sent as one more field. The site can add that field when needed.

## What to do with a submission

| Submission | Action |
|---|---|
| Score with a comment | Create a WDS ticket, label `site-feedback`. Post to Slack. |
| Score only | Do not create a ticket. Count it per page (for example in the Slack line or a small store). |

Suggested ticket:

- Summary: `Site feedback: <page or "general"> (<answer>)`
- Description: the comment as plain text, then page, version, theme, viewport.
- Labels: `site-feedback`.

Someone on the design side goes through the label once a week.

## Open questions for engineering

- Where the receiver runs and who owns its secrets.
- Which Slack channel gets the line.
- Whether score-only submissions need a store, or the Slack line is enough to start.
