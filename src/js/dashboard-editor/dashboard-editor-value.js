const itemType = "value";

let valueDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Wertanzeige",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round;stroke-miterlimit:2;"><rect x="0" y="0" width="16" height="16" fill="none"/><rect x="1" y="1" width="14" height="14" fill="#fff" fill-opacity="0.5"/><path d="M5.609,12.056l-1.572,-0l-0.037,-8.056l-1.998,2l0,-2l1.998,-2l1.609,-0l0,10.056Z" fill-rule="nonzero"/><path d="M13.286,10.271l0,1.729l-5.284,0c0.059,-0.674 0.001,-1.259 0.304,-1.867c0.303,-0.608 0.892,-1.406 1.767,-2.394c0.693,-0.788 1.119,-1.321 1.279,-1.598c0.237,-0.406 0.355,-0.813 0.355,-1.223c0,-0.437 -0.098,-0.767 -0.294,-0.991c-0.196,-0.223 -0.453,-0.334 -0.772,-0.334c-0.698,-0 -1.074,0.363 -1.128,1.407l-1.511,0c0.096,-1.021 0.325,-1.804 0.796,-2.282c0.472,-0.479 1.1,-0.718 1.884,-0.718c0.861,-0 1.51,0.28 1.948,0.84c0.437,0.56 0.656,1.202 0.656,1.926c0,0.41 -0.056,0.807 -0.167,1.192c-0.112,0.385 -0.284,0.772 -0.516,1.161c-0.233,0.39 -0.62,0.887 -1.163,1.493c-0.505,0.569 -0.826,0.945 -0.96,1.127c-0.134,0.182 -0.243,0.359 -0.325,0.532l3.131,0Z" fill-rule="nonzero"/><rect x="2.002" y="13" width="12" height="1"/></svg>',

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
				{
					key: "updateIndicator",
					group: "behavior",
					sortPrio: 5,
					name: "Aktualisierungs-Hinweis",
					description: "Blendet einen Hinweis ein, immer wenn ein neuer Wert empfangen wird",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("updateIndicator"),
					setter: Dashboard.defaultPropertySetter("updateIndicator")
				},

				// Data
				{
					key: "values",
					group: "data",
					sortPrio: 0,
					name: "Werte",
					description: "Datenwerte, die im Objekt dargestellt werden, und ihre Darstellungsoptionen",
					type: "array",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("values"),
					setter: Dashboard.defaultPropertySetter("values"),
					itemSummary: (o, services) => {
						let buildText = source =>
							(source !== undefined ? source : "") +
							(o.unit !== undefined ? " [" + o.unit + "]" : "") +
							(o.color !== undefined ? ", " + GraphicTools.describeColor(o.color, "f", services.isDark) : "");

						if (o.sourceId !== undefined && services.sourceDescriptionProvider) {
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
					name: "Schriftfarbe",
					description: "Schriftfarbe des Werts",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("color"),
					setter: Dashboard.defaultPropertySetter("color")
				},
				{
					key: "fontSize",
					group: "appearance",
					sortPrio: 1,
					name: "Schriftgröße",
					description: "Schriftgröße des Werts relativ zur normalen Schriftgröße der Seite",
					type: "number",
					min: 0.1,
					max: 20,
					step: 0.05,
					defaultValue: 2,
					getter: Dashboard.defaultPropertyGetter("fontSize"),
					setter: Dashboard.defaultPropertySetter("fontSize")
				},

				// Appearance (advanced)
				{
					key: "negativeColor",
					group: "appearance",
					advanced: true,
					sortPrio: 0,
					name: "Negativ-Farbe",
					description: "Schriftfarbe des Werts für negative Werte",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("negativeColor"),
					setter: Dashboard.defaultPropertySetter("negativeColor")
				},

				// Content
				{
					key: "unit",
					group: "content",
					sortPrio: 0,
					name: "Einheit",
					description: "Einheit des dargestellten Werts",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("unit"),
					setter: Dashboard.defaultPropertySetter("unit")
				},
				{
					key: "factor",
					group: "content",
					sortPrio: 1,
					name: "Faktor",
					description: "Faktor, mit dem der Wert multipliziert wird (nur für nummerische Werte)",
					type: "number",
					factor: 10,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("factor"),
					setter: Dashboard.defaultPropertySetter("factor")
				},
				{
					key: "decimals",
					group: "content",
					sortPrio: 2,
					name: "Dezimalstellen",
					description: "Dargestellte Dezimalstellen nummerischer Werte (negative Werte für optionale Darstellung)",
					type: "number",
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("decimals"),
					setter: Dashboard.defaultPropertySetter("decimals")
				},
				{
					key: "description",
					group: "content",
					sortPrio: 5,
					name: "Beschreibung",
					description: "Beschreibung über oder unter dem Wert (kann Formatierungs-Markup enthalten)",
					type: "formatted-string",
					getter: Dashboard.defaultPropertyGetter("description"),
					setter: Dashboard.defaultPropertySetter("description")
				},
				{
					key: "descriptionPosition",
					group: "content",
					sortPrio: 6,
					name: "Position",
					description: "Stellt die Beschreibung des Werts über oder unter dem Wert dar",
					type: "enum",
					options: [
						{
							value: "before",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M7.288,6.42L7.288,5L4.593,5L2.419,7.177L2.419,11.598L4.019,9.996L4.042,15L6.676,15L6.675,15.011L13,15.011L13,11.626L11.56,11.626C11.897,11.229 12.146,10.89 12.311,10.614C12.544,10.224 12.714,9.835 12.826,9.45C12.942,9.051 13,8.64 13,8.216C13,7.404 12.753,6.685 12.262,6.057C11.731,5.377 10.959,5 9.914,5C8.985,5 8.251,5.306 7.693,5.873C7.54,6.028 7.405,6.211 7.288,6.42ZM7.288,9.403L7.288,11.755C7.582,11.261 8.042,10.652 8.675,9.937C8.853,9.735 9.007,9.557 9.137,9.403L7.288,9.403ZM15,5L15,0L1,0L1,5L15,5Z" fill="#fff" fill-opacity="0.5"/><path d="M12,12.626L12,14.011L7.767,14.011C7.814,13.471 7.768,13.002 8.011,12.515C8.253,12.028 8.725,11.389 9.426,10.597C9.981,9.966 10.322,9.54 10.45,9.317C10.64,8.992 10.735,8.666 10.735,8.338C10.735,7.987 10.656,7.723 10.499,7.544C10.343,7.365 10.136,7.276 9.881,7.276C9.322,7.276 9.021,7.567 8.977,8.403L7.767,8.403C7.844,7.586 8.027,6.958 8.405,6.575C8.783,6.192 9.286,6 9.914,6C10.604,6 11.124,6.224 11.474,6.673C11.825,7.122 12,7.636 12,8.216C12,8.544 11.955,8.863 11.866,9.171C11.776,9.479 11.639,9.789 11.452,10.101C11.266,10.413 10.956,10.812 10.521,11.297C10.116,11.753 9.86,12.054 9.752,12.2C9.644,12.345 9.558,12.488 9.492,12.626L12,12.626ZM6.288,14L5.038,14L5.008,7.591L3.419,9.182L3.419,7.591L5.008,6L6.288,6L6.288,14ZM14,1L2,1L2,4L14,4L14,1Z"/></svg>',
							description: "Vor dem Wert"
						},
						{
							value: "after",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M7.288,2.42L7.288,1L4.593,1L2.419,3.177L2.419,7.598L4.019,5.996L4.042,11L1,11L1,16L15,16L15,11L13,11L13,7.626L11.56,7.626C11.897,7.229 12.146,6.89 12.311,6.614C12.544,6.224 12.714,5.835 12.826,5.45C12.942,5.051 13,4.64 13,4.216C13,3.404 12.753,2.685 12.262,2.057C11.731,1.377 10.959,1 9.914,1C8.985,1 8.251,1.306 7.693,1.873C7.54,2.028 7.405,2.211 7.288,2.42ZM7.288,5.403L7.288,7.755C7.582,7.261 8.042,6.652 8.675,5.937C8.853,5.735 9.007,5.557 9.137,5.403L7.288,5.403Z" fill="#fff" fill-opacity="0.5"/><path d="M14,12L2,12L2,15L14,15L14,12ZM12,8.626L12,10.011L7.767,10.011C7.814,9.471 7.768,9.002 8.011,8.515C8.253,8.028 8.725,7.389 9.426,6.597C9.981,5.966 10.322,5.54 10.45,5.317C10.64,4.992 10.735,4.666 10.735,4.338C10.735,3.987 10.656,3.723 10.499,3.544C10.343,3.365 10.136,3.276 9.881,3.276C9.322,3.276 9.021,3.567 8.977,4.403L7.767,4.403C7.844,3.586 8.027,2.958 8.405,2.575C8.783,2.192 9.286,2 9.914,2C10.604,2 11.124,2.224 11.474,2.673C11.825,3.122 12,3.636 12,4.216C12,4.544 11.955,4.863 11.866,5.171C11.776,5.479 11.639,5.789 11.452,6.101C11.266,6.413 10.956,6.812 10.521,7.297C10.116,7.753 9.86,8.054 9.752,8.2C9.644,8.345 9.558,8.488 9.492,8.626L12,8.626ZM6.288,10L5.038,10L5.008,3.591L3.419,5.182L3.419,3.591L5.008,2L6.288,2L6.288,10Z"/></svg>',
							description: "Nach dem Wert"
						}
					],
					defaultValue: "after",
					getter: Dashboard.defaultPropertyGetter("descriptionPosition"),
					setter: Dashboard.defaultPropertySetter("descriptionPosition")
				},

				// Content (advanced)
				{
					key: "timeFormat",
					group: "content",
					advanced: true,
					sortPrio: 0,
					name: "Zeitformat",
					description: "Format für Zeitangaben (kompatibel mit .NET)",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("timeFormat"),
					setter: Dashboard.defaultPropertySetter("timeFormat")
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
				{
					key: "map",
					group: "data",
					sortPrio: 1,
					name: "Wertebereiche",
					description: "Wertebereiche der Datenquelle, für die andere Texte angezeigt werden (spätere Bereiche überschreiben vorherige Einträge)",
					type: "array",
					getter: Dashboard.defaultPropertyGetter("map"),
					setter: Dashboard.defaultPropertySetter("map"),
					itemSummary: o =>
						(o.min !== undefined ? o.min : "") +
						(o.max !== o.min ? "…" + (o.max !== undefined ? o.max : "") : "") +
						" → " + (o.text ?? "")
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
		if (key === "values.map") {
			return [
				// Content
				{
					key: "min",
					group: "content",
					sortPrio: 0,
					name: "Anfangswert",
					description: "Kleinster Wert, für den dieser Text angezeigt wird",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("min"),
					setter: Dashboard.defaultPropertySetter("min")
				},
				{
					key: "max",
					group: "content",
					sortPrio: 1,
					name: "Endwert",
					description: "Größter Wert, für den dieser Text angezeigt wird",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("max"),
					setter: Dashboard.defaultPropertySetter("max")
				},
				{
					key: "text",
					group: "content",
					sortPrio: 2,
					name: "Text",
					description: "Text, das für diesen Wertebereich angezeigt wird",
					type: "string",
					required: true,
					getter: Dashboard.defaultPropertyGetter("text"),
					setter: Dashboard.defaultPropertySetter("text")
				},
			];
		}
	}
};

Dashboard.addPlugin(valueDashboardPlugin);
