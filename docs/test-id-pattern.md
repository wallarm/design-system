# Test ID Pattern — `data-testid` cascading for Playwright

## Problem

Compound components (Alert, Dialog, Card, etc.) render multiple DOM elements.
Playwright tests need stable selectors for both the root and inner parts.

Manually adding `data-testid` to each sub-component is repetitive and error-prone.

## Solution

A single `data-testid` on the root component automatically cascades to all sub-components via React context.

This is **mandatory for all compound components** (components with sub-components). Simple leaf components (Button, Badge, Text) receive `data-testid` through their `...rest` props spread — no extra work needed.

```tsx
<Alert data-testid="login-error">
  <AlertIcon />
  <AlertContent>
    <AlertTitle>Error</AlertTitle>
    <AlertDescription>Invalid credentials</AlertDescription>
    <AlertControls>
      <Button>Retry</Button>
    </AlertControls>
  </AlertContent>
  <AlertClose onClick={onClose} />
</Alert>
```

### Generated DOM

```html
<div data-testid="login-error" role="alert">
  <div data-testid="login-error--icon">...</div>
  <div data-testid="login-error--content">
    <span data-testid="login-error--title">Error</span>
    <span data-testid="login-error--description">Invalid credentials</span>
    <div data-testid="login-error--controls">...</div>
  </div>
  <button data-testid="login-error--close">×</button>
</div>
```

### Playwright usage

```ts
// Root
await page.getByTestId('login-error').toBeVisible()

// Sub-elements
await page.getByTestId('login-error--title').toHaveText('Error')
await page.getByTestId('login-error--close').click()
await page.getByTestId('login-error--controls').locator('button').click()
```

## API

### `TestableProps`

Base interface that all root compound components must extend in their props type.

```tsx
import { type TestableProps } from '../../utils/testId'

export interface AlertProps extends ..., TestableProps { }
// or for type aliases:
export type TagProps = ... & TestableProps
```

This ensures `data-testid` can be destructured from props without TypeScript errors during declaration file generation (`rslib build`).

### `TestIdProvider`

React context provider. Root components wrap their children with it.

```tsx
import { TestIdProvider } from '../../utils/testId'

<TestIdProvider value={testId}>
  {children}
</TestIdProvider>
```

### `useTestId(slot?: string, override?: string): string | undefined`

Hook for sub-components. Returns `{baseTestId}--{slot}` or `undefined` if no provider exists.

```tsx
import { useTestId } from '../../utils/testId'

const testId = useTestId('close') // "login-error--close" or undefined
const testId = useTestId('close', testIdProp) // consumer-passed data-testid wins when defined
const testId = useTestId() // "login-error" — pass the parent's base through unchanged
```

## Naming convention

Slot name = sub-component suffix in kebab-case, without the parent prefix.

| Sub-component    | Slot name     | Example result                |
|------------------|---------------|-------------------------------|
| `AlertClose`     | `close`       | `login-error--close`          |
| `AlertIcon`      | `icon`        | `login-error--icon`           |
| `DialogHeader`   | `header`      | `confirm-dialog--header`      |
| `DialogFooterControls` | `footer-controls` | `confirm-dialog--footer-controls` |
| `DrawerSkeleton`, `DialogSkeleton` | `skeleton` | `edit-user--skeleton` |
| `SelectSearchInput` | `search-input` | `country-select--search-input` |

## When `data-testid` is not passed

When no `data-testid` is provided to the root component, all derived test IDs are `undefined` — nothing is rendered to the DOM. This keeps production HTML clean unless explicitly opted-in.

```tsx
<Alert>  {/* no data-testid */}
  <AlertClose />  {/* no data-testid in DOM */}
</Alert>
```

## `data-testid` vs `data-slot`

| Attribute       | Purpose         | Set by         | When present     |
|-----------------|-----------------|----------------|------------------|
| `data-slot`     | CSS selectors   | Always on root | Always           |
| `data-testid`   | Test selectors  | Via context    | Only when passed |

These serve different purposes and coexist on the same elements.

### Locating elements in tests

Locate elements by `data-testid` (`getByTestId`) in both unit and E2E tests. `getByRole` is fine for accessibility assertions (role, accessible name). **Never use `data-slot` in tests** — it is a styling hook and may change without notice. Existing tests that query `[data-slot=…]` are legacy: migrate them to `data-testid` when you touch them.

## How testId is sourced

All compound components support `data-testid` cascading. Most receive it via the standard `data-testid` HTML attribute. Exceptions:

| Component | Source | Why |
|-----------|--------|-----|
| Toast | `toast.id` (automatic) | Data-driven, no JSX props |
| Managed overlay (OverlayManager) | `data-testid` on the overlay's own `Dialog`/`Drawer` root | `open()` has no call-site JSX, so no id can cascade from the caller; the overlay sets `data-testid` on its own root |
| Parts inside `DrawerSkeleton` / `DialogSkeleton` | The skeleton's own id, `{id}--skeleton` | Its header, ×, body and footer get `edit-user--skeleton--header`, `--skeleton--close`, `--skeleton--body` and `--skeleton--footer`, so a test can tell them from the panel's `edit-user--header` and `edit-user--close` that replace them |

## Adding TestId to a new compound component

1. Root component: extend props type with `TestableProps`
2. Root component: destructure `'data-testid': testId` from props
3. Root component: add `data-testid={testId}` to root element
4. Root component: wrap children in `<TestIdProvider value={testId}>`
5. Each sub-component: call `const testId = useTestId('slot-name')`
6. Each sub-component: add `data-testid={testId}` to its root element

### Root component (e.g. `Alert`)

```tsx
import { type TestableProps, TestIdProvider } from '../../utils/testId'

export interface AlertProps extends ..., TestableProps {
  // component-specific props
}

export const Alert: FC<AlertProps> = ({ 'data-testid': testId, children, ...props }) => (
  <div {...props} data-testid={testId}>
    <TestIdProvider value={testId}>{children}</TestIdProvider>
  </div>
)
```

### Sub-component (e.g. `AlertClose`)

```tsx
import { useTestId } from '../../utils/testId'

export const AlertClose: FC<AlertCloseProps> = ({ ref, ...props }) => {
  const testId = useTestId('close')

  return <button {...props} ref={ref} data-testid={testId} />
}
```
