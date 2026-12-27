# Dashboard

<img src="dashboard.svg" width="96">

A JavaScript library that renders configurable dashboards into a web page, with plots, gauges, heat maps, single values, maps and more. Layouts are plain JSON objects. An optional visual editor lets users arrange and configure dashboards with drag and drop. The library runs entirely in the browser and is included with a `<script>` and a stylesheet, without a framework or package manager.

> **Status:** The library is used in production applications, but there is no stable release yet (version 1.0.0-dev). The API and the layout format may still change.

## Screenshot

![Dashboard with single values, a gauge, a traffic light, a weather image, a pie chart, line and bar plots and a heat map](demo.webp)

## Features

**Layout**

- Nested vertical and horizontal layouts that adapt to the available width. Horizontal layouts wrap their items into multiple rows as needed.
- Map layout that places other items at geographic coordinates
- Light and dark theme, with separate colors for each
- Printing on A4 pages in portrait or landscape format with automatic page breaks, headers and footers, including a print preview (for a PDF export)

**Content items**

| Type | Displays |
| --- | --- |
| `text` | Static text with simple inline formatting |
| `value` | One or more current values with unit, description and value-to-text mapping |
| `plot` | Time series as lines, areas or bars, with optional stacking, secondary axis, logarithmic scale and markers |
| `heatmap` | Time series as colored cells in a time grid, or as a table |
| `gauge` | A current value on a round scale with a pointer |
| `piechart` | The shares of multiple current values |
| `image` | An image, optionally selected by a value |
| `symbol` | A built-in symbol such as a traffic light, flag or weather symbol, optionally selected by a value |

**Live data**

- Ready-made data managers for RMP, a publish/subscribe protocol
- Pause and resume of live updates
- Fixed point in time for historic views
- Interface for connecting other data sources

**Editor**

- Tree view of all items and a property panel
- Drag and drop in the tree and directly in the dashboard
- Hooks for the application's own pickers for data sources and linked dashboards

### What it doesn't do

Some of these may be unexpected:

- **No storage or server part.** The application loads and saves the layout JSON and manages users and permissions.
- **No undo in the editor.** The editor changes the layout object directly. To discard changes, the application must restore its last saved layout.
- **The editor is only available in German.** The map controls are German as well. Number and date formats support German and English and can be customized.
- **No zooming or panning in plots.** The time span is part of the layout. (It's on the to-do list.)
- **The time axis is the only X axis.** There are no scatter plots or category axes.
- **Maps require [Mapbox](https://www.mapbox.com/).** You need your own access token, and Mapbox GL JS is loaded from the Mapbox servers when a dashboard contains a map. Nothing is loaded from there otherwise.
- **Accessibility is limited.** Charts are drawn as SVG without ARIA information or a text alternative.

## Getting started

The compiled files are not included in the repository. There is no release to download yet, so you need to [build them](#building) first. There are two variants, use only one of them on a page:

| Variant | Files | Requires |
| --- | --- | --- |
| Display only | `src/js/build/dashboard.min.js`<br>`src/css/build/dashboard.min.css` | Nothing |
| Display and editor | `src/js/build/dashboard-witheditor.min.js`<br>`src/css/build/dashboard-witheditor.min.css` | [Frontfire 2](https://github.com/ygoe/Frontfire2) |

Unminified files are in the same directories.

The [demo page](#demo) is a complete example of a page with a dashboard, (generated) live data and the editor. Its code is in [demo.html](test/demo.html) and [demo.js](test/demo.js).

### Showing a dashboard

This page works without any other files. Adjust the paths to where you copied the library.

```html
<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<title>Dashboard</title>
	<link rel="stylesheet" href="dashboard.min.css">
</head>
<body>
	<div class="dashboard-container">
		<div id="dashboard"></div>
	</div>

	<script src="dashboard.min.js"></script>
	<script>
		let rootLayout = {
			items: [
				{
					type: "horizontal",
					items: [
						{
							type: "value",
							title: "Temperature",
							values: [{ unit: "°C", decimals: 1, _value: 21.5 }]
						},
						{
							type: "gauge",
							title: "Humidity",
							options: { unit: "%", minValue: 0, maxValue: 100 },
							_value: 48
						}
					]
				}
			]
		};
		let options = {
			defaultItemBackground: "#f0f0f0;#303030",
			pageFooter: "{PAGENO} / {PAGECOUNT}"
		};
		let container = document.getElementById("dashboard");
		let dashboard = new Dashboard(container, rootLayout, options);
	</script>
</body>
</html>
```

Things to know:

- The options argument is required, even if it is an empty object.
- Set the `lang` attribute of the page before loading the script. It selects the number and date format (`de` or `en`).
- The dashboard adapts to changes of the window size. If only the container size changes, call `dashboard.relayout()`.
- The dark theme is not detected automatically. Set the `dark` option, and after a change call `dashboard.setOptions(options)` and `dashboard.relayout(true)`.
- To show maps, set `Dashboard.mapboxAccessToken` before creating the dashboard.

All options are described at the top of [dashboard.js](src/js/dashboard/dashboard.js).

### Adding the editor

The editor needs the "UI Complete" variant of Frontfire 2, loaded before the dashboard script. The `singlefile` version already includes all of its dependencies:

```html
<link rel="stylesheet" href="frontfire-ui-complete.min.css">
<link rel="stylesheet" href="dashboard-witheditor.min.css">

<script src="frontfire-ui-complete-singlefile.min.js"></script>
<script src="dashboard-witheditor.min.js"></script>
```

Provide an empty element for the editor panel, then start and end editing like this:

```js
let editor;

function startEditing() {
	dashboard.setEditMode(true);
	editor = new DashboardEditor(dashboard, document.getElementById("edit-panel"));
}

function finishEditing() {
	editor.close();
	dashboard.setEditMode(false);
	document.getElementById("edit-panel").replaceChildren();
	return Dashboard.cleanJSON(dashboard.getRootLayout());
}
```

`Dashboard.cleanJSON` returns the layout as a JSON string for storage. It only works in the variant with the editor. To load the layout again, pass the parsed JSON to `new Dashboard(...)` or `dashboard.setRootLayout(...)`.

Users can select data sources and linked dashboards only if the application provides a selection. Use `editor.setSourceHandler` and `editor.setDashboardHandler` for that. These and other methods are described in [dashboard-editor.js](src/js/dashboard-editor/dashboard-editor.js). Some editor dialogs use Font Awesome 5 class names for button icons. The icons are missing if the page doesn't include that font, but the buttons still work.

### Connecting live data

Live data is transferred with RMP, the Routed Messaging Protocol. The JavaScript client and the .NET router are available at [ygoe/Messaging](https://github.com/ygoe/Messaging). Load its `rmp-client.js` and connect it to the dashboard with a data manager:

```js
let dataManager = new Rmp2DataManager(dashboard);
dataManager.setDebugLog(false);

let client = new RmpClient();
client.onPost = (topic, itemOrItems) => dataManager.rmpOnPost(topic, itemOrItems);
client.onConnect = event => dataManager.rmpConnected(client, event);
client.connect("wss://example.com/rmp", true);
```

Then set the RMP topic as `sourceId` where a value is displayed:

```js
{
	type: "value",
	title: "Temperature",
	values: [{ unit: "°C", decimals: 1, sourceId: "sensors.temperature" }]
}
```

The data manager observes exactly the topics and time ranges that the visible items need. If the posted data is an object, `valueKey` selects the property to display. Debug messages are written to the browser console unless you turn them off as shown above.

`Rmp1DataManager` is for existing applications that still use RMP version 1.

### Using other data sources

Without a data manager, set the values yourself and update the item. For a time series, set an array of points sorted by time:

```js
// Item with a single value: gauge, image, symbol
gaugeItem._value = 52;
gaugeItem._update();

// Item with multiple values: value (for piechart, use item.options.values)
valueItem.values[0]._value = 22.1;
valueItem._update();

// Item with time series: plot, heatmap
let series = plotItem.options.seriesList[0];
series._values = [
	{ time: new Date("2026-01-01T12:00:00"), value: 20.4 },
	{ time: new Date("2026-01-01T12:10:00"), value: 20.9 }
];
plotItem._update(series);
```

For a complete integration, write your own data manager. It asks the plugin of each visible item for its data sources with `getDataSources(item)`. Register it with `dashboard.setUpdateDataHandler` and `dashboard.addRelayoutHandler`. [rmp2datamanager.js](src/js/data/rmp2datamanager.js) serves as an example.

### Using the components without a dashboard

The drawing components can also be used on their own, outside a dashboard: `Plot`, `HeatMap`, `Gauge`, `PieChart` and `SymbolGraphic`. Both variants of the library provide them as global constructors. Each one draws into a container element with the size in pixels from its options:

```js
let gauge = new Gauge(
	document.getElementById("gauge"),
	{ width: 200, height: 150, unit: "%", minValue: 0, maxValue: 100 },
	48);
gauge.setValue(52);

let series = { label: "Temperature", color: "red", _values: [] };
let plot = new Plot(
	document.getElementById("plot"),
	{ width: 600, height: 250, unit: "°C", timeSpanSeconds: 3600, seriesList: [series] });
series._values.push({ time: new Date(), value: 20.4 });
plot.redraw();
```

A component doesn't follow size changes of its container. Pass the new size to `setOptions` together with all other options, then call `redraw`. Call `remove` when you no longer need it. The options are described at the top of each file in [src/js/components](src/js/components).

To build your own bundle with only some components, also include the files from [src/js/util](src/js/util) that they depend on.

## General concepts

### Items and layouts

A dashboard is a tree of items. Each item is an object with a `type` and further properties that depend on the type. Layout items (`vertical`, `horizontal`, `map`) contain other items in their `items` array, content items display something. The root item is always a vertical layout and needs no type.

The properties of each type are described in its file in [src/js/dashboard](src/js/dashboard). For charts, gauges and symbols, the `options` object is described in the matching file in [src/js/components](src/js/components).

### Size and position

Items are not placed on a fixed grid. How an item is arranged depends on its parent layout, so these properties are prefixed with the layout type:

- **`vertical:`** Items are stacked and use the full width. `vertical:viewHeight` is the height in percent of the browser viewport, 20 by default.
- **`horizontal:`** Items are placed side by side. As many items as fit with their `horizontal:minWidth` share a row, and the remaining width is distributed by `horizontal:weight`. All items in a row have the same height.
- **`map:`** Items are placed at `map:lat` and `map:lng` with a size in pixels.

An item can have properties for multiple layout types. Only those of its current parent are used, with one exception: `horizontal:minWidth` also counts for items nested deeper in a horizontal layout. Saving removes those that don't apply.

### Persistent and runtime data

All keys that start with an underscore are runtime data, such as `_value` or `_node`. They are added to the same item objects but never saved by `Dashboard.cleanJSON`. This means that the layout object you pass to the dashboard is modified, and that it can't be saved directly with `JSON.stringify`.

### Colors

A color is any CSS color, or two colors separated by a semicolon for the light and dark theme, such as `"white;#202020"`. If the DataColor library from Frontfire 2 is loaded, its color names like `"blue-0"` can be used as well.

### Plugins

Each item type is a plugin that is registered with `Dashboard.addPlugin`. Applications can add their own types this way, and the variant with the editor extends the same plugins with their editable properties. Note that the menu for new items in the editor currently has a fixed list of types and doesn't show additional ones.

## Browser requirements

Current versions of Firefox, Chrome and Chromium-based browsers (such as Edge), and Safari (only by spec, mostly untested) are supported. Browser versions released more than about 2 years ago are not supported. This is the same policy as for Frontfire 2.

Maps also have the requirements of Mapbox GL JS, including WebGL 2.

## Building

1. Install [Mini Web Compiler](https://github.com/ygoe/MiniWebCompiler) 2.3.0 or newer. It is a Windows application that includes all required build tools.
2. Add this directory as a project. The files to compile are listed in `miniwebcompiler.json`.
3. Compile all files. The output is written to `src/js/build` and `src/css/build`.
4. When you edit the source files, they are compiled automatically when saved.

The JavaScript entry files `src/js/dashboard.js` and `src/js/dashboard-witheditor.js` only import the modules to include. The special comments at their top control the bundling. The SCSS files with the same names in `src/css` are the entry files for the stylesheets.

For the code structure and coding guidelines, see [AGENTS.md](AGENTS.md).

## Demo and tests

The demo page and the tests load the compiled files, so you need to [build them](#building) first. Nothing else is required, all data is simulated in the browser.

### Demo

Open `test/demo.html` in a browser. It shows the dashboard from the screenshot above with live data. You can also try the editor, the dark theme and the print preview there.

### Tests

The tests run in an installed browser. This command runs all of them and shows the results:

```
test\run-tests.cmd
```

It uses the first installed browser of Edge, Chrome and Firefox. To select one, add `-Browser firefox`, for example, or `-Browser all` for every installed one. Add `-Min` to test the minified files. You can also open the `test/*-tests.html` pages directly.

The tests for daylight saving time need a system time zone with Central European Time and fail otherwise.

## License

[MIT License](LICENSE). Copyright Yves Goergen.
