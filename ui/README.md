# CGD UI (draft v0.1)

Shared controls for CGD interactives: buttons, toggles, selects, a searchable country picker, sliders, legends, tooltips and the small pieces around a chart. The goal is that a slider or toggle looks and behaves the same in every embed, whoever (or whatever agent) builds it.

**Status: draft for discussion.** Nothing here is final. Open questions for design are listed at the bottom of [`index.html`](index.html).

- `cgd-ui.css`: tokens and component styles. Required.
- `cgd-ui.js`: the behaviours CSS can't do: country picker, two-handle slider, slider fill and live values, tooltip, info-popover placement. About 6 KB gzipped (the CSS is about 8 KB), with no dependencies.
- `index.html`: the reference page, with every component live next to its markup. Start here.

There's no build step. Native HTML elements do the keyboard and screen-reader work, and the library makes them look like CGD. Without the script everything still works: the country picker is a plain `<select>` and a two-handle range is two sliders.

## Using it

When tagged, load a pinned version from jsDelivr. It serves files straight from this repo and minifies on request:

```html
<link rel="stylesheet" href="https://use.typekit.net/ymp6ujv.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Center-for-Global-Development/cgd-interactive-toolkit@ui-v0.1.0/ui/cgd-ui.min.css">
...
<script src="https://cdn.jsdelivr.net/gh/Center-for-Global-Development/cgd-interactive-toolkit@ui-v0.1.0/ui/cgd-ui.min.js"></script>
```

Load the script at the end of `<body>`. It enhances the page on load. If your code adds controls later, call `CGD.ui.init(container)`.

Always pin a version tag (`@ui-v0.1.0`), never a branch. A pinned version never changes under a published embed, and new interactives pick up new versions. To have no external dependency at all, copy the two files into the project's `shared/` folder instead.

Keep the iframe reset and resize script from the [coding standard](../interactive-coding-standard.md). This library doesn't replace them.

## Components

| Need | Use | Notes |
|---|---|---|
| One choice from 2–5 short options | `.cgd-segmented` | Radio inputs, so arrow keys work. Selection shown by solid fill. |
| One choice from a short list | `select.cgd-select` | |
| One choice from a long list (countries) | `select.cgd-select[data-cgd-combobox]` | Type to filter. Read `select.value` and listen for `change` as normal. |
| A number or text | `.cgd-input`, `.cgd-input-group` for units | |
| Items in a list, any number on | `.cgd-check` (in `.cgd-check-list`) | Native, tinted with `accent-color`. |
| One setting, on or off | `.cgd-switch` with `role="switch"` | |
| A value on a scale | `input.cgd-range` + `<output for>` | |
| A span on a scale | `.cgd-range-dual` with two `input.cgd-range` | Thumbs can't cross. |
| Main action / other / reset / leave the page | `.cgd-btn--primary` / `.cgd-btn` / `.cgd-btn--quiet` / `.cgd-btn--cta` | All 34px. `--sm` is 26px, `--icon` is square. |
| Legend, possibly a filter | `.cgd-legend`, toggle items are `button[aria-pressed]` | Toggles are shown by tint, so "pick any" reads differently from "pick one". |
| Hover card for a data point | `CGD.ui.tooltip.show({title, rows, note}, event)` | One standard layout. Content is set as text. |
| A definition or method note | `button.cgd-info[popovertarget]` + `[popover].cgd-popover` | Native popover: Escape and click-outside close it. |
| "View the data", "How to read this" | `details.cgd-details` | |
| Headline numbers | `.cgd-stats` / `.cgd-stat` | A strip, not cards. |
| Calculator outputs | `dl.cgd-results` | |
| Dynamic notes / empty state / dynamic title | `.cgd-notes` / `.cgd-empty` / `.cgd-title` | Static titles and sources belong in the CMS. |

Lay a row of filters out with `.cgd-controls`. Put each control in a `.cgd-field` with a `.cgd-label`.

## Rules for people and agents

If you are an LLM building a CGD interactive, follow these:

1. Load `cgd-ui.css` and `cgd-ui.js`. Use the components above for every control they cover. Don't write your own slider, toggle, select, country picker, tooltip or legend styles.
2. Start from the markup in `index.html`. Copy the example, don't reinvent its structure.
3. Don't restyle `cgd-` classes in the figure's own CSS. If something doesn't fit, change a token on the figure's root (for example `--cgd-control-h`) and note why in the README. If a token can't do it, flag it to comms; that's a gap in the library, not something to patch locally.
4. Never use `!important` against the library.
5. Chart marks (bars, lines, axes, map shapes) are the figure's own CSS. Use the palette arrays in `cgd-brand-reference.md`.
6. Wire tooltips to focus as well as hover, and give focusable chart marks an `aria-label`.

## Tokens

Components read role tokens (`--cgd-ui-accent`, `--cgd-ui-border`, `--cgd-ui-divider`…), and those point at the brand palette. Sizes are tokens too (`--cgd-fs-*`, `--cgd-control-h`, `--cgd-radius*`). The full list is at the top of `cgd-ui.css`, and swatches are in `index.html`.

The one colour not in the brand palette is `--cgd-ui-tint` (`#EEF4F5`, a pale teal for hover and highlighted rows). The switch's off colour is mixed from Dark Gray so it clears 3:1 contrast.

## Where it came from

The house values come from the [Bilateral Remittances Matrix](https://center-for-global-development.github.io/Bilateral-remittances-matrix-update/preview.html) figures. That project had already settled on a 34px control height, pill toggles, focus treatment and the stat strip across twelve figures. A review of seven recent interactives found the same handful of controls in nearly all of them, built differently each time: segmented toggles, country pickers, selects, sliders, legends, tooltips and explainers.

## Not in this draft

- Chart-library themes (Chart.js defaults, a Plotly template) in CGD type and colour.
- A Leaflet theme for zoom buttons, popups and map legends.
- Tabs and multi-step layouts, as in the visa calculator.
- A multi-select country picker.

## Previewing locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/ui/. Opening `index.html` as a file also works, but Sofia Pro may not load.
