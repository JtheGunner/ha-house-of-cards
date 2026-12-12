# Devices card

<!-- drift: src/cards/generic/devices/card.ts, src/core/format.ts, src/core/presets.ts, src/core/status.ts, src/core/link.ts, src/core/fields.ts, src/core/actions.ts, src/cards/generic/devices/columns.ts, src/core/column-form.ts, src/cards/generic/devices/layout.ts, src/cards/generic/devices/stacked.ts, src/core/parts/compact.ts, src/core/parts/field-tile.ts -->

Several devices as a sortable table. List the devices of one integration, or pick any devices. GitHub Pulse (repositories) and YouTrack (projects) come with ready-made columns and status.

![Devices card](../images/devices-card.png)

```yaml
type: custom:hoc-devices-card
platform: github_pulse
columns:
  - ci_state
  - stars
  - commits_this_month
  - latest_release
sort_by: commits_this_month
sort_order: desc
```

| Option          | Default                                               | Description                                                                                                                                                   |
| --------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`          | none                                                  | A title above the table. Without it the card has no header.                                                                                                   |
| `device_title`  | `Device`                                              | Title of the name column                                                                                                                                      |
| `platform`      | none                                                  | An integration, such as `github_pulse` or `youtrack`. Lists every device of it.                                                                               |
| `devices`       | none                                                  | List of devices. When set, only these are listed, of any integration.                                                                                         |
| `filter`        | none                                                  | Rules a device of `platform` has to match to be listed, see [Filter](#filter). Ignored while `devices` is set.                                                |
| `filter_match`  | `all`                                                 | `all`: every rule has to match. `any`: one is enough.                                                                                                         |
| `columns`       | the integration's preset, else the first four sensors | Sensors and attributes to show                                                                                                                                |
| `sort_by`       | `name`                                                | `name` or any column, such as `stars` or `latest_release:downloads`                                                                                           |
| `sort_order`    | `asc`                                                 | `asc` or `desc`. Missing values always sort last.                                                                                                             |
| `shorten_names` | `false`                                               | Show the part after the last `/` of a name: `repo` instead of `owner/repo`. The visual editor offers it only when a listed name contains a `/`.               |
| `column_titles` | `text`                                                | What the column titles show: `text`, `icon` or `icon_text`. Icons come from the sensor, or from `icon` in the column.                                         |
| `link`          | none                                                  | Link each name: `device` for the device's page, or `sensor:attribute` for a URL held in an attribute (https only, opens in a new tab). `true` means `device`. |
| `tap_action`    | none                                                  | What a tap on a name does, instead of the link: `more-info` or `fire-dom-event`, see [Actions](#actions)                                                      |
| `hold_action`   | none                                                  | What holding a name for half a second does, same actions                                                                                                      |
| `show_status`   | `false`                                               | A status dot before each name, see [Status](#status)                                                                                                          |
| `status`        | the preset's status                                   | Rules for the dot                                                                                                                                             |
| `max_height`    | `400`                                                 | Height in pixels before the table scrolls                                                                                                                     |
| `layout`        | `auto`                                                | `auto`, `table` or `stacked`, see [Narrow screens](#narrow-screens)                                                                                           |

Without `devices` and `platform` the card asks you to choose one of them. With `platform` alone, devices that are an account rather than an item (the GitHub profile) are left out.

## Narrow screens

A table with several columns does not fit on a phone. The stacked layout shows one block per device instead, built like the [device card](hoc-device-card.md) in its `compact` layout: the status dot (with `show_status`) and name first, then a wrapping line of coloured icons and values. Dividers separate the devices, and nothing scrolls sideways.

With `layout: auto` the card stacks while the table is wider than the card, and returns to the table once there is room again. It follows the width of the card, not the type of device, so a narrow dashboard column on a desktop stacks too. `table` and `stacked` force one layout.

In the stacked layout:

- Values are labelled by their icon, not by a title; `column_titles` applies to the table only. The icon is the column's `icon`, else the device's own sensor icon. `days_since_last_commit` gets a calendar icon, so that it differs from the commits.
- Attribute columns without `icon` all get the same information icon. Where two columns share an icon, set `icon` on one of them to tell them apart.
- `ci_state` shows its state as text next to the icon instead of a dot.
- A value that does not exist is left out. A column no device has a value for does not appear at all.
- Long values take a line of their own; `format` shortens a date, for example.
- `color` tints the icon of the value; the text is coloured only for success, warning and failure. `title_color` colours the icon too and takes precedence.
- Sorting, status, link, formats, trend arrows and tap and hold actions work as in the table; tap and hold react on the icon and the value.
- `align` and `device_title` have no effect.
- `max_height` still applies; as blocks are taller than table rows, fewer devices are visible at once.

If only the values get shorter while the card is stacked, it stays stacked until the card is as wide as the table last needed, or until the configuration changes.

## Columns

A column is a sensor key or `sensor:attribute`, exactly like `fields` of the [device card](hoc-device-card.md#fields); objects work too: `name` replaces the column title, `icon` sets the icon used in the column title (see `column_titles`), `color` tints the values, `title_color` colours the column title, `align` sets `left`, `center` or `right` for the column, and `trend` adds a change arrow from another sensor, `format` sets how the value is written (see [Formats](#formats)), and `tap_action` and `hold_action` act on the cell (see [Cell actions](#cell-actions)). `sort_by` takes `name` or a column. In the visual editor you choose from every sensor and attribute of the listed devices.

Without `name`, a column is titled with the entity name Home Assistant shows, in your language (for example "Offene Issues"). The keys in `columns` and `sort_by` stay the sensors' English keys, such as `issues_open`; the editor lists them under the entity names.

Without `align`, columns that hold only numbers are right-aligned and everything else is left-aligned, titles included.

Default columns:

| Integration   | Columns                                                        |
| ------------- | -------------------------------------------------------------- |
| GitHub Pulse  | CI state, stars, commits this month with trend, latest release |
| YouTrack      | open, overdue and critical issues                              |
| anything else | the first four sensors of the first device                     |

### Visual editor

The **Columns** list of the card editor has a row per column, titled with its `name`, or else the sensor's entity name as Home Assistant shows it. Drag the handle to reorder, use the buttons to edit or delete, and **Add column** to append one. The list is empty while the card shows the default columns; adding a column replaces them.

A column opens in its own view, in place of the other card options. Changes apply at once, and saving or cancelling the card editor covers them. A new column is added as soon as it has a sensor.

| Section    | Options                               | Initially |
| ---------- | ------------------------------------- | --------- |
| General    | Sensor, name                          | open      |
| Appearance | Icon, colour, title colour, alignment | closed    |
| Format     | Format and its options                | open      |
| Behaviour  | Tap action, hold action               | closed    |

The **Format** section only shows the options that fit the type of the values. That is the chosen format, or with **As is** (no `type`) the type detected from the listed devices, which is named below the field.

| Type         | Options                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| Number       | Decimals, abbreviate (format **Number** only), thousands separator (hidden while abbreviating) and unit |
| Text         | Unit                                                                                                    |
| Date         | Date style                                                                                              |
| Not detected | Unit                                                                                                    |

Choosing another format removes the format options the new one does not have. What has no field in the editor is kept: column keys such as `trend`, and keys inside `format` that the editor does not know, also when the format changes.

## Formats

`format` on a column sets how its values are written. Sorting always uses the underlying value, never the formatted text.

| `type`   | Options                                      | What it does                                                                                                                                                                                       |
| -------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `number` | `decimals`, `grouping`, `abbreviate`, `unit` | Writes a number with the decimal sign of your Home Assistant language, by default without decimals and with `'` between thousands. `abbreviate` changes both.                                      |
| `text`   | `unit`                                       | Shows the value as plain text: a number is written in full without `k`, and a non-numeric state is the raw state, not its translated label. A `text` column is left-aligned unless `align` is set. |
| `date`   | `style`                                      | Writes an ISO date or timestamp in your Home Assistant language.                                                                                                                                   |
| none     | `decimals`, `grouping`, `unit`, `style`      | Keeps the value as it is, apart from what the options change, see [Without a type](#without-a-type).                                                                                               |

| Option       | Description                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `decimals`   | 0 to 10. The `number` format uses `0` by default, unless `abbreviate` is on.                                                                                                                                                          |
| `grouping`   | Thousands separator: any text, `true` for the separator of your Home Assistant language, or `false` or `""` for none. The `number` format uses `'` by default.                                                                        |
| `abbreviate` | `true` writes values of 1000 and more, negative ones too, as `12.5k`: at most one decimal, or exactly `decimals`, and no thousands separator. Smaller values are written in full, without `decimals` also unrounded. Default `false`. |
| `unit`       | Replaces the entity's unit.                                                                                                                                                                                                           |
| `style`      | `short` (the default of the `date` format), `long` with the time, or `relative`, such as "3 days ago".                                                                                                                                |

A value that does not fit the format (text under `number`, `unknown`, `unavailable` or an invalid date) is shown as it would be without a format.

```yaml
type: custom:hoc-devices-card
platform: github_pulse
columns:
  - key: stars
    format:
      type: number
      abbreviate: true # 12500 shows as 12.5k
  - key: latest_release:downloads # placeholder: use an attribute of your sensor
    format:
      type: number
      grouping: " " # 12 500 instead of 12'500
  - key: commits_this_month
    format:
      type: number
      decimals: 1
      unit: commits
  - key: days_since_last_commit
    format:
      type: text
      unit: days
  - key: forks
    format: # no type
      grouping: true
  - key: last_seen # placeholder: use a timestamp sensor of your device
    format:
      type: date
      style: relative
```

### Without a type

A `format` without `type` adjusts a value without changing what it is:

- With `decimals` or `grouping`, a number is written in full instead of being abbreviated as `k`. Without `decimals` it is not rounded, and without `grouping` it has no thousands separator. With neither option it stays as it is.
- `style` applies to dates only.
- `unit` applies to every value except a date.

## Cell actions

`tap_action` and `hold_action` on a column act on the cells of that column. They use the cell's own sensor, so a tap on a stars cell is about the stars sensor of that row's device. Set `entity` to the key of another sensor of the device to open that one instead.

- A tap opens the standard more-info popup of the cell's sensor by default. Cells with a value are therefore clickable without any configuration. Set `tap_action: { action: none }` to turn this off for a column.
- A hold does nothing unless the column has a `hold_action`. A hold does not also run the tap action.
- `fire-dom-event` works as for the device name, including the `{{ entity }}`, `{{ device_id }}` and `{{ device_name }}` placeholders (see [Actions](#actions)).
- A cell without a value does nothing.

```yaml
type: custom:hoc-devices-card
platform: github_pulse
columns:
  - key: ci_state
    tap_action:
      action: more-info
      entity: commits_this_month
  - key: stars
    tap_action:
      action: none
  - key: commits_this_month
    hold_action:
      action: fire-dom-event
      browser_mod:
        service: browser_mod.popup
        data:
          title: "{{ device_name }}"
          content:
            type: custom:hoc-device-card
            device: "{{ device_id }}"
```

In the visual editor the **Behaviour** section of a column offers a choice for the tap and for the hold action: the default (a tap opens the more-info popup, a hold does nothing), `none`, `more-info`, or a custom popup (`fire-dom-event`). Choosing the custom popup only stores `action: fire-dom-event`; write its `browser_mod` details in YAML. Details already in YAML stay untouched when you edit other options.

## Actions

`tap_action` and `hold_action` at the top level open a popup from the name of a row. They work like the actions of Home Assistant cards and apply to every row. They act on the device names in the table, not on the card's own `name` header.

| `action`         | What it does                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `more-info`      | Opens the standard popup of an entity of the device. `entity` is a sensor key; without it the first column's entity is used, else the device's first entity. |
| `fire-dom-event` | Fires the `ll-custom` event with the rest of the action, which is how `browser_mod` opens a custom popup.                                                    |
| `none`           | Does nothing.                                                                                                                                                |

In a `fire-dom-event` action every `{{ entity }}`, `{{ device_id }}` and `{{ device_name }}` is replaced by the values of the row (the entity id, the device id and the full device name). Other text in `{{ }}` is left as written.

```yaml
type: custom:hoc-devices-card
platform: github_pulse
tap_action:
  action: more-info
  entity: ci_state
hold_action:
  action: fire-dom-event
  browser_mod:
    service: browser_mod.popup
    data:
      title: "{{ device_name }}"
      content:
        type: custom:hoc-device-card
        device: "{{ device_id }}"
```

- A `tap_action` replaces the `link` of the name and makes it a button that also reacts to Enter and Space. With only a `hold_action` the link keeps working on a tap.
- A hold does not also count as a tap. A hold needs a pointer, so a name with only a `hold_action` has no keyboard shortcut.
- A `more-info` action on a device without entities does nothing, and the name stays a link or plain text.
- `fire-dom-event` needs [browser_mod](https://github.com/thomasloven/hass-browser_mod) for the popup. The visual editor offers `none` and `more-info`; `fire-dom-event` is written in YAML and stays untouched when you edit other options.

## Filter

Instead of choosing devices, `filter` lists the devices of `platform` by their values. The list follows the values: rows appear and disappear as they change, and new devices show up on their own.

```yaml
type: custom:hoc-devices-card
platform: youtrack
filter:
  - field: issues_overdue
    operator: ">"
    value: 0
  - field: issues_critical_open
    operator: ">"
    value: 0
filter_match: any
```

A rule has these keys:

| Key        | Default  | Description                                   |
| ---------- | -------- | --------------------------------------------- |
| `field`    | required | A sensor key or `sensor:attribute`            |
| `operator` | `=`      | `=`, `!=`, `>`, `>=`, `<`, `<=` or `contains` |
| `value`    | empty    | What the value is compared with               |

- Values are compared like the [status rules](#status): numbers as numbers, text without regard to case.
- A device whose sensor or attribute is missing or unavailable does not match the rule, not even with `!=`.
- The filter needs `platform` and is ignored while `devices` is set. An empty filter lists every device.
- The default columns do not depend on the filter.
- When no device matches, the card says so.

In the visual editor, choose an integration and switch **Listed devices** to **Filter**. Switching removes the device list, or the rules when you switch back.

## Status

With `show_status` every row gets a dot before its name. The first rule that matches decides; if none matches the dot is grey. Rules work like those of the [device card](hoc-device-card.md#status).

| Integration  | Default status                                      |
| ------------ | --------------------------------------------------- |
| GitHub Pulse | green when the repository had commits this month    |
| YouTrack     | red when the project has overdue or critical issues |

```yaml
show_status: true
status:
  - field: issues_overdue
    operator: ">"
    value: 0
    state: failure
```
