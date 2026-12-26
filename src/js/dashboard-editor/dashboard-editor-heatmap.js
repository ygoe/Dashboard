const itemType = "heatmap";

let heatMapDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Heatmap/Tabelle",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><rect x="0" y="0" width="16" height="16" fill="#fff" fill-opacity="0.5"/><path d="M1,1L1,15L15,15L15,1L1,1ZM2,14L5.3,14L5.3,10.7L2,10.7L2,14ZM6.3,14L9.7,14L9.7,10.7L6.3,10.7L6.3,14ZM14,10.7L10.7,10.7L10.7,14L14,14L14,10.7ZM10.7,6.3L10.7,9.7L14,9.7L14,6.3L10.7,6.3ZM6.3,6.3L6.3,9.7L9.7,9.7L9.7,6.3L6.3,6.3ZM5.3,9.7L5.3,6.3L2,6.3L2,9.7L5.3,9.7ZM14,2L10.7,2L10.7,5.3L14,5.3L14,2ZM2,2L2,5.3L5.3,5.3L5.3,2L2,2ZM6.3,2L6.3,5.3L9.7,5.3L9.7,2L6.3,2Z" fill-rule="evenodd"/></svg>',

	// Creates a new empty item of this type.
	createItem: () => ({
		type: itemType,
		options: {
			minColor: "#505050",
			maxColor: "#c0c0c0",
			columnInterval: 300,
			rowInterval: 3600,
			rowCount: 4
		}
	}),

	// Gets all editable properties.
	getProperties: key => {
		// Inactive properties dependencies:
		// - showGrid = true if seriesList.length > 1
		// - showValues = true if showGrid = true
		// - showKey = false if showGrid = true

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
					key: "minColor",
					group: "appearance",
					sortPrio: 0,
					name: "Minimum-Farbe",
					description: "Farbe des kleinsten dargestellten Werts",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("options", "minColor"),
					setter: Dashboard.defaultPropertySetter("options", "minColor"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},
				{
					key: "maxColor",
					group: "appearance",
					sortPrio: 1,
					name: "Maximum-Farbe",
					description: "Farbe des größten dargestellten Werts",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("options", "maxColor"),
					setter: Dashboard.defaultPropertySetter("options", "maxColor"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},
				{
					key: "largeColorArc",
					group: "appearance",
					sortPrio: 2,
					name: "Langer Farbverlauf",
					description: "Lässt den Farbverlauf den längeren Weg entlang des Farbrads laufen",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "largeColorArc"),
					setter: Dashboard.defaultPropertySetter("options", "largeColorArc"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},
				{
					key: "gap",
					group: "appearance",
					sortPrio: 5,
					name: "Zellabstand",
					description: "Abstand zwischen den einzelnen Werteblöcken",
					type: "number",
					unit: "px",
					min: 0,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("options", "gap"),
					setter: Dashboard.defaultPropertySetter("options", "gap"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},

				// Appearance (advanced)
				{
					key: "dataBackground",
					group: "appearance",
					advanced: true,
					sortPrio: 0,
					name: "Daten-Hintergrund",
					description: "Hintergrundfarbe des Datenbereichs",
					type: "color",
					defaultValue: "#ffffff",
					getter: Dashboard.defaultPropertyGetter("options", "dataBackground"),
					setter: Dashboard.defaultPropertySetter("options", "dataBackground")
				},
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
				{
					key: "verticalHeaders",
					group: "appearance",
					advanced: true,
					sortPrio: 2,
					name: "Vertikale Überschriften",
					description: "Stellt die Spaltenüberschriften in vertikaler Schrift dar",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "verticalHeaders"),
					setter: Dashboard.defaultPropertySetter("options", "verticalHeaders")
				},
				{
					key: "axisColor",
					group: "appearance",
					advanced: true,
					sortPrio: 5,
					name: "Achsenfarbe",
					description: "Farbe der Beschriftung der Zeit- und Daten-Achsen",
					type: "color",
					defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("options", "axisColor"),
					setter: Dashboard.defaultPropertySetter("options", "axisColor")
				},
				{
					key: "keyColor",
					group: "appearance",
					advanced: true,
					sortPrio: 6,
					name: "Legendenfarbe",
					description: "Farbe der Legendenbeschriftung",
					type: "color",
					defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("options", "keyColor"),
					setter: Dashboard.defaultPropertySetter("options", "keyColor")
				},
				{
					key: "gridColor",
					group: "appearance",
					advanced: true,
					sortPrio: 10,
					name: "Rahmenfarbe",
					description: "Farbe der Linien zwischen den Werten",
					type: "color",
					defaultValue: "#dddddd",
					getter: Dashboard.defaultPropertyGetter("options", "gridColor"),
					setter: Dashboard.defaultPropertySetter("options", "gridColor")
				},
				{
					key: "aggregateGridColor",
					group: "appearance",
					advanced: true,
					sortPrio: 10,
					name: "Zusammenfassungs-Rahmenfarbe",
					description: "Farbe der Linien zwischen den Werten",
					type: "color",
					defaultValue: "#606060",
					getter: Dashboard.defaultPropertyGetter("options", "aggregateGridColor"),
					setter: Dashboard.defaultPropertySetter("options", "aggregateGridColor")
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
					key: "minValue",
					group: "content",
					sortPrio: 5,
					name: "Minimum",
					description: "Kleinster dargestellter Wert der Farbskala",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("options", "minValue"),
					setter: Dashboard.defaultPropertySetter("options", "minValue"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},
				{
					key: "maxValue",
					group: "content",
					sortPrio: 6,
					name: "Maximum",
					description: "Größter dargestellter Wert der Farbskala",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("options", "maxValue"),
					setter: Dashboard.defaultPropertySetter("options", "maxValue"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},
				{
					key: "showGrid",
					group: "content",
					sortPrio: 10,
					name: "Rahmenlinien anzeigen",
					description: "Zeigt Rahmenlinien zwischen den Werten an",
					type: "boolean",
					defaultValue: (item, dashboard) => item.options?.seriesList?.length > 1,
					getter: Dashboard.defaultPropertyGetter("options", "showGrid"),
					setter: Dashboard.defaultPropertySetter("options", "showGrid"),
					isInactive: item => item.options?.seriesList?.length > 1,
					inactiveDescription: "Inaktiv wenn mehrere Datenquellen ausgewählt sind"
				},
				{
					key: "showValues",
					group: "content",
					sortPrio: 11,
					name: "Werte anzeigen",
					description: "Zeigt die Werte in jeder Zelle an",
					type: "boolean",
					defaultValue: (item, dashboard) => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					getter: Dashboard.defaultPropertyGetter("options", "showValues"),
					setter: Dashboard.defaultPropertySetter("options", "showValues"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},
				{
					key: "showKey",
					group: "content",
					sortPrio: 12,
					name: "Legende anzeigen",
					description: "Zeigt eine Farbskala mit Minimum- und Maximum-Wert an",
					type: "boolean",
					defaultValue: (item, dashboard) => !(item.options?.seriesList?.length > 1) && !item.options?.showGrid,
					getter: Dashboard.defaultPropertyGetter("options", "showKey"),
					setter: Dashboard.defaultPropertySetter("options", "showKey"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid,
					inactiveDescription: "Inaktiv wenn Rahmenlinien angezeigt werden"
				},
				{
					key: "unit",
					group: "content",
					sortPrio: 15,
					name: "Einheit",
					description: "Einheit des dargestellten Werts",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("options", "unit"),
					setter: Dashboard.defaultPropertySetter("options", "unit"),
					isInactive: item => item.options?.seriesList?.length > 1 || item.options?.showGrid || item.options?.showKey === false,
					inactiveDescription: "Inaktiv wenn keine Legende angezeigt wird"
				},
				{
					key: "aggregateColumn",
					group: "content",
					sortPrio: 20,
					name: "Zusammenfassungsspalte",
					description: "Zeigt in einer zusätzlichen Spalte eine Zusammenfassung der Werte jeder Zeile an",
					type: "enum",
					options: [
						{
							value: "",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Keine",
							description: "Keine"
						},
						{
							value: "sum",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Summe",
							description: "Summe"
						},
						{
							value: "avg",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Mittel",
							description: "Arithmetischer Mittelwert"
						},
						{
							value: "median",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Median",
							description: "Median"
						},
						{
							value: "min",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Min",
							description: "Minimum"
						},
						{
							value: "max",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Max",
							description: "Maximum"
						}
					],
					defaultValue: "",
					getter: Dashboard.defaultPropertyGetter("options", "aggregateColumn"),
					setter: Dashboard.defaultPropertySetter("options", "aggregateColumn"),
					isInactive: item => !(item.options?.seriesList?.length > 1) && !item.options?.showGrid && !item.options?.showValues,
					inactiveDescription: "Inaktiv wenn keine Werte angezeigt werden"
				},
				{
					key: "aggregateRow",
					group: "content",
					sortPrio: 21,
					name: "Zusammenfassungszeile",
					description: "Zeigt in einer zusätzlichen Zeile eine Zusammenfassung der Werte jeder Spalte an",
					type: "enum",
					options: [
						{
							value: "",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Keine",
							description: "Keine"
						},
						{
							value: "sum",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Summe",
							description: "Summe"
						},
						{
							value: "avg",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Mittel",
							description: "Arithmetischer Mittelwert"
						},
						{
							value: "median",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Median",
							description: "Median"
						},
						{
							value: "min",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Min",
							description: "Minimum"
						},
						{
							value: "max",
							//imageSVG: '<svg viewBox="0 0 16 16"><path d=""/></svg>',
							label: "Max",
							description: "Maximum"
						}
					],
					defaultValue: "",
					getter: Dashboard.defaultPropertyGetter("options", "aggregateRow"),
					setter: Dashboard.defaultPropertySetter("options", "aggregateRow"),
					isInactive: item => !(item.options?.seriesList?.length > 1) && !item.options?.showGrid && !item.options?.showValues,
					inactiveDescription: "Inaktiv wenn keine Werte angezeigt werden"
				},

				// Content (advanced)
				{
					key: "powExp",
					group: "content",
					advanced: true,
					sortPrio: 0,
					name: "Potenz. Skala",
					description: "Exponent der potenzierten Skala",
					type: "number",
					min: 0.1,
					max: 10,
					factor: Math.sqrt(2),
					factorDecimals: 2,
					defaultValue: 1,
					experimental: true,
					getter: Dashboard.defaultPropertyGetter("options", "powExp"),
					setter: Dashboard.defaultPropertySetter("options", "powExp")
				},
				{
					key: "aggregateColumnWeight",
					group: "content",
					advanced: true,
					sortPrio: 10,
					name: "Gewichtung Zsfg.-Spalte",
					description: "Gewichtung der Breite der Zusammenfassungsspalte",
					type: "number",
					integer: true,
					min: 1,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("options", "aggregateColumnWeight"),
					setter: Dashboard.defaultPropertySetter("options", "aggregateColumnWeight")
				},

				// Data
				{
					key: "seriesList",
					group: "data",
					sortPrio: 0,
					name: "Datenreihen",
					description: "Datenreihen, die in der Heatmap dargestellt werden, und ihre Darstellungsoptionen",
					type: "array",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "seriesList"),
					setter: Dashboard.defaultPropertySetter("options", "seriesList"),
					itemSummary: (o, services) => {
						let buildText = source =>
							(o.label !== undefined ? o.label :
								source !== undefined ? source : "");

						if (o.label === undefined && o.sourceId !== undefined && services.sourceDescriptionProvider) {
							return new Promise(resolve =>
								services.sourceDescriptionProvider(o.sourceId)
									.then(desc => resolve(buildText(desc))));
						}
						return buildText(o.sourceId);
					},
					itemTooltip: (o, services) => "ID: " + o.sourceId
				},
				{
					key: "rowInterval",
					group: "data",
					sortPrio: 5,
					name: "Zeilenintervall",
					description: "Zeitversatz zwischen den Zeilen",
					type: "timespan-seconds",
					required: true,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "rowInterval"),
					setter: Dashboard.defaultPropertySetter("options", "rowInterval")
				},
				{
					key: "rowCount",
					group: "data",
					sortPrio: 6,
					name: "Zeilen",
					description: "Anzahl der dargestellten Zeilen",
					type: "number",
					integer: true,
					required: true,
					min: 1,
					defaultValue: 1,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "rowCount"),
					setter: Dashboard.defaultPropertySetter("options", "rowCount")
				},
				{
					key: "alignTimeSpan",
					group: "data",
					sortPrio: 7,
					name: "Zeitraum ausrichten",
					description: "Richtet den gesamten dargestellten Zeitraum an ganzen Tagen, Monaten usw. aus",
					type: "boolean",
					defaultValue: false,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "alignTimeSpan"),
					setter: Dashboard.defaultPropertySetter("options", "alignTimeSpan")
				},
				{
					key: "columnInterval",
					group: "data",
					sortPrio: 8,
					name: "Spaltenintervall",
					description: "Zeitversatz zwischen den Spalten",
					type: "timespan-seconds",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "columnInterval"),
					setter: Dashboard.defaultPropertySetter("options", "columnInterval"),
					isInactive: item => item.options?.seriesList?.length > 1,
					inactiveDescription: "Inaktiv wenn mehrere Datenquellen ausgewählt sind"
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
					getter: Dashboard.defaultPropertyGetter("valueKey"),
					setter: Dashboard.defaultPropertySetter("valueKey")
				},
			];
		}
		if (key === "seriesList") {
			return [
				// Appearance
				{
					key: "color",
					group: "appearance",
					sortPrio: 0,
					name: "Textfarbe",
					description: "Farbe der Werte",
					type: "color",
					defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("color"),
					setter: Dashboard.defaultPropertySetter("color"),
					isInactive: (series, item) => !(item.options?.seriesList?.length > 1) && !item.options?.showValues,
					inactiveDescription: "Inaktiv wenn nur eine Datenquelle ausgewählt ist und Werte nicht angezeigt werden"
				},

				// Content
				{
					key: "label",
					group: "content",
					sortPrio: 0,
					name: "Beschriftung",
					description: "Beschriftung des Werts in der Kopfzeile",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("label"),
					setter: Dashboard.defaultPropertySetter("label"),
					isInactive: (series, item) => !(item.options?.seriesList?.length > 1),
					inactiveDescription: "Inaktiv wenn nur eine Datenquelle ausgewählt ist"
				},
				{
					key: "weight",
					group: "content",
					sortPrio: 5,
					name: "Gewichtung",
					description: "Gewichtung der Breite dieser Spalte",
					type: "number",
					integer: true,
					min: 1,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("weight"),
					setter: Dashboard.defaultPropertySetter("weight")
				},
				{
					key: "valueDecimals",
					group: "content",
					sortPrio: 10,
					name: "Dezimalstellen",
					description: "Dargestellte Dezimalstellen nummerischer Werte (negative Werte für optionale Darstellung)",
					type: "number",
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("valueDecimals"),
					setter: Dashboard.defaultPropertySetter("valueDecimals")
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

Dashboard.addPlugin(heatMapDashboardPlugin);
