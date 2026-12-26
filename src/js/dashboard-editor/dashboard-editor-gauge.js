const itemType = "gauge";

let gaugeDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Zeigerinstrument",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><path d="M2.86,6.26L1.4,4.80C0.70,5.96 0.3,7.32 0.3,8.77C0.3,10.23 0.72,11.66 1.5,12.9L2.04,13.74L4.91,11.92L4.37,11.07C3.93,10.38 3.7,9.58 3.7,8.77C3.7,8.27 3.79,7.79 3.94,7.35L3.93,7.33L5.27,8.67C5.26,8.78 5.25,8.89 5.25,9C5.25,10.52 6.48,11.75 8,11.75C8.11,11.75 8.22,11.74 8.33,11.73L9,12.41L11.41,10L10.73,9.327C10.74,9.22 10.75,9.11 10.75,9C10.75,7.48 9.52,6.25 8,6.25L7.67,6.27L3.5,2.09L1.09,4.5L2.86,6.26ZM3.75,2.35L6.25,4.84C6.78,4.6 7.38,4.47 8,4.47C10.37,4.47 12.3,6.4 12.3,8.77C12.3,9.58 12.07,10.38 11.63,11.07L11.09,11.92L13.96,13.74L14.5,12.9C15.28,11.67 15.7,10.23 15.7,8.77C15.7,4.52 12.25,1.07 8,1.07C6.43,1.07 4.97,1.54 3.75,2.35Z" fill="#fff" fill-opacity="0.5"/><path d="M2.13,5.54C1.6,6.49 1.3,7.6 1.3,8.77C1.3,10.04 1.66,11.29 2.34,12.36L3.53,11.61C2.99,10.76 2.7,9.77 2.7,8.77C2.7,7.99 2.87,7.25 3.17,6.58L2.13,5.54ZM4.48,3.07L5.5,4.1C6.24,3.7 7.1,3.47 8,3.47C10.93,3.47 13.3,5.84 13.3,8.77C13.3,9.77 13.01,10.76 12.47,11.61L13.66,12.36C14.34,11.29 14.7,10.04 14.7,8.77C14.7,5.07 11.7,2.07 8,2.07C6.71,2.07 5.5,2.44 4.48,3.07ZM7.36,7.37C7.56,7.29 7.77,7.25 8,7.25C8.97,7.25 9.75,8.03 9.75,9C9.75,9.23 9.71,9.44 9.63,9.64L10,10L9,11L8.64,10.63C8.44,10.71 8.23,10.75 8,10.75C7.03,10.75 6.25,9.97 6.25,9C6.25,8.77 6.29,8.56 6.37,8.36L2.51,4.5L3.5,3.51L7.36,7.37Z"/></svg>',

	// Creates a new empty item of this type.
	createItem: () => ({
		type: itemType,
		options: {
			minValue: 0,
			maxValue: 100
		}
	}),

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
					key: "arcDegrees",
					group: "appearance",
					sortPrio: 0,
					name: "Winkelgröße",
					description: "Größe des Zeigerbereichs",
					type: "number",
					unit: "°",
					min: 45,
					max: 360,
					step: 5,
					largeStep: 45,
					defaultValue: 225,
					getter: Dashboard.defaultPropertyGetter("options", "arcDegrees"),
					setter: Dashboard.defaultPropertySetter("options", "arcDegrees")
				},
				{
					key: "arcCenter",
					group: "appearance",
					sortPrio: 1,
					name: "Mitte",
					description: "Mitte des Zeigerbereichs",
					type: "number",
					unit: "°",
					min: -180,
					max: 180,
					step: 5,
					largeStep: 45,
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("options", "arcCenter"),
					setter: Dashboard.defaultPropertySetter("options", "arcCenter")
				},
				{
					key: "reverse",
					group: "appearance",
					sortPrio: 2,
					name: "Rückwärts",
					description: "Lässt den Zeiger gegen den Uhrzeigersinn laufen",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "reverse"),
					setter: Dashboard.defaultPropertySetter("options", "reverse")
				},
				{
					key: "pointerColor",
					group: "appearance",
					sortPrio: 5,
					name: "Zeigerfarbe",
					description: "Farbe des Zeigers",
					type: "color",
					defaultValue: "#ff0000",
					getter: Dashboard.defaultPropertyGetter("options", "pointerColor"),
					setter: Dashboard.defaultPropertySetter("options", "pointerColor")
				},
				{
					key: "markers",
					group: "appearance",
					sortPrio: 10,
					name: "Markierungen",
					description: "Hervorgehobene Bereiche entlang der Skala, die auf Grenzwerte oder Zielwerte hinweisen",
					type: "array",
					getter: Dashboard.defaultPropertyGetter("options", "markers"),
					setter: Dashboard.defaultPropertySetter("options", "markers"),
					itemSummary: (o, services) =>
						(o.min !== undefined ? o.min : "") +
						(o.type === "range" ? "…" + (o.max !== undefined ? o.max : "") : "") +
						" → " + GraphicTools.describeColor(o.color, "f", services.isDark)
				},

				// Appearance (advanced)
				{
					key: "scale_background",
					group: "appearance",
					advanced: true,
					sortPrio: 0,
					name: "Skala-Hintergrund",
					description: "Hintergrundfarbe der Skala",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("options", "background"),
					setter: Dashboard.defaultPropertySetter("options", "background")
				},
				{
					key: "fontSize",
					group: "appearance",
					advanced: true,
					sortPrio: 1,
					name: "Schriftgröße",
					description: "Schriftgröße des Skalenbeschriftung relativ zur normalen Schriftgröße der Seite",
					type: "number",
					min: 0.1,
					max: 10,
					step: 0.05,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("options", "fontSize"),
					setter: Dashboard.defaultPropertySetter("options", "fontSize")
				},
				{
					key: "hideLabels",
					group: "appearance",
					advanced: true,
					sortPrio: 2,
					name: "Beschriftungen",
					description: "Zeigt die Skalenbeschriftungen an",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.negatingPropertyGetter("options", "hideLabels"),
					setter: Dashboard.negatingPropertySetter("options", "hideLabels")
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
					description: "Wert des unteren Endes der Skala",
					type: "number",
					required: true,
					getter: Dashboard.defaultPropertyGetter("options", "minValue"),
					setter: Dashboard.defaultPropertySetter("options", "minValue")
				},
				{
					key: "maxValue",
					group: "content",
					sortPrio: 6,
					name: "Maximum",
					description: "Wert des oberen Endes der Skala",
					type: "number",
					required: true,
					getter: Dashboard.defaultPropertyGetter("options", "maxValue"),
					setter: Dashboard.defaultPropertySetter("options", "maxValue")
				},
				{
					key: "unit",
					group: "content",
					sortPrio: 10,
					name: "Einheit",
					description: "Einheit des dargestellten Werts",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("options", "unit"),
					setter: Dashboard.defaultPropertySetter("options", "unit")
				},

				// Content (advanced)
				{
					key: "fixUnit",
					group: "content",
					advanced: true,
					sortPrio: 0,
					name: "Einheit fixieren",
					description: "Verhindert automatische Anpassungen der Größenordnung (Kilo-, Mega-Präfix usw.)",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "fixUnit"),
					setter: Dashboard.defaultPropertySetter("options", "fixUnit")
				},
				{
					key: "logBase",
					group: "content",
					advanced: true,
					sortPrio: 1,
					name: "Log. Skala",
					description: "Basis der logarithmischen Skala",
					type: "number",
					min: 0,
					experimental: true,
					getter: Dashboard.defaultPropertyGetter("options", "logBase"),
					setter: Dashboard.defaultPropertySetter("options", "logBase")
				},
				{
					key: "powExp",
					group: "content",
					advanced: true,
					sortPrio: 2,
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

				// Data
				{
					key: "sourceId",
					group: "data",
					sortPrio: 0,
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
		if (key === "markers") {
			return [
				// Appearance
				{
					key: "type",
					group: "appearance",
					sortPrio: 0,
					name: "Typ",
					description: "Art der Markierung (Punkt oder Bereich auf der Skala)",
					type: "enum",
					options: [
						{
							value: "point",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M10,14L10,1L6,1L6,14L10,14Z" fill="#fff" fill-opacity="0.5"/><rect x="7" y="2" width="2" height="11"/></svg>',
							description: "Punkt"
						},
						{
							value: "range",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M11.339,10.84L16.173,6.49L15.347,5.746C13.398,3.992 10.757,3 8,3C5.243,3 2.602,3.992 0.653,5.746L-0.173,6.49L4.661,10.84L5.33,10.238C6.037,9.601 6.999,9.25 8,9.25C9.001,9.25 9.963,9.601 10.67,10.238L11.339,10.84Z" fill="#fff" fill-opacity="0.5"/><path d="M14.678,6.49C12.907,4.896 10.505,4 8,4C5.495,4 3.093,4.896 1.322,6.49L4.661,9.495C5.546,8.698 6.748,8.25 8,8.25C9.252,8.25 10.454,8.698 11.339,9.495L14.678,6.49Z"/></svg>',
							description: "Bereich"
						},
						{
							value: "triangle",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M2.277,3L8,13.016L13.723,3L2.277,3Z" fill="#fff" fill-opacity="0.5"/><path d="M8,11L12,4L4,4L8,11Z"/></svg>',
							description: "Dreieck"
						}
					],
					required: true,
					getter: Dashboard.defaultPropertyGetter("type"),
					setter: Dashboard.defaultPropertySetter("type")
				},
				{
					key: "min",
					group: "appearance",
					sortPrio: 1,
					name: "Anfangswert",
					description: "Anfangswert der Markierung (wenn nicht gesetzt, gehen Bereichs-Markierungen bis zum Anfang der Skala)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("min"),
					setter: Dashboard.defaultPropertySetter("min")
				},
				{
					key: "max",
					group: "appearance",
					sortPrio: 2,
					name: "Endwert",
					description: "Endwert der Markierung (wenn nicht gesetzt, gehen Bereichs-Markierungen bis zum Ende der Skala)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("max"),
					setter: Dashboard.defaultPropertySetter("max"),
					isInactive: (marker, item) => marker.type && marker.type !== "point" && marker.type !== "range",
					inactiveDescription: "Inaktiv für andere Markierungstypen als Punkt oder Bereich"
				},
				{
					key: "color",
					group: "appearance",
					sortPrio: 3,
					name: "Farbe",
					description: "Farbe der Markierung (Linie bzw. Füllung)",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("color"),
					setter: Dashboard.defaultPropertySetter("color")
				},
				{
					key: "opacity",
					group: "appearance",
					sortPrio: 6,
					name: "Deckkraft",
					description: "Deckkraft der Farbe der Markierung",
					type: "number",
					min: 0.05,
					max: 1,
					step: 0.05,
					defaultValue: (item, dashboard) => item.type === "range" ? 0.4 : 1,
					getter: Dashboard.defaultPropertyGetter("opacity"),
					setter: Dashboard.defaultPropertySetter("opacity")
				},
			];
		}
	}
};

Dashboard.addPlugin(gaugeDashboardPlugin);
