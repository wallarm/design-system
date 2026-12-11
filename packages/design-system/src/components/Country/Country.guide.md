---
examples: [Sizes, FlagOnly, NameOnly, Examples]
---

## About

Country shows one country as a round flag, its name, or both. It is for the places where a country is a fact about something: the source of an attack, the location of a host, a geo column in a table.

You pass a two-letter ISO code and compose what to show. The flags and the names ship with the component, so every country looks the same across the product. An address with its country is an `Ip`, which uses the same flag.

| Option | What it gives |
| --- | --- |
| `code` | The country, as an uppercase ISO 3166-1 alpha-2 code: `US`, `DE`, `JP` |
| `size='small'` | A 16px flag with 12px text (default), for tables and lists |
| `size='medium'` | A 20px flag with 14px text, for roomier surfaces |
| An unknown code | No flag; the code itself is printed as text |

## Anatomy

| Element | Description |
| --- | --- |
| `CountryFlag` | Optional. The round flag. Renders nothing for an unknown code. |
| `CountryName` | Optional. The country name on one line, cut with an ellipsis and a tooltip when it does not fit. |

## Best practices

- Do: Use wherever a country appears on screen, with the flag first and the name after it.
- Do: Show the flag with the name by default. Most readers do not know every flag.
- Do: Pass the code in uppercase. `de` is not found and prints as the text "de" with no flag.
- Do: Match the size to the neighbors: `small` in tables, `medium` beside 14px text.
- Don't: Use a flag for a language. A flag names a place. Write the language as text instead.
- Don't: Use for choosing a country. Use `Select` instead, with Country inside its options.
- Don't: Use a flag emoji or another flag set. They render differently on every system.
- Don't: Compose a flag next to an address by hand. Use `Ip` instead: `IpCountry` places it.

### Name the country beside the flag

The flag alone works only where a column heading or the row already says which country it is.

```dodont
do: FlagWithName | The flag is found at a glance and the name settles any doubt.
dont: FlagAlone | The Netherlands or Luxembourg? The flags alone do not say.
```

## Accessibility

Country is static: an image and a line of text, with nothing to operate.

### Screen readers

- The flag is an image whose alternative text is the country name, so a flag on its own is still announced.
- With both parts composed, the name is present twice: as the flag's alternative text and as visible text.
- An unknown code is read as the code.

### Your part

- Do: Keep the name visible wherever the country is the point of the row.
- Do: Pass `aria-hidden` to `CountryFlag` when the name sits beside it, so the name is read once.
- Do: Put the click on the parent when a country leads somewhere: the row, a `Link` or a menu item. Country itself is not interactive.
- Don't: Rely on the flag alone to tell two rows apart. Many flags look alike at 16px.

## Related

- `Ip`: an address with the flag of its country.
- `Select`: choosing a country in a form.
- `Table`: where a country most often lives, as a cell.
