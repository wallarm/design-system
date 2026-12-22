# Lab HttpMethod — API sketch

DS `HttpMethod`, re-exported: the same file, so the same API, markup and look by construction. No
Ark/Zag type or import (it renders the DS `Badge`, a styled `div`).

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `HttpMethod` | `div` (the Badge root) | — | `badge` | the consumer's |

## Props

The DS's, unchanged: `method` (a known `HttpMethodName` or any string, which renders in slate),
`size` (`medium` | `large`), and every `div` attribute. Also `HTTP_METHODS`, `HTTP_METHOD_COLOR`,
`OTHER_METHOD_COLOR` and the `HttpMethodName` type.

## Differences from DS

None.

## Migration

None: `import { HttpMethod } from '@wallarm-org/design-system/HttpMethod'` keeps working as is.
