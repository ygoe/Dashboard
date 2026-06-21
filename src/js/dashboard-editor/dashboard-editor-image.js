const itemType = "image";

let imageDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Bild",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><rect x="0" y="0" width="16" height="16" style="fill:#fff;fill-opacity:0.5;stroke:#000;stroke-width:1px;"/><path d="M1,13l4.5,-4.5l2.5,2.5" style="fill:none;stroke:#000;stroke-width:1.2px;"/><path d="M6.5,12.5l5.5,-5.5l3,3" style="fill:none;stroke:#000;stroke-width:1.2px;"/><circle cx="4.5" cy="4.5" r="1.5"/></svg>',

	// Gets all editable properties.
	getProperties: key => {
		if (!key) {
			return [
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
					key: "src",
					group: "content",
					sortPrio: 5,
					name: "Bildquelle",
					description: "URL des Bilds, das angezeigt wird",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("src"),
					setter: Dashboard.defaultPropertySetter("src")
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
					description: "Wertebereiche der Datenquelle, für die andere Bilder angezeigt werden (spätere Bereiche überschreiben vorherige Einträge)",
					type: "array",
					getter: Dashboard.defaultPropertyGetter("map"),
					setter: Dashboard.defaultPropertySetter("map"),
					itemSummary: o =>
						(o.min !== undefined ? o.min : "") +
						(o.max !== o.min ? "…" + (o.max !== undefined ? o.max : "") : "") +
						" → " + o.src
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
					description: "Kleinster Wert, für den dieses Bild angezeigt wird",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("min"),
					setter: Dashboard.defaultPropertySetter("min")
				},
				{
					key: "max",
					group: "content",
					sortPrio: 1,
					name: "Endwert",
					description: "Größter Wert, für den dieses Bild angezeigt wird",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("max"),
					setter: Dashboard.defaultPropertySetter("max")
				},
				{
					key: "src",
					group: "content",
					sortPrio: 2,
					name: "Bildquelle",
					description: "URL des Bilds, das für diesen Wertebereich angezeigt wird",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("src"),
					setter: Dashboard.defaultPropertySetter("src")
				},
			];
		}
	}
};

Dashboard.addPlugin(imageDashboardPlugin);
