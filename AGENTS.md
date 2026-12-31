# AGENTS.md

This file provides guidance to AI agents when working with code in this repository.

## What this is

A dependency-free, vanilla-JS **dashboard library** that renders configurable, drag-and-drop dashboards into a DOM container. It is consumed as a bundled `<script>` by host applications (Hausgeist, Katmai). There is no framework, no `package.json`, and no npm dependencies in the source – everything is plain ES modules bundled into IIFEs.

The library has two flavors:
- **`dashboard`** – read-only rendering (display dashboards).
- **`dashboard-witheditor`** – rendering plus the visual editor (host pages that let users edit layouts).

The editor variant depends on **Frontfire 2** (`F` / `Frontfire`), provided by the host page as a global; the plain `dashboard` variant has no external dependency.

## Build

The project is built with **MiniWebCompiler** (Yves Goergen's standalone watch-and-compile tool, not an npm package). It reads `miniwebcompiler.json`, which lists the entry files to compile:
- SCSS entries (`src/css/dashboard.scss`, `src/css/dashboard-witheditor.scss`) → compiled + minified CSS in a sibling `build/` directory.
- JS entries (`src/js/dashboard.js`, `src/js/dashboard-witheditor.js`) → ES-module `import`s are bundled (Rollup-style) into a single IIFE, written to `build/` as both unminified and `.min.js`.

There is no CLI in this repo to invoke directly; MiniWebCompiler watches the listed files and recompiles on save. The build output lives in `src/js/build/` and `src/css/build/` – **these are the distributable artifacts**. They are gitignored, so a fresh clone needs a build before the tests, the demo page or a host page can use them. `miniwebcompiler.cmd` is a local-only post-build hook (gitignored) that copies the output into consuming projects' `wwwroot`.

`keepUnminifiedFiles: true` in `miniwebcompiler.json` is why both minified and unminified bundles exist.

### Bundle directives

The entry JS files (`src/js/dashboard.js`, `src/js/dashboard-witheditor.js`) begin with special comment directives that control the bundler – edit these only deliberately:
```
/* iife-params(window, document) */     // formal params of the generated IIFE
/* iife-args(window, document) */       // actual args passed in (Frontfire as F for the editor build)
/* build-dir(build) */                  // output subdirectory
/* no-bundle-suffix */                  // output keeps the entry name, no ".bundle" suffix
```
The entry files are pure manifests: an ordered list of `import "./..."` statements. To add a new module to a bundle, add its import here.

## Tests

Tests run in a real browser, without any dependencies. The runner is an adapted copy of the one in Frontfire 2. Each suite in `test/` is an HTML page (`*-tests.html`) that can be opened directly and only calls `runTests(libraryName, testFiles)` from `test/test-runner.js`. There is no CI test step.

- `test/run-tests.cmd` runs all suites in a headless browser and sets the exit code. It uses the first installed browser of Edge, Chrome and Firefox; select one with `-Browser firefox` or use every installed one with `-Browser all`. New `*-tests.html` pages are found automatically.
- **The build files are tested**, because browsers cannot load the source modules directly. Make sure that MiniWebCompiler has updated them after changing the source. Use `-Min` or add `?min` to the page URL to test the minified files.
- The API is a small subset of `node:test` and `node:assert`: `describe()`, `test()` and `assert` with `deepEqual`, `equal`, `notEqual`, `ok` and `throws`. Test functions can be async.
- Tests that need the DOM use the `container` element passed to the test function. Create dashboards with `runWithDashboard()` from `test/test-helpers.js`, which also removes them. Wait for asynchronous effects with `waitUntil()`, not for a fixed time.
- The tests for DST transitions need a system time zone with Central European Time and fail with a message about that otherwise.
- `test/lib/frontfire2/` is a copy of the Frontfire 2 release files that the editor needs.

### Fake RMP clients

`test/fake-rmp-client.js` contains `FakeRmp1Client` and `FakeRmp2Client`, which replace the real clients in tests and in the demo. They keep track of the observed topics and serve fixed or generated data, all without a connection. The topic definitions are described at the constructor of `FakeRmpClient`. When a data manager uses another feature of a real client, add it there as well.

`test/datamanager-tests.js` runs the same tests for both data managers. Add new ones for both versions, unless a feature exists in only one of them.

### Demo page

`test/demo.html` shows most item types with generated data, using RMPv2 or with `?rmp=1` RMPv1. `test/demo.js` is the host-page reference implementation: it wires up the `Dashboard`, a data manager, the `DashboardEditor`, theme handling and the print preview. When changing the public API, update this file to match.

## Architecture

### Plugin registry (the core pattern)

`src/js/dashboard/dashboard.js` defines the `Dashboard` constructor and a module-private `dashboardPlugins` map. Every item type (layout or content) is a **plugin** registered via `Dashboard.addPlugin(plugin)`. `addPlugin` merges into an existing plugin of the same `type` if present, so the editor build can extend a rendering plugin with editor-only properties using the same `type` string.

Each rendering plugin (`src/js/dashboard/dashboard-*.js`) provides:
- `type` – unique string id.
- `isLayoutType` – true for containers (`vertical`, `horizontal`).
- `addItem(container, item, options, dashboard)` – builds the DOM and, critically, assigns lifecycle hooks onto the `item` object (see below).
- `getDataSources(item)` – (content items) returns the data subscriptions the item needs.
- `itemMinSize`, `getLayoutMinWidth(...)`, `iconSVG`, etc.

Each editor plugin (`src/js/dashboard-editor/dashboard-editor-*.js`) re-registers the **same `type`** with `name`, `iconSVG`, and `getProperties(key)` returning the editable property descriptors (with `group`, `getter`, `setter`, `type`, German `name`/`description`). Use `Dashboard.defaultPropertyGetter("path","to","prop")` / `defaultPropertySetter(...)` (and the negating variants) to bind properties to nested item keys.

To add a new item type: create `src/js/dashboard/dashboard-<type>.js`, add its import to **both** `dashboard.js` and `dashboard-witheditor.js`; create `src/js/dashboard-editor/dashboard-editor-<type>.js` and add its import to `dashboard-witheditor.js` only.

### Item lifecycle hooks

An `item` is a plain JSON-serializable object describing one node. During `addItem`, plugins attach underscore-prefixed function/state properties to it. **Any key starting with `_` is runtime-only and must never be persisted** (`Dashboard.cleanJSON` strips them). The conventional hooks (documented in detail at the top of `dashboard.js`):
- `_node` – the item's DOM element.
- `_resize()` – layout size changed.
- `_redraw(recursive)` – full rebuild.
- `_update()` – data changed; redraw quickly.
- `_remove()` – detach from document.
- `_setEditMode(editMode)` / `_releaseItems()` / `_setOptions(opts)` / `_setSystemTimeOffset(ms)` – see core docs.
- `_parent`, `_effectiveBackground`, `_isRootLayout`, `_singleInRow` – computed state.

The root layout is always treated as a `vertical` layout. Layout plugins recurse into `item.items`.

### Rendering vs. drawing components

`src/js/components/` holds standalone SVG drawing widgets (`gauge.js`, `plot.js`, `piechart.js`, `heatmap.js`, `symbolgraphic.js`), each publishing a global constructor (`window.Gauge`, etc.) with its own options object. Dashboard item plugins (`dashboard-gauge.js`, etc.) wrap these components, mapping persisted item properties to component options. Keep the component generic and the dashboard plugin responsible for item wiring.

`src/js/util/` holds helpers: `graphictools.js` (`GraphicTools` – color blending/selection, text-color contrast, number/text formatting, font loading, the `SVG` helper), `timeformat.js` (`TimeFormat`), `timeinterval.js` (`TimeInterval`, DST-aware time stepping).

### Accessible names

The dashboard core makes each item with a title a group with that name (`role="group"`). A drawing is a single image (`role="img"`) that is named by its current values, set with `SVG.setAccessibleName()` whenever the values change; its axis labels and other texts are not accessible separately. A drawing without a value, such as a fixed symbol, is hidden from assistive technology. Items that show their content as text need no name. A new drawing component does the same; host pages also find items by these names in their tests.

### Data flow

The dashboard core is data-agnostic. A **data manager** bridges items to a live source:
- `src/js/data/rmp1datamanager.js` / `rmp2datamanager.js` – manage RMP (a pub/sub protocol; client provided by the host as `RmpClient`) subscriptions.
- The dashboard exposes `setUpdateDataHandler` / `updateData()`; the data manager registers itself and, on relayout/update, calls each plugin's `getDataSources(item)` to compute the set of topics to subscribe.
- A data source object has `sourceId` (topic), `valueKey`, `useValueArray` (true = item wants the time-series array, false = only the latest value), and an `update` callback that the manager invokes (typically the item's `_update`) when data arrives.

### Editor

`src/js/dashboard-editor/dashboard-editor.js` defines `DashboardEditor(dashboard, editPanel)`: a tree of items plus a grouped property panel built from each plugin's `getProperties`. It coordinates selection/highlight with the dashboard core (`highlightItem`, `selectItem`), handles drag-and-drop reordering (the core computes drop gaps and insertion markers – see `addDropGap`, `updateInsertionMarker` in `dashboard.js`), and exposes handler hooks (`setSourceHandler`, `setDashboardHandler`, `setNewItemHandler`, `addChangeHandler`, and their description providers) that the host wires to its own pickers.

### Persistence

`Dashboard.cleanJSON(rootLayout, space)` serializes a layout to storable JSON: it drops `_`-prefixed keys and functions, validates type-scoped keys (e.g. `vertical:minHeight`, `options:itemSpacing`, `page:background`) against the owning plugin's declared properties, and recurses through `items`. This is the canonical save format and the inverse of the `rootLayout` object passed to `new Dashboard(...)`.

## Conventions

- **UI strings are German** (`name`/`description` in editor property descriptors, button labels in the demo page). Match the existing language when adding editor-facing text.
- **Type-scoped item keys** use a `prefix:key` form so the same property can vary per parent layout type, e.g. `vertical:viewHeight`, `horizontal:minWidth`. Layout-type keys are validated against the layout plugin during `cleanJSON`.
- Print/preview is a first-class mode: `dashboard-vertical.js` contains the page-pagination logic for printing (A4, headers/footers, scaling). Changes to vertical layout must keep print mode working.
- A short license header (MIT, "Copyright (c) ... Yves Goergen") tops each entry file. The full text is in `LICENSE`.
- `.local/` (design sources, notes) is gitignored. `.local/Katmai-Anpassungen.txt` tracks migration steps required in the consuming Katmai app on the next dashboard upgrade – consult it when making breaking API/naming changes.

## JavaScript coding guidelines

- Tabs for indentation, double quotes for strings and a semicolon after each statement. Use a template literal for a string with embedded values.
- Braces around a single-line body of an `if` statement are optional, but if any branch needs or has braces around the body, add them to all other branches as well. Always add braces around the body of other statements (loops, try etc.).
- An opening brace stays on the line of its statement. `else`, `catch` and `finally` start a new line after the closing brace.
  ```js
  if (dataObject) {
  	dataObject[key] = newObject[key];
  }
  else {
  	collection.add(newObject);
  }
  ```
- Declare variables with `let`. Use `const` only for values that are constant by meaning, such as limits, sizes and storage keys at module level (`const maxEntries = 150;`), not for every variable that happens not to be reassigned.
- Compare with `===` and `!==`. The only loose comparison is `== null` / `!= null`, which tests for both `null` and `undefined`. Where values of different types have to be compared, such as an ID from an input field with a number, convert one of them explicitly (`+value`) instead of relying on `==`. Use `?.` and `??` for values that may be missing.
- Wrap a conditional expression after `?` and `:`, so that both stay at the line ends like other operators. A chained conditional starts on a new line and puts each condition with its result on one line, with the fallback last.
  ```js
  let delayMs =
  	newLevelMode === custom ? 400 :
  	newLevel == 0 ? 3000 :
  	1500;
  ```
- Name a boolean parameter or local as a statement, usually with `is`, `has` or `use` (`isEnabled`).

## CSS/SCSS coding guidelines

- Tabs for indentation, double quotes for strings.
- An opening brace goes on a line of its own.
- Name CSS classes in kebab-case (`form-content`) and SCSS variables in camelCase (`$smallMenuMaxWidth`).
- Prefer the theme's CSS custom properties for colors (`var(--default-text-color)`). A literal color needs its dark theme counterpart, either with `light-dark()` or in a rule for the dark theme.
- Nest child selectors, parent references (`&`) and media queries inside the rule they modify.
  ```scss
  div.buttons
  {
  	margin-top: 1em;

  	@media (max-height: $smallHeaderMaxHeight)
  	{
  		margin-top: 8px;
  	}
  }
  ```
- SCSS comments use `//`.

## General coding guidelines

- When adding new methods/functions, sections or similar to a set where existing entries are sorted in alphabetical order, also insert new elements in alphabetical order. When renaming elements, move them to maintain the sort order.
- Never use EN-DASH (U+2013), EM-DASH (U+2014) or MINUS (U+2212) in code comments (string literals that need these characters are fine); find other ways to phrase it, e.g. using colon, semicolon or a new sentence and use a regular hyphen for maths or exceptional cases.
- Keep lines within 100 chars, counting a tab as 4 columns. Go past that only where a break would hurt readability or deviate from similar lines nearby, and rarely past 120.
- When wrapping calls, either move all call arguments together on the next line, or move each argument on its own line. Never place more than one argument in a line where all arguments span multiple lines. When wrapping arguments, always wrap the first argument and don't keep it on the line with the method name. Only deviate from this rule for groups of adjacent short arguments that belong together, e.g. coordinates with x and y, or maps with key and value, and where the line length limit is not exceeded.
- Prefer early returns over nested conditions: handle invalid and trivial cases first and keep the main path at the lowest indentation level.
- Files use CRLF line endings unless LF endings are necessary (e.g. for Bash scripts), and `.gitattributes` disables git's line ending normalization, so write new and edited files with CRLF. A tool that can only write LF endings needs a conversion of each file it creates to CRLF, with `unix2dos <file>...` in Git Bash, which keeps UTF-8 without BOM; edits keep a file's existing endings.
- Files use UTF-8 encoding without BOM.

## Comment policy

- Comments in English only.
- Wrap comments at 100 chars, with tab indentation of 4 columns, if the comment is multiple lines long. Single-line comments up to 120 chars are acceptable inside a body. Exceeding that makes side-by-side comparisons harder to read.
- Preserve existing comments verbatim unless your own change makes them incorrect.
- Don't compare with a previous version of the code, only mention what is there now.
- Magic values:
	- A literal a reader cannot name gets its name, not a sentence: `0x58   // RgbColor`. If the value appears in several places, consider giving it (and related values) a named constant instead of a comment.
	- A literal needs a reason only when a reader cannot tell from nearby code whether it is right: a margin or timing threshold, a value that must match something outside this file, or an exception carved out of a range.
	- A size or count whose only job is to fit its content needs neither; if it is wrong, the result shows it.
	- When the non-obvious part is the approach rather than the number, that is a rejected alternative, not a magic value.
- When you find a comment that already disagrees with the code, treat it as a bug to report, not a wording problem to fix silently. Possibly the code is wrong.
- When you find commented-out code that would need to be updated with your changes, report it.
- Do not invent a rationale to fill a comment; if the reason is unknown, state only what is known.

### Comments inside a body

- Only comment code whose purpose isn't obvious from naming.
- One short line per comment; no full sentences, no trailing periods.
- A comment that carries a reason rather than a label may run longer and be written as sentences, with normal punctuation.
- Never restate what the code does ("// increment counter").
- Don't add comments to code that had none, unless the logic is non-obvious.
- A comment explaining an absence has nothing to attach to, so it has to be phrased as a statement about what is there.
- Put three spaces between code and a trailing `//` comment on the same line.

### Function and class header comments

- Open with one short line, phrased so that someone scanning search results can tell whether it is relevant to them:
	- third person without a subject for anything that acts (`Writes the value to the file.`) or defines (`Defines the supported protocols.`)
	- a plain noun phrase for anything that only holds a value (`The unique ID of the dashboard.`)
- Add more only where a reader needs it in order not to break the code, and cannot get it from the code itself or its immediate surroundings (examples below). Having nothing to add is the normal case.
	- an ordering constraint
	- an invariant
	- coupling to something in another file
	- a protocol detail
	- an approach that was tried and does not work
	- why something a reader would expect to find is deliberately absent
- Prefer explaining why over what. The test is whether a reader could recover the sentence at a glance from the body itself; if they could, cut it.
- When adding or changing an exported or public member, give it a comment that at least states what it does. Also describe private members where it provides value and cannot easily be derived from the code. Prefer a more descriptive name over a simple description, e.g. `lastSeenUsers` instead of `users` with a comment stating "the users that were last seen".
- Put a function's header comment as `//` lines directly above the function, not as JSDoc, worded as the comment policy says for header comments. Describe a parameter that needs it on a line of its own as `name: description` or `name: (type) description` (with common types: boolean, number, string, object, array, function, any, or a class name), listing each type where different types are accepted.
  ```js
  // Returns the value of a setting, or undefined if it is not set.
  //
  // key: (string) The setting key.
  function getSettingValue(key) {
  ```

## Test guidelines

How the tests are set up and run is described in the Tests section above.

### Structure and naming

- Group the tests of a method, property or widget in `describe("<name>", ...)`. The test name states the behaviour in lower case and completes a sentence with the group name: `off` > `removes a one-time handler`. The name of a test where something is refused or ignored includes the condition for it (`ignores elements with a negative tabindex`).
- Each test covers exactly one behaviour: what the code must do on one input or event, with all its required effects, which a test may check with several assertions. Parts that depend on conditions of their own, which could each be varied and tested apart, belong into tests of their own.
- Variants of one behaviour are rows of an array that a `for` loop turns into one `test` each, with the variant in the test name.
- Separate arrange, act and assert by blank lines, without comments that name the phases. A sequence of dependent steps, like opening and closing a widget, may stay in one test that checks the state after each step; then separate the steps by blank lines.
- Pure functions with many input combinations, as in `GraphicTools`, `TimeFormat` and `TimeInterval`, are tested in compact tables instead: one test per method, with one line per case that contains the input, the call, the expected result and a short description of the case.

### Assertions

- Take expected values from the documentation or compute them independently, never from what the code returns. When the code contradicts the documentation, or a value looks wrong, report it as a suspected bug instead of adopting the value.
- Assert an effect that can be observed from outside, and its content rather than only its presence or number. Assert internal data only where nothing else shows the effect, such as event handlers that a widget must remove from the window or document.
- Use `assert.equal` or `assert.deepEqual` rather than `assert.ok` with a comparison, so that a failure shows the actual value. Add a message to each assertion if a test has several of them.
- Before asserting that something asynchronous did not happen, wait for a later effect of the same input that proves that it would have happened by then, not just for some time.

### Test data and shared state

- Keep the setup to what the behaviour needs. Put setup that several tests share into a helper function, but show the values that the expected result depends on in the test itself.
- A test does not depend on what an earlier test left behind. It creates its own elements in `container`, removes elements that a widget has moved out of it, and restores changed globals (such as `console.warn` or the document language) in `finally`.
- Plugin registrations cannot be undone, so each test registers its own plugin with a unique `type`. A test with a lasting effect on all others comes last in its file, with a comment that says so.

### When to add tests

- A bugfix comes with a test that fails without the fix.
- New or changed behaviour of a public member comes with tests, including boundary values, empty collections and other input that the documentation mentions.
- After changing a script or a test, run the tests and state the result. Before a release, run them with and without `-Min` in all browsers.
