# Lab Banner — API sketch

The DS `Banner` (`components/Banner`) with its Ark-reaching parts rebuilt on lab twins. The root,
`BannerContent`, `BannerControls` and `BannerIcon` are the DS files re-exported (divs and an icon,
no Ark). `BannerClose` is the lab Button in the lab Tooltip, `BannerTitle` and `BannerDescription`
are on the lab OverflowTooltip, `BannerLink` is the lab Link. All read the DS `BannerContext` and
`classes.ts`, so markup, classes, props and test ids are the DS ones.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Banner` | `div` (`ref` lands here) | `status` | `banner` | the consumer's |
| `BannerIcon` | `div`, absent with no icon | none | `banner-icon` | `{testId}--icon` |
| `BannerContent` | `div` | none | `banner-content` | `{testId}--content` |
| `BannerTitle` | `p` in a flex row, lab OverflowTooltip trigger | none | none | `{testId}--title` |
| `BannerDescription` | `p`, lab OverflowTooltip trigger | none | none | `{testId}--description` |
| `BannerLink` | `a` (lab Link) | `link` | `button` (the primitive's) | `{testId}--link` |
| `BannerControls` | `div` | none | `banner-controls` | `{testId}--controls` |
| `BannerClose` | `button` (lab Button), lab Tooltip trigger | `button` named `close` | `button` | `{testId}--close` |

## Migration from `components/Banner`

None in the API. What changes comes from the lab parts:

- `BannerClose` is `type="button"` (the lab Tooltip trigger sets it): inside a `<form>` it no longer
  submits the form; the DS button had no `type` and did.
- The title and description tooltips open on the first hover (lab OverflowTooltip; DS U7).
- A disabled `BannerLink` no longer navigates (`link-api` #1).
- Ark markup is gone on the title, description and close button (`data-scope` / `data-part`, Ark
  `id`, `dir`, `data-ownedby`); the link and close button gain `data-slot="button"` and, disabled,
  `data-disabled`.
