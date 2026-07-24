# AGENTS.md

This file provides guidance to AI agents when working with code in this repository.

## What this is

A dependency-free, vanilla-JS **dashboard library** that renders configurable, drag-and-drop dashboards into a DOM container. It is consumed as a bundled `<script>` by host applications (Hausgeist, Katmai). There is no framework, no `package.json`, and no npm dependencies in the source — everything is plain ES modules bundled into IIFEs.

The library has two flavors:
- **`dashboard`** — read-only rendering (display dashboards).
- **`dashboard-witheditor`** — rendering plus the visual editor (host pages that let users edit layouts).

The editor variant depends on **Frontfire 2** (`F` / `Frontfire`), provided by the host page as a global; the plain `dashboard` variant has no external dependency.

## Build

The project is built with **MiniWebCompiler** (Yves Goergen's standalone watch-and-compile tool, not an npm package). It reads `miniwebcompiler.json`, which lists the entry files to compile:
- SCSS entries (`src/css/dashboard.scss`, `src/css/dashboard-witheditor.scss`, `test/css/page.scss`) → compiled + minified CSS in a sibling `build/` directory.
- JS entries (`src/js/dashboard.js`, `src/js/dashboard-witheditor.js`, `test/js/page.js`) → ES-module `import`s are bundled (Rollup-style) into a single IIFE, written to `build/` as both unminified and `.min.js`.

There is no CLI in this repo to invoke directly; MiniWebCompiler watches the listed files and recompiles on save. The committed build output lives in `src/js/build/` and `src/css/build/` — **these are the distributable artifacts** and are checked into git. `miniwebcompiler.cmd` is a local-only post-build hook (gitignored) that copies the output into consuming projects' `wwwroot`.

`keepUnminifiedFiles: true` in `miniwebcompiler.json` is why both minified and unminified bundles exist.

### Bundle directives

The entry JS files (`src/js/dashboard.js`, `src/js/dashboard-witheditor.js`) begin with special comment directives that control the bundler — edit these only deliberately:
```
/* iife-params(window, document) */     // formal params of the generated IIFE
/* iife-args(window, document) */       // actual args passed in (Frontfire as F for the editor build)
/* build-dir(build) */                  // output subdirectory
/* no-bundle-suffix */                  // output keeps the entry name, no ".bundle" suffix
```
The entry files are pure manifests: an ordered list of `import "./..."` statements. To add a new module to a bundle, add its import here.

## Testing / running

There is no automated test suite. Development is done by opening the HTML pages under `test/` in a browser (e.g. `test/demo.html`, `test/test.html`). The entire `test/` directory is **gitignored** — it is a local harness, not shipped.

`test/js/page.js` is the host-page reference implementation: it wires up the `Dashboard`, `DashboardEditor`, theme handling, edit/preview/save buttons, and a `Rmp1DataManager`. It also contains demo-data generators (`demoGenerator` fields on items) so the dashboard animates without a live data connection. When changing the public API, update this file to match.

## Architecture

### Plugin registry (the core pattern)

`src/js/dashboard/dashboard.js` defines the `Dashboard` constructor and a module-private `dashboardPlugins` map. Every item type (layout or content) is a **plugin** registered via `Dashboard.addPlugin(plugin)`. `addPlugin` merges into an existing plugin of the same `type` if present, so the editor build can extend a rendering plugin with editor-only properties using the same `type` string.

Each rendering plugin (`src/js/dashboard/dashboard-*.js`) provides:
- `type` — unique string id.
- `isLayoutType` — true for containers (`vertical`, `horizontal`).
- `addItem(container, item, options, dashboard)` — builds the DOM and, critically, assigns lifecycle hooks onto the `item` object (see below).
- `getDataSources(item)` — (content items) returns the data subscriptions the item needs.
- `itemMinSize`, `getLayoutMinWidth(...)`, `iconSVG`, etc.

Each editor plugin (`src/js/dashboard-editor/dashboard-editor-*.js`) re-registers the **same `type`** with `name`, `iconSVG`, and `getProperties(key)` returning the editable property descriptors (with `group`, `getter`, `setter`, `type`, German `name`/`description`). Use `Dashboard.defaultPropertyGetter("path","to","prop")` / `defaultPropertySetter(...)` (and the negating variants) to bind properties to nested item keys.

To add a new item type: create `src/js/dashboard/dashboard-<type>.js`, add its import to **both** `dashboard.js` and `dashboard-witheditor.js`; create `src/js/dashboard-editor/dashboard-editor-<type>.js` and add its import to `dashboard-witheditor.js` only.

### Item lifecycle hooks

An `item` is a plain JSON-serializable object describing one node. During `addItem`, plugins attach underscore-prefixed function/state properties to it. **Any key starting with `_` is runtime-only and must never be persisted** (`Dashboard.cleanJSON` strips them). The conventional hooks (documented in detail at the top of `dashboard.js`):
- `_node` — the item's DOM element.
- `_resize()` — layout size changed.
- `_redraw(recursive)` — full rebuild.
- `_update()` — data changed; redraw quickly.
- `_remove()` — detach from document.
- `_setEditMode(editMode)` / `_releaseItems()` / `_setOptions(opts)` / `_setSystemTimeOffset(ms)` — see core docs.
- `_parent`, `_effectiveBackground`, `_isRootLayout`, `_singleInRow` — computed state.

The root layout is always treated as a `vertical` layout. Layout plugins recurse into `item.items`.

### Rendering vs. drawing components

`src/js/components/` holds standalone SVG drawing widgets (`gauge.js`, `plot.js`, `piechart.js`, `heatmap.js`, `symbolgraphic.js`), each publishing a global constructor (`window.Gauge`, etc.) with its own options object. Dashboard item plugins (`dashboard-gauge.js`, etc.) wrap these components, mapping persisted item properties to component options. Keep the component generic and the dashboard plugin responsible for item wiring.

`src/js/util/` holds helpers: `graphictools.js` (`GraphicTools` — color blending/selection, text-color contrast, number/text formatting, font loading, the `SVG` helper), `timeformat.js` (`TimeFormat`), `timeinterval.js` (`TimeInterval`, DST-aware time stepping).

### Data flow

The dashboard core is data-agnostic. A **data manager** bridges items to a live source:
- `src/js/data/rmp1datamanager.js` / `rmp2datamanager.js` — manage RMP (a pub/sub protocol; client provided by the host as `RmpClient`) subscriptions.
- The dashboard exposes `setUpdateDataHandler` / `updateData()`; the data manager registers itself and, on relayout/update, calls each plugin's `getDataSources(item)` to compute the set of topics to subscribe.
- A data source object has `sourceId` (topic), `valueKey`, `useValueArray` (true = item wants the time-series array, false = only the latest value), and an `update` callback that the manager invokes (typically the item's `_update`) when data arrives.

### Editor

`src/js/dashboard-editor/dashboard-editor.js` defines `DashboardEditor(dashboard, editPanel)`: a tree of items plus a grouped property panel built from each plugin's `getProperties`. It coordinates selection/highlight with the dashboard core (`highlightItem`, `selectItem`), handles drag-and-drop reordering (the core computes drop gaps and insertion markers — see `addDropGap`, `updateInsertionMarker` in `dashboard.js`), and exposes handler hooks (`setSourceHandler`, `setDashboardHandler`, `setNewItemHandler`, `addChangeHandler`, and their description providers) that the host wires to its own pickers.

### Persistence

`Dashboard.cleanJSON(rootLayout, space)` serializes a layout to storable JSON: it drops `_`-prefixed keys and functions, validates type-scoped keys (e.g. `vertical:minHeight`, `options:itemSpacing`, `page:background`) against the owning plugin's declared properties, and recurses through `items`. This is the canonical save format and the inverse of the `rootLayout` object passed to `new Dashboard(...)`.

## Conventions

- **UI strings are German** (`name`/`description` in editor property descriptors, button labels in the test harness). Match the existing language when adding editor-facing text.
- **Type-scoped item keys** use a `prefix:key` form so the same property can vary per parent layout type, e.g. `vertical:viewHeight`, `horizontal:minWidth`. Layout-type keys are validated against the layout plugin during `cleanJSON`.
- Print/preview is a first-class mode: `dashboard-vertical.js` contains the page-pagination logic for printing (A4, headers/footers, scaling). Changes to vertical layout must keep print mode working.
- Indentation is **tabs**, license header (BSD-style, "Copyright (c) ... Yves Goergen") tops each entry file.
- `.local/` (design sources, notes) is gitignored. `.local/Katmai-Anpassungen.txt` tracks migration steps required in the consuming Katmai app on the next dashboard upgrade — consult it when making breaking API/naming changes.

## Comment policy

- Only comment code whose purpose isn't obvious from naming.
- One short line per comment; no full sentences, no trailing periods.
- Never restate what the code does ("// increment counter").
- Don't add comments to code that had none, unless the logic is non-obvious.
- Preserve existing comments verbatim unless they become incorrect.
- Don't compare with a previous version of the code, only mention what is there now.
- When mentioning a code symbol (e.g. an enum flag like "Complete") that happens to be an adjective or other existing word, preserve the symbol's casing for differentiation.
- Never use EN-DASH (U+2013), EM-DASH (U+2014) or MINUS (U+2212) in code comments.
