# Lab ResponseCode — API sketch

The DS `ResponseCode` (`components/ResponseCode`), re-exported with its helpers: a DS `Badge`
(`type='secondary'`, `textVariant='code'`) coloured by the status class. No Ark, no behavior and
no behaviors primitive to sit on, so the twin is the same code and 1:1 by construction.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `ResponseCode` | `div` (the Badge) | `badge` | the consumer's | none |

## Props

The DS `ResponseCodeProps`, unchanged: `code` (`number | string`; `2XX` / `40X` masks count),
`size` (`'medium' | 'large'`, default `'medium'`), every `div` attribute but `children`, `ref`.
The root carries `data-response-category`. `getResponseCodeCategory` and `RESPONSE_CODE_COLOR`
are the DS helpers.

## Migration from `components/ResponseCode`

None: the same component.
