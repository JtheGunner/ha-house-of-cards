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
- Below: one item per column in a wrapping grid with equal column widths, so values line up across devices.
- Each item follows `column_titles`: `text` puts a small title above the value, `icon` puts the icon beside the value, `icon_text` shows icon and title above the value. Icon-only items carry the title as tooltip and accessible name.
- `title_color`, `color`, formats, trend arrows, units and cell actions apply as in the table. A missing value is shown as `—`. `align` has no effect.
- The name column title (`device_title`) is not shown.
- Long names and values wrap, so a block never overflows.
- Sorting and `max_height` work as in the table.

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

- Unit tests: stacked rendering for the three `column_titles` modes, forced `table` and `stacked`, automatic switching in both directions with stubbed widths, actions in the stacked layout, editor option.
- Existing table tests pass unchanged.
- Visual check at 360 px and at desktop width.
- Card documentation and changelog updated.

## Left to the implementer

Exact spacing, minimum item widths, and how the code is split between `card.ts` and new files (`card.ts` is already over 500 lines).
