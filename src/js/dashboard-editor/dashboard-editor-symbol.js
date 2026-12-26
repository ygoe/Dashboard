const itemType = "symbol";

let symbolDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Symbol",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><path d="M8.476,-0.155l-0.952,0l-1.683,5.183c-0,-0 -5.449,-0 -5.449,-0l-0.294,0.904l4.408,3.203c0,0 -1.684,5.183 -1.684,5.183l0.77,0.559l4.408,-3.203c-0,-0 4.408,3.203 4.408,3.203l0.77,-0.559l-1.684,-5.183c-0,0 4.408,-3.203 4.408,-3.203l-0.294,-0.904l-5.449,-0c0,-0 -1.683,-5.183 -1.683,-5.183Z" fill="#fff" fill-opacity="0.5"/><path d="M8,1.618l1.433,4.41l4.637,-0c-0,-0 -3.752,2.725 -3.752,2.725l1.433,4.41c0,0 -3.751,-2.725 -3.751,-2.725l-3.751,2.725c-0,0 1.433,-4.41 1.433,-4.41l-3.752,-2.725c0,-0 4.637,-0 4.637,-0l1.433,-4.41Z"/></svg>',

	// Gets all editable properties.
	getProperties: key => {
		if (!key) {
			return [
				// Layout (advanced)
				{
					key: "padding",
					group: "layout",
					advanced: true,
					sortPrio: 0,
					name: "Innenabstand",
					description: "Abstand zwischen dem Rand des Objekts und dem Inhalt",
					type: "number",
					unit: "px",
					min: 0,
					defaultValue: (item, dashboard) => dashboard.getDefaultItemPadding(item),
					getter: Dashboard.defaultPropertyGetter("options", "padding"),
					setter: Dashboard.defaultPropertySetter("options", "padding")
				},

				// Appearance
				{
					key: "blink",
					group: "appearance",
					sortPrio: 0,
					name: "Blinken",
					description: "Lässt das Symbol blinken (nicht von allen Symbolen unterstützt)",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "blink"),
					setter: Dashboard.defaultPropertySetter("options", "blink")
				},

				// Content
				{
					key: "title",
					group: "content",
					sortPrio: 0,
					autofocus: true,
					name: "Titel",
					description: "Überschrift des Objekts",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("title"),
					setter: Dashboard.defaultPropertySetter("title")
				},
				{
					key: "symbolName",
					group: "content",
					sortPrio: 1,
					name: "Symbol",
					description: "Name des Symbols, das angezeigt wird",
					type: "custom",
					getter: Dashboard.defaultPropertyGetter("options", "symbolName"),
					setter: Dashboard.defaultPropertySetter("options", "symbolName"),
					displayValue: (dashboard, value) => Promise.resolve(symbolDisplayName(dashboard, value)),
					emptyDisplayValue: "(Kein Symbol)",
					editor: symbolEditor
				},

				// Behavior
				{
					key: "href",
					group: "behavior",
					sortPrio: 0,
					name: "Link-Adresse",
					description: "URL, die gröffnet wird, wenn das Objekt angeklickt wird",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("href"),
					setter: Dashboard.defaultPropertySetter("href")
				},
				{
					key: "hrefDashboard",
					group: "behavior",
					sortPrio: 1,
					name: "Link-Dashboard",
					description: "Dashboard, das gröffnet wird, wenn das Objekt angeklickt wird",
					type: "dashboard",
					getter: Dashboard.defaultPropertyGetter("hrefDashboard"),
					setter: Dashboard.defaultPropertySetter("hrefDashboard")
				},
				{
					key: "openNewTab",
					group: "behavior",
					sortPrio: 2,
					name: "In neuem Tab öffnen",
					description: "Öffnet die URL beim Anklicken in einem neuen Tab oder Fenster",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("openNewTab"),
					setter: Dashboard.defaultPropertySetter("openNewTab")
				},

				// Data
				{
					key: "sourceId",
					group: "data",
					sortPrio: 0,
					name: "",
					description: "Datenquelle",
					type: "source",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("sourceId"),
					setter: Dashboard.defaultPropertySetter("sourceId")
				},
				{
					key: "map",
					group: "data",
					sortPrio: 1,
					name: "Wertebereiche",
					description: "Wertebereiche der Datenquelle, für die Symbole angezeigt werden (spätere Bereiche überschreiben vorherige Einträge)",
					type: "array",
					getter: Dashboard.defaultPropertyGetter("options", "map"),
					setter: Dashboard.defaultPropertySetter("options", "map"),
					itemSummary: o =>
						(o.min !== undefined ? o.min : "") +
						(o.max !== o.min ? "…" + (o.max !== undefined ? o.max : "") : "") +
						" → " + o.symbolName
				},

				// Data (advanced)
				{
					key: "valueKey",
					group: "data",
					advanced: true,
					sortPrio: 0,
					name: "Datenschlüssel",
					description: "Schlüssel in den Datensätzen, der zur Darstellung ausgewählt wird (Beispiele: value, time, severity)",
					type: "string",
					defaultValue: "value",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("valueKey"),
					setter: Dashboard.defaultPropertySetter("valueKey")
				},
			];
		}
		if (key === "map") {
			return [
				// Content
				{
					key: "min",
					group: "content",
					sortPrio: 0,
					name: "Anfangswert",
					description: "Kleinster Wert, für den dieses Symbol angezeigt wird",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("min"),
					setter: Dashboard.defaultPropertySetter("min")
				},
				{
					key: "max",
					group: "content",
					sortPrio: 1,
					name: "Endwert",
					description: "Größter Wert, für den dieses Symbol angezeigt wird",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("max"),
					setter: Dashboard.defaultPropertySetter("max")
				},
				{
					key: "symbolName",
					group: "content",
					sortPrio: 2,
					name: "Symbol",
					description: "Name des Symbols, das für diesen Wertebereich angezeigt wird",
					type: "custom",
					getter: Dashboard.defaultPropertyGetter("symbolName"),
					setter: Dashboard.defaultPropertySetter("symbolName"),
					displayValue: (dashboard, value) => Promise.resolve(symbolDisplayName(dashboard, value)),
					emptyDisplayValue: "(Kein Symbol)",
					editor: symbolEditor
				},
				{
					key: "blink",
					group: "content",
					sortPrio: 3,
					name: "Blinken",
					description: "Lässt das Symbol blinken (nicht von allen Symbolen unterstützt)",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("blink"),
					setter: Dashboard.defaultPropertySetter("blink")
				},
			];
		}
	}
};

Dashboard.addPlugin(symbolDashboardPlugin);

// All symbol names that are followed by a dash and a color specification.
const coloredSymbolPrefixes = {
	"map-marker": "Kartenmarker",
	"map-pin": "Kartenpin",
	"flag-right": "Flagge Rechteck rechts",
	"flag-left": "Flagge Rechteck links",
	"flag3-right": "Flagge Dreieck rechts",
	"flag3-left": "Flagge Dreieck links",
	"flagw-right": "Flagge Welle rechts",
	"flagw-left": "Flagge Welle links",
	"house1": "Haus 1 Etage",
	"house2": "Haus 2 Etagen",
	"house3": "Haus 3 Etagen",
	"house4": "Haus 4 Etagen",
	"house5": "Fabrik",
	"check": "Häkchen",
	"cross": "Kreuz",
	"triangle": "Dreieck",
	"square": "Quadrat",
	"hexagon": "Sechseck",
	"octagon": "Achteck",
	"sun": "Sonne",
	"moon": "Mond",
	"cloud": "Wolke",
	"waterdrops": "Wassertropfen",
	"snowflake": "Schneeflocke",
	"thunderbolt": "Blitz",
};

// Returns the visible name of the specified symbol name.
function symbolDisplayName(dashboard, value) {
	let match;

	match = value.match(/^traffic-lights-(.+)$/);
	if (match) {
		let displayValue = "Ampel";
		switch (match[1]) {
			case "off": return `${displayValue} aus`;
			case "red": return `${displayValue} rot`;
			case "yellow": return `${displayValue} gelb`;
			case "green": return `${displayValue} grün`;
			default: return `${displayValue} (${match[1]})`;
		}
	}

	match = value.match(/^signal-tower-(.+)$/);
	if (match) {
		let displayValue = "Signalsäule";
		switch (match[1]) {
			case "off": return `${displayValue} aus`;
			case "red": return `${displayValue} rot`;
			case "yellow": return `${displayValue} gelb`;
			case "green": return `${displayValue} grün`;
			default: return `${displayValue} (${match[1]})`;
		}
	}

	for (let prefix in coloredSymbolPrefixes) {
		match = value.match(new RegExp(`^${prefix}-(.+)$`));
		if (match) {
			let [lightColor, darkColor] = match[1].split(";").map(c => c.trim().toLowerCase());
			let color = dashboard.isDark() && darkColor !== undefined ? darkColor : lightColor;
			let description = GraphicTools.describeColor(color);
			return `${coloredSymbolPrefixes[prefix]} ${description}`;
		}
	}

	return `(${value})`;
}

// Returns the color parameter of the symbol name, if it is available.
function symbolColor(value) {
	if (value) {
		for (let prefix in coloredSymbolPrefixes) {
			let match = value.match(new RegExp(`^${prefix}-(.+)$`));
			if (match)
				return match[1];
		}
	}
	return null;
}

// Opens the symbol selection editor.
// Returns a Promise that resolves to the selected symbol when the editor is closed, or to null if
// the editor was cancelled.
//
// editObjects: The objects being edited. In this case, it can only be a single value range entry.
// prop: The property entry.
async function symbolEditor(dashboard, editObjects, prop) {
	let modalDiv = F('<div class="modal">');

	let heading = F('<h2 class="no-top-margin">');
	heading.textContent = "Symbol auswählen";
	modalDiv.append(heading);

	let selectedSymbol = prop.getter(editObjects[0]);
	let currentColor = symbolColor(selectedSymbol) ?? "red";
	let allSymbols = [], coloredSymbols = [];

	let listDiv = F('<div>');
	listDiv.style = {
		width: "100%",
		maxHeight: "calc(100vh - 200px)",
		overflowY: "auto",
		lineHeight: 0
	};
	let isDark = dashboard.isDark();
	allSymbols.push(addSymbolToList(listDiv, "traffic-lights-off", selectedSymbol, isDark));
	allSymbols.push(addSymbolToList(listDiv, "traffic-lights-red", selectedSymbol, isDark));
	allSymbols.push(addSymbolToList(listDiv, "traffic-lights-yellow", selectedSymbol, isDark));
	allSymbols.push(addSymbolToList(listDiv, "traffic-lights-green", selectedSymbol, isDark));
	allSymbols.push(addSymbolToList(listDiv, "signal-tower-off", selectedSymbol, isDark));
	allSymbols.push(addSymbolToList(listDiv, "signal-tower-red", selectedSymbol, isDark));
	allSymbols.push(addSymbolToList(listDiv, "signal-tower-yellow", selectedSymbol, isDark));
	allSymbols.push(addSymbolToList(listDiv, "signal-tower-green", selectedSymbol, isDark));
	for (let prefix in coloredSymbolPrefixes) {
		let entry = addSymbolToList(listDiv, prefix + "-" + currentColor, selectedSymbol, isDark);
		entry.options._symbolNamePrefix = prefix;
		allSymbols.push(entry);
		coloredSymbols.push(entry);
	}
	modalDiv.append(listDiv);
	listDiv.selectable();
	// TODO: Add 2D/grid layout to Frontfire selectable, support all 4 arrow keys for selection

	let buttons = F('<div class="buttons center">');
	modalDiv.append(buttons);
	let confirmButton = F('<button type="button" class="default">');
	confirmButton.textContent = "Übernehmen";
	buttons.append(confirmButton);
	let colorButton = F('<button type="button">');
	colorButton.textContent = "Farbe ändern";
	buttons.append(colorButton);
	let cancelButton = F('<button type="button" class="transparent">');
	cancelButton.textContent = "Abbrechen";
	buttons.append(cancelButton);

	let modal = modalDiv.modal();

	colorButton.on("click", async () => {
		// Remember dark theme now, it may change during colour selection
		let isDark = dashboard.isDark();
		let [lightColor, darkColor] = currentColor.split(";").map(c => c.trim().toLowerCase());
		let color = isDark && darkColor !== undefined ? darkColor : lightColor;

		let result = await F.colorPickerModal({
			color: color,
			colorUse: "foreground",
			separateDark: isDark || darkColor !== undefined,
			separateDarkChecked: darkColor !== undefined
		});
		let useSeparateDark = false;
		if (typeof result === "object") {
			useSeparateDark = !!result.separateDark;
			result = result.color;
		}

		// Don't change if the color picker was cancelled
		if (result !== undefined) {
			if (useSeparateDark) {
				// Separate colours shall be used.
				// Only update one colour if two are already set, or add the new dark colour.
				if (isDark) {
					darkColor = result;
				}
				else {
					lightColor = result;
				}
				result = lightColor + ";" + darkColor;
			}
			// Else, only keep the selected colour for light and dark theme.

			currentColor = result;

			// Update all symbols in the list
			coloredSymbols.forEach(entry => {
				entry.options.symbolName = entry.options._symbolNamePrefix + "-" + currentColor;
				entry.symbol.setOptions(entry.options);
				entry.node.dataset.name = entry.options.symbolName;
				entry.symbol.redraw();
			});
		}
	});

	modalDiv.on("close", () => {
		allSymbols.forEach(entry => entry.symbol.remove());
	});

	return new Promise((resolve, reject) => {
		// Confirm selection on double-click with primary mouse button on a symbol in the list
		listDiv.on("click", event => {
			if (event.button === 0 && event.detail === 2) {
				let item = F.findEventTarget(event, ".symbol-item");
				if (item) {
					modal.close();
					resolve(item.dataset.name);
				}
			}
		});
		confirmButton.on("click", () => {
			modal.close();
			resolve(listDiv.selectable.getSelection().first?.dataset.name);
		});
		cancelButton.on("click", () => {
			modal.close();
			resolve(null);
		});
	});
}

function addSymbolToList(listDiv, symbolName, selectedSymbol, isDark) {
	let container = F.c("div");
	container.F.style = {
		display: "inline-block",
		width: "60px",
		height: "60px",
		margin: "0 1px 1px 0",   // overrides Frontfire selectable
		padding: "5px",   // overrides Frontfire selectable
	};
	container.dataset.name = symbolName;
	container.classList.add("symbol-item");
	if (symbolName === selectedSymbol)
		container.classList.add("selected");
	listDiv.append(container);
	let options = {
		width: 50,
		height: 50,
		symbolName: symbolName,
		dark: isDark
	};
	let symbol = new SymbolGraphic(container, options, 0);
	return {
		node: container,
		symbol: symbol,
		options: options
	};
}
