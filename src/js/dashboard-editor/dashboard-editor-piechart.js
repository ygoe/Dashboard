const itemType = "piechart";

let pieChartDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Kreisdiagramm",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="#fff" fill-opacity="0.5"/><path d="M8,1L8,5.001C6.345,5.001 5.001,6.345 5.001,8C5.001,9.655 6.345,10.999 8,10.999C8.701,10.999 9.347,10.758 9.858,10.355L12.694,13.191C11.452,14.315 9.805,15 8,15C4.137,15 1,11.863 1,8C1,4.137 4.137,1 8,1ZM9,1.071C12.391,1.557 15,4.476 15,8C15,9.55 14.495,10.983 13.641,12.144L10.733,9.236C10.904,8.859 10.999,8.441 10.999,8C10.999,6.695 10.165,5.584 9,5.172L9,1.071ZM10,2.342C12.329,3.166 14,5.389 14,8C14,8.904 13.8,9.761 13.441,10.53C13.441,10.53 11.881,8.97 11.881,8.97C11.958,8.659 11.999,8.334 11.999,8C11.999,6.521 11.195,5.228 10,4.536L10,2.342Z" fill-rule="evenodd"/></svg>',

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

				// Appearance (advanced)
				{
					key: "fontSize",
					group: "appearance",
					advanced: true,
					sortPrio: 1,
					name: "Schriftgröße",
					description: "Schriftgröße der Beschriftungen relativ zur normalen Schriftgröße der Seite",
					type: "number",
					min: 0.1,
					max: 10,
					step: 0.05,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("options", "fontSize"),
					setter: Dashboard.defaultPropertySetter("options", "fontSize")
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

				// Data
				{
					key: "values",
					group: "data",
					sortPrio: 0,
					name: "Werte",
					description: "Werte, die im Kreisdiagramm dargestellt werden",
					type: "array",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "values"),
					setter: Dashboard.defaultPropertySetter("options", "values"),
					itemSummary: (o, services) => {
						let buildText = source =>
							(o.label !== undefined ? o.label :
								source !== undefined ? source : "") +
							" → " + GraphicTools.describeColor(o.color, "f", services.isDark);

						if (o.label === undefined && o.sourceId !== undefined && services.sourceDescriptionProvider) {
							return new Promise(resolve =>
								services.sourceDescriptionProvider(o.sourceId)
									.then(desc => resolve(buildText(desc))));
						}
						return buildText(o.sourceId);
					},
					itemTooltip: (o, services) => "ID: " + o.sourceId
				},
			];
		}
		if (key === "values") {
			return [
				// Appearance
				{
					key: "color",
					group: "appearance",
					sortPrio: 0,
					name: "Farbe",
					description: "Farbe des Werts",
					type: "color",
					required: true,
					defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("color"),
					setter: Dashboard.defaultPropertySetter("color")
				},

				// Appearance (advanced)
				{
					key: "initialHidden",
					group: "appearance",
					advanced: true,
					sortPrio: 0,
					name: "Sichtbar",
					description: "Zeigt den Wert an, wenn das Diagramm geladen wird (ausgeblendete Werte können vom Benutzer über die Legende eingeblendet werden)",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.negatingPropertyGetter("initialHidden"),
					setter: Dashboard.negatingPropertySetter("initialHidden")
				},

				// Content
				{
					key: "label",
					group: "content",
					sortPrio: 0,
					name: "Beschriftung",
					description: "Beschriftung des Werts in der Legende",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("label"),
					setter: Dashboard.defaultPropertySetter("label")
				},

				// Data
				{
					key: "sourceId",
					group: "data",
					sortPrio: 0,
					autofocus: true,
					name: "",
					description: "Datenquelle",
					type: "source",
					required: true,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("sourceId"),
					setter: Dashboard.defaultPropertySetter("sourceId")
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
	}
};

Dashboard.addPlugin(pieChartDashboardPlugin);
