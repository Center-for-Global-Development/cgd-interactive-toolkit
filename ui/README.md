# CGD UI (draft v0.1)

Shared controls for CGD interactives: buttons, toggles, selects, a searchable country picker, sliders, legends, tooltips and the small pieces around a chart. The goal is that a slider or toggle looks and behaves the same in every embed, whoever (or whatever agent) builds it.

**Status: draft for discussion.** Nothing here is final. Open questions for design are listed at the bottom of [`index.html`](index.html).

- `cgd-ui.css`: tokens and component styles. Required.
- `cgd-ui.js`: the behaviours CSS can't do: country picker, two-handle slider, slider fill and live values, tooltip, info-popover placement. About 6 KB gzipped (the CSS is about 8 KB), with no dependencies.
- `index.html`: the reference page, with every component live next to its markup. Start here.

There's no build step. Native HTML elements do the keyboard and screen-reader work, and the library makes them look like CGD. Without the script everything still works: the country picker is a plain `<select>` and a two-handle range is two sliders.

## Using it

**Copy the files into your project. Don't link to them here.** Every interactive keeps its own copy of a tagged release in `shared/cgd-ui/`. That way no published embed depends on this repo staying online, unchanged and correctly tagged. A mistake here can't take every past interactive down at once.

From the root of the interactive's repo, copy a release (here `ui-v0.1.0`):

```bash
V=ui-v0.1.0; mkdir -p shared/cgd-ui && for f in cgd-ui.css cgd-ui.js; do curl -fsSL "https://raw.githubusercontent.com/Center-for-Global-Development/cgd-interactive-toolkit/$V/ui/$f" -o "shared/cgd-ui/$f"; done && echo "$V" > shared/cgd-ui/VERSION
```

Then link the local copies:

```html
<link rel="stylesheet" href="https://use.typekit.net/ymp6ujv.css">
<link rel="stylesheet" href="shared/cgd-ui/cgd-ui.css">
...
<script src="shared/cgd-ui/cgd-ui.js"></script>
```

Load the script at the end of `<body>`. It enhances the page on load. If your code adds controls later, call `CGD.ui.init(container)`.

**Never edit the files in `shared/cgd-ui/`.** Put overrides in the project's own CSS (see the rules below). If the library can't do something, report it so it can be fixed in a new release. A vendored copy edited in place no longer matches any release, and nobody can tell what's in it.

To check that a project's copy still matches its release, which comms does at handoff:

```bash
V=$(cat shared/cgd-ui/VERSION); for f in cgd-ui.css cgd-ui.js; do curl -fsSL "https://raw.githubusercontent.com/Center-for-Global-Development/cgd-interactive-toolkit/$V/ui/$f" | cmp -s - "shared/cgd-ui/$f" && echo "$f matches $V" || echo "$f DIFFERS from $V"; done
```

The release is also written at the top of each file and is available as `CGD.ui.version` in the browser console.

To upgrade, run the copy command with the newer tag and re-test. Old interactives stay on whatever release they shipped with; that's intended.

Keep the iframe reset and resize script from the [coding standard](../interactive-coding-standard.md). This library doesn't replace them.

### Releasing

Releases are git tags named `ui-vMAJOR.MINOR.PATCH`. Before tagging, update the version line in both files' header comments and `version` in `cgd-ui.js`. **Never move or delete a tag once it's pushed.** Fix mistakes in a new release instead, because projects check their copies against the tag.

## Components

| Need | Use | Notes |
|---|---|---|
| One choice from 2–5 short options | `.cgd-segmented` | Radio inputs, so arrow keys work. Selection shown by solid fill. |
| One choice from a short list | `select.cgd-select` | |
| One choice from a long list (countries) | `select.cgd-select[data-cgd-combobox]` | Type to filter. Read `select.value` and listen for `change` as normal. |
| A number or text | `.cgd-input`, `.cgd-input-group` for units | |
| Items in a list, any number on | `.cgd-check` (in `.cgd-check-list`) | The website's square box, filled with a square when checked. Radios are round. |
| One setting, on or off | `.cgd-switch` with `role="switch"` | |
| A value on a scale | `input.cgd-range` + `<output for>` | |
| A span on a scale | `.cgd-range-dual` with two `input.cgd-range` | Thumbs can't cross. |
| Leave the interactive (download, read the paper) | `.cgd-btn--cta` | Gold with arrow, teal text; inverts on hover. |
| Main action / everything else (Reset, Add) / Cancel | `.cgd-btn--primary` / `.cgd-btn` / `.cgd-btn--quiet` | Solid teal / Teal 10% block / transparent. All 34px; `--sm` is 26px, `--icon` is square. |
| A link that should stand out | `a.cgd-accent-link` | Gold arrow square beside the link text. |
| Active filters the reader can remove | `.cgd-chips` of `button.cgd-chip` | `aria-label` says what each one removes. |
| Pages of results | `nav.cgd-pager` | `aria-current="page"` gets the gold bar. |
| Legend, possibly a filter | `.cgd-legend`, toggle items are `button[aria-pressed]` | Toggles are shown by tint, so "pick any" reads differently from "pick one". |
| Hover card for a data point | `CGD.ui.tooltip.show({title, rows, note}, event)` | One standard layout. Content is set as text. |
| A definition or method note | `button.cgd-info[popovertarget]` + `[popover].cgd-popover` | Native popover: Escape and click-outside close it. |
| "View the data", "How to read this", filter groups | `details.cgd-details` | Hairline rows, chevron on the right; stack them for an accordion. `cgd-count` for "(23)", `cgd-scroll-list` for long option lists. |
| Headline numbers | `.cgd-stats` / `.cgd-stat` | A strip, not cards. |
| Calculator outputs | `dl.cgd-results` | |
| Dynamic notes / empty state / dynamic title | `.cgd-notes` / `.cgd-empty` / `.cgd-title` | Static titles and sources belong in the CMS. |
| Category label / key finding | `.cgd-kicker` / `.cgd-callout` | Kicker is uppercase, for content types, not control labels. |

Lay a row of filters out with `.cgd-controls`. Put each control in a `.cgd-field` with a `.cgd-label`.

## Rules for people and agents

If you are an LLM building a CGD interactive, follow these:

1. Copy `cgd-ui.css` and `cgd-ui.js` from a tagged release into `shared/cgd-ui/` with the command above, and link the local copies. Never link to this repo or a CDN copy of it. Use the components above for every control they cover. Don't write your own slider, toggle, select, country picker, tooltip or legend styles.
2. Start from the markup in `index.html`. Copy the example, don't reinvent its structure.
3. Never edit the files in `shared/cgd-ui/`. Don't restyle `cgd-` classes in the figure's own CSS either. If something doesn't fit, change a token on the figure's root (for example `--cgd-control-h`) and note why in the README. If a token can't do it, flag it to comms; that's a gap in the library, not something to patch locally.
4. Never use `!important` against the library.
5. Chart marks (bars, lines, axes, map shapes) are the figure's own CSS. Use the palette arrays in `cgd-brand-reference.md`.
6. Wire tooltips to focus as well as hover, and give focusable chart marks an `aria-label`.

## Tokens

Components read role tokens (`--cgd-ui-accent`, `--cgd-ui-border`, `--cgd-ui-divider`…), and those point at the brand palette. Sizes are tokens too (`--cgd-fs-*`, `--cgd-control-h`, `--cgd-radius*`). The full list is at the top of `cgd-ui.css`, and swatches are in `index.html`.

Tints are CGD Teal at a stated strength, as in the website mockups: 10% (`--cgd-ui-tint`), 25% and 5%. The switch's off colour is mixed from Dark Gray so it clears 3:1 contrast.

## Where it came from

The look follows the cgdev.org redesign mockups (the agency's Figma element sheet and listing pages): 4px corners, the teal-on-gold arrow CTA, teal-tint buttons, square checkboxes, hairline filter groups, zebra tables and the gold "current" bar. Sizes and density follow the [Bilateral Remittances Matrix](https://center-for-global-development.github.io/Bilateral-remittances-matrix-update/preview.html) figures, which had settled a 34px control height, focus treatment and the stat strip across twelve embeds. Where the draft departs from the mockups (control size, field borders, sentence-case labels, focus rings) it's deliberate, and listed in the open questions in `index.html`. A review of seven recent interactives found the same handful of controls in nearly all of them, built differently each time: segmented toggles, country pickers, selects, sliders, legends, tooltips and explainers.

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
