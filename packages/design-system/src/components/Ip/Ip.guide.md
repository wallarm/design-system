---
examples: [HorizontalMultiple, VerticalMultiple]
---

## About

Ip shows one IP address with what is known about it: the country it resolves to, the port, and the provider or source type behind it. Use it wherever an address appears: attack sources, request origins, host details, allow and deny lists. The address is the identity; everything else is context around it.

It is built from parts in a fixed order: flag, address, port, provider. Several addresses go into `IpList`, which shows what fits and folds the rest behind "+N".

| Option | What it gives |
| --- | --- |
| `IpAddress` alone | The address in code type, cut with an ellipsis and a tooltip when it does not fit |
| With `IpCountry` | A small round flag before the address |
| With `IpPort` | The port after the address, in a quieter color |
| With `IpProvider` | A neutral chip with the provider or source type: "AWS", "Tor", "VPN" |
| `IpList` | The first address and a "+N addresses" link (default), or `type='horizontal'`: a row with a "+N" chip |

## Anatomy

| Element | Description |
| --- | --- |
| `Ip` | Required. The row that holds the parts of one address. |
| `IpAddress` | Required. The address itself, IPv4 or IPv6. |
| `IpCountry` | Optional. The flag of the country, from its two-letter code. |
| `IpPort` | Optional. The port, written with its colon: `:8080`. |
| `IpProvider` | Optional. A chip naming the data center or the proxy type. |
| `IpList` | Optional. Wraps several `Ip` rows and folds the ones that do not fit into a popover. |

## Best practices

- Do: Use for every IP address on screen. A long IPv6 address is cut and keeps its full value in a tooltip.
- Do: Keep the order: flag, address, port, provider.
- Do: Use `IpList` for more than one address: the default in a table cell, `type='horizontal'` in a wide row.
- Do: Take provider and source names from the exported `sourceLabels`, so "AWS" and "Tor" are spelled the same everywhere.
- Don't: Use for typing an address. Use `Input` instead, or `FilterInput` for a search by address.
- Don't: Use to show a country on its own. Use `Country` instead.
- Don't: Map a list of addresses into a cell by hand. Use `IpList` instead.
- Don't: Make the address a click target. The row, a `Link` or a menu carries the click.

### Source chips stay neutral

The chip says where an address comes from. It is not a verdict, so "Tor" is slate like "AWS".

```dodont
do: NeutralSource | A slate chip names the source and leaves the verdict to the rest of the row.
dont: AlarmingSource | A red chip reads as a threat level, which the source type is not.
```

## Content

- Write the port with its colon: `:8080`.
- Use the short provider names from `sourceLabels`: "GCP", not "Google Cloud Platform".
- Show the address as it is. Do not shorten an IPv6 address by hand; the component cuts it to the width.

## Accessibility

Ip is static text. The only control is the "+N" of `IpList`, which opens the hidden addresses in a popover.

### Focus

- The address, the port and the provider chip never take focus.
- The "+N addresses" link and the "+N" chip open on click. They are not in the tab order.

### Screen readers

- The flag is an image whose alternative text is the country name.
- The address, the port and the provider are read as plain text, in order.
- The dots between addresses in a horizontal list are hidden from screen readers.

### Your part

- Do: Say what the address is in a label or a column heading: "Source IP", "Host".
- Do: Offer the full list another way when every address matters, for example on the detail page.
- Don't: Hide an address the reader must see behind "+N". The rest of the list opens by click only.

## Related

- `Country`: a country on its own, with its name.
- `Attribute`: a labeled address on a detail page.
- `Table`: a column of addresses, one `IpList` a cell.
- `Badge`: the chip under `IpProvider`.
