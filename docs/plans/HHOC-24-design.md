# HHOC-24 — Column editor with sections and type-dependent format fields

## Intent

The column edit dialog of the devices card lists every option in one long form, including format
options that have no meaning for the value shown. Users should see the options grouped, and only the
format fields that apply to the column's data type. The thousands separator becomes a free text.

## Goals

- Edit a column in its own view inside the card editor, grouped into four sections.
- Show format fields according to the chosen or detected data type, updating while editing.
- Let the thousands separator be any text, `'` by default for the number format.
- Offer abbreviating thousands (`12.5k`) as an explicit option of the number format.

## Non-goals

- New format types.
- Changes to other field lists (device card fields, badge, filter, status).

## Anti-goals

- Breaking an existing YAML configuration, or losing keys that only YAML knows.
- Changing how a card looks for columns without a `format`.

## Constraints

- Home Assistant's object selector builds its dialog from a static field map. Of each field it passes
  on only `selector`, `required` and `default`, so it can neither hide fields nor group them.
- `hacs.json` requires Home Assistant 2026.9.0 or later.
- Unit tests run in happy-dom, where Home Assistant's elements are not defined. The look and the
  interaction have to be checked in a real Home Assistant before a release.

## Approaches

| Approach                                                          | Trade-off                                                | Decision   |
| ----------------------------------------------------------------- | -------------------------------------------------------- | ---------- |
| Own sub-view inside the card editor, built on `ha-form`           | Full control; the column list has to be rebuilt          | **Chosen** |
| Each column as an expandable panel directly in the card editor    | No view change; the editor gets long and deeply nested   | Rejected   |
| Keep the object selector dialog and only reorder or prefix labels | Cheap; cannot hide or group fields                       | Rejected   |
| Own modal on top of the card editor dialog                        | Looks like today; fragile across Home Assistant versions | Rejected   |

## Editor behaviour

### Column list

The list stays where the `columns` option is today: reorder by dragging, edit, delete, and an add
button. A row shows the column's name, or else the label of its sensor. While the config has no
columns the list is empty, as today.

Drag and drop uses `ha-sortable`, the element the object selector uses. If it turns out not to be
available to a card editor, stop and agree on a replacement with the maintainer.

### Sub-view

Opening a column replaces the card editor's content with a back button, a title and the form. Every
change is sent as `config-changed` immediately; there is no separate save or cancel. The card
editor's own save and cancel apply to everything.

A new column is added to the config once it has a sensor. Going back without one discards it.

| Section (de / en)        | Fields                                | Initially |
| ------------------------ | ------------------------------------- | --------- |
| Allgemein / General      | sensor, name                          | expanded  |
| Darstellung / Appearance | icon, colour, title colour, alignment | collapsed |
| Format / Format          | format and the fields below           | expanded  |
| Verhalten / Behaviour    | tap action, hold action               | collapsed |

Sections are `ha-form` expandables with flattened data.

### Format fields

| Value (chosen or detected) | Fields                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------- |
| number                     | decimals, abbreviate (only with format "number"), separator (hidden while abbreviating), unit |
| text                       | unit                                                                                          |
| date                       | date style                                                                                    |
| unknown                    | unit                                                                                          |

With the format "unchanged", the format field says what was detected, for example "erkannt: Zahl".

### Type detection

For the column's sensor or attribute, take the first of the card's devices that has a value:

1. a number → number
2. an ISO date or timestamp → date (the same test `formatValue` uses)
3. anything else → text

If no device has a value: a sensor with device class `timestamp` or `date` is a date, one with a unit
of measurement or a state class is a number, everything else is unknown.

### What is stored

- Hidden values stay in the config while the format is "unchanged", because the detected type can
  change or disappear.
- Choosing another format removes the keys the new choice does not know.
- A column the user did not edit keeps its exact shape, including the short string form.
- Keys without a form field (`trend`, unknown format keys, the details of an action) survive edits.

## Configuration

```yaml
format:
  type: number # optional: without it the format is "unchanged"
  decimals: 2
  grouping: "'" # text, or true / false
  abbreviate: false
  unit: CHF
  style: long # dates only
```

A `format` without `type` but with at least one known option is valid and means "unchanged with
adjustments". An unknown `type` is ignored as a whole, as today.

### Separator (`grouping`)

| `grouping`      | format `number`                          | format "unchanged"                       |
| --------------- | ---------------------------------------- | ---------------------------------------- |
| absent          | `'`                                      | as today                                 |
| text            | that text                                | that text                                |
| `true`          | separator of the Home Assistant language | separator of the Home Assistant language |
| `false` or `""` | no separator                             | no separator                             |

With a separator set, it is inserted from 1000 on, also in languages that by default start grouping
at 10000.

In the number format the field is prefilled with `'`; emptying it stores `""`. With "unchanged" the
field is empty by default, and emptying it removes the key.

**Visible change:** existing number columns without a `grouping` key show `'` after the update. This
is intended and belongs in the changelog.

### Abbreviation (`abbreviate`, number format only)

- Values with a magnitude of 1000 or more (also negative ones) are divided by 1000 and get a `k`.
  Smaller values are written out.
- Without `decimals`, at most one decimal is shown (`12.5k`, `13k`); with it, exactly that many.
- The decimal sign follows the Home Assistant language. The separator is not applied.

### "Unchanged" with adjustments

| Value                                     | Effect                                                          |
| ----------------------------------------- | --------------------------------------------------------------- |
| number, neither `decimals` nor `grouping` | written as today, including `12.5k` for sensors without unit    |
| number, `decimals` or `grouping` set      | written in full, never with `k`; without `decimals` no rounding |
| date                                      | `style` applies if set, otherwise as today                      |
| text                                      | as today                                                        |
| any but date                              | `unit`, if set, replaces the sensor's unit                      |

`unit` also applies to the format "text". A value that does not fit is shown as without a format, as
today.

## Affected parts

| Area                                             | Change                                                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `src/core/format.ts`                             | parse and apply the new options; share the type detection                                                |
| `src/core/fields.ts`                             | apply "unchanged with adjustments"; unit for text                                                        |
| `src/core/editor.ts`                             | replace the object selector for columns, including the flatten / nest / match helpers it no longer needs |
| `src/cards/generic/devices/editor.ts`            | column list and sub-view (in their own file)                                                             |
| `src/core/locales/de.ts`, `en.ts`                | section names, new labels and hints                                                                      |
| `docs/cards/hoc-devices-card.md`, `CHANGELOG.md` | new options, new editor, the visible change                                                              |

## Testing

- Formatting: every `grouping` case, abbreviation with and without decimals, "unchanged" with and
  without adjustments, unit for text.
- Detection: number, date, text, attribute, missing value with and without device class.
- Editor: add, edit, delete, reorder; fields shown per type; YAML-only keys survive. The existing
  column tests move to the new editor.

## Left to the builder

Element names and file split, the markup of list and header, and the order of implementation.
