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

One block per device, separated by the existing divider:

- First line: status dot and name, with the same link, tap and hold behaviour as in the table.
- Below: one wrapping line of items, each an icon followed by its value, in column order.
- A legend once above the list names every icon (icon and column title), because a tooltip is not reachable on a touchscreen.
- Each item shows the icon of its own device's sensor; `ci_state` has one fixed icon, and an attribute column without `icon` shows its title instead.
- Items show the icon, whatever `column_titles` says; that option applies to the table only. A column no device has a value for appears in neither the legend nor the lines.
- A value that does not exist is left out of the line.
- Each item carries the column title as tooltip and accessible name.
- `title_color`, `color`, formats, trend arrows, units and cell actions apply as in the table. `align` has no effect.
- The name column title (`device_title`) is not shown.
- Long names and values wrap, so a block never overflows.
- Sorting works as in the table. `max_height` limits the list; the legend stays above it.

### Stacked layout: variants

The first version showed a grid of labelled values. On a real phone, with two cards in a horizontal stack, each card was half the screen wide, the grid had one column and a device took about half a screen.

| Variant                             | Trade-off                                                                    |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| Compact list, tap to expand         | Best overview; hides values behind a tap                                     |
| Line of icons and values (chosen)   | Everything stays visible in two or three lines; the icons have to be learned |
| One column at a time, chosen on top | Best for comparing; never shows all values of a device together              |

Chosen by the user. The legend answers the learning cost.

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

- Unit tests: stacked rendering (icons for every `column_titles` value, legend, columns without an icon, missing values), forced `table` and `stacked`, automatic switching in both directions with stubbed widths, actions in the stacked layout, editor option.
- Existing table tests pass unchanged.
- Visual check at 360 px, at half that width (two cards side by side) and at desktop width.
- Card documentation and changelog updated.

## Left to the implementer

Exact spacing and how the code is split between `card.ts` and new files (`card.ts` is already over 500 lines).
