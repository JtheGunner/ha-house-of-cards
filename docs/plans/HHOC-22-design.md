# HHOC-22: Devices card on narrow screens

## Intent

On a phone the devices card needs a lot of horizontal scrolling, so it gives no overview. It must show every device with all its values at a narrow width.

## Goals and non-goals

- No horizontal scrolling at a 360 px wide view.
- Every value stays attributable to its device and column.
- Sorting, status, link, tap and hold work as before.
- The wide table does not change.
- Non-goals: other cards, hiding columns, expandable rows, sorting by clicking.

## Approaches

| Approach                                 | Trade-off                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| A. Stacked block per device (chosen)     | Never scrolls sideways with any column count; taller, and weaker for comparing values vertically |
| B. Two-line table: name row, values row  | Best comparison; only holds about five or six columns                                            |
| C. Priority columns with expandable rows | Compact; hides values and adds a third interaction next to tap and hold                          |

A was chosen because it keeps every value visible for any column count and leaves the interactions unchanged. A sticky name column was rejected: it still scrolls sideways.

## Design

### Stacked layout

One compact view per device, as in the `compact` layout of the device card, separated by dividers inside one card:

- First line: status dot (with `show_status`) and name, with the same link, tap and hold behaviour as in the table.
- Below: a wrapping line of icon chips with their values, in column order.
- The device card and the stacked layout build both lines with the same code (`src/core/parts/compact.ts`, `fieldTile`).
- The chip takes the column's `icon`, else the sensor's own; `days_since_last_commit` has a fixed calendar icon, and an attribute column without `icon` gets the information icon.
- `color` and `title_color` tint the chip (`title_color` wins); the value is coloured only for a tone.
- Formats, trend arrows, units and cell actions apply as in the table; tap and hold react on chip and value. `align`, `column_titles` and `device_title` have no effect.
- A value that does not exist is left out. Each value carries the column title as tooltip and for screen readers.
- Long names and values wrap, so a block never overflows.
- Sorting and `max_height` work as in the table.

### Stacked layout: variants

| Variant                                  | Trade-off                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| Grid of labelled values                  | Readable; a device takes about half a phone screen when two cards share a row   |
| Plain line of small icons and values     | Compact; looks unlike the other cards                                           |
| Compact device view, dividers (chosen)   | Same look as the device card; a little taller than the plain line               |
| One card per device with its status edge | Closest to the device card; cards inside a card, more space between the devices |

### Choosing the layout

New option `layout`: `auto` (default), `table`, `stacked`. The visual editor offers it as a dropdown, labelled in English and German.

In `auto` the card follows its own width, not the device type:

- The table is shown until it is wider than the card. The card then remembers the width the table needed and shows the stacked layout.
- Once the card is at least that wide again, it returns to the table and measures again.
- A config change forgets the remembered width.
- A card with no width (hidden) is not measured.
- Without `ResizeObserver` the table is shown.

Limit: if only the values get shorter while the card is stacked, it stays stacked until the card is resized past the remembered width or reconfigured.

## Testing

- Unit tests: stacked rendering (chips for every `column_titles` value, chip colours, attribute columns, missing values), forced `table` and `stacked`, automatic switching in both directions with stubbed widths, actions in the stacked layout, editor option.
- Existing table tests pass unchanged.
- Visual check at 360 px, at half that width (two cards side by side) and at desktop width.
- Card documentation and changelog updated.

## Left to the implementer

Exact spacing and how the code is split between `card.ts` and new files (`card.ts` is already over 500 lines).
