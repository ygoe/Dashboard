const itemType = "plot";

let plotDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Diagramm",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><rect x="0" y="0" width="16" height="16" fill="#fff" fill-opacity="0.5"/><path d="M1.5,1l0,13.5l13.5,0" style="fill:none;stroke:#000;stroke-width:1px;"/><path d="M3,7l3,-3l3,3l5,-5" style="fill:none;stroke:#000;stroke-width:1.2px;"/><rect x="3" y="10" width="2" height="3"/><rect x="6" y="9" width="2" height="4"/><rect x="9" y="11" width="2" height="2"/><rect x="12" y="8" width="2" height="5"/></svg>',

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
					key: "hideLabels",
					group: "appearance",
					sortPrio: 0,
					name: "Legende",
					description: "Zeigt die Legende an",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.negatingPropertyGetter("options", "hideLabels"),
					setter: Dashboard.negatingPropertySetter("options", "hideLabels")
				},
				{
					key: "hideAxes",
					group: "appearance",
					sortPrio: 1,
					name: "Achsen",
					description: "Zeigt die Achsen und Gitternetzlinien an",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.negatingPropertyGetter("options", "hideAxes"),
					setter: Dashboard.negatingPropertySetter("options", "hideAxes")
				},
				{
					key: "markers",
					group: "appearance",
					sortPrio: 2,
					name: "Markierungen",
					description: "Hervorgehobene Bereiche entlang einer Achse, die auf Grenzwerte oder Zielwerte hinweisen",
					type: "array",
					getter: Dashboard.defaultPropertyGetter("options", "markers"),
					setter: Dashboard.defaultPropertySetter("options", "markers"),
					itemSummary: (o, services) =>
						(o.minTime !== undefined || o.maxTime !== undefined ?
							((o.minTime !== undefined ? DashboardEditor.formatTimeSpan(o.minTime) : "") +
							(o.type === "rect" ? "…" + (o.maxTime !== undefined ? DashboardEditor.formatTimeSpan(o.maxTime) : "") : "")) :
							((o.minValue !== undefined ? o.minValue : "") +
							(o.type === "rect" ? "…" + (o.maxValue !== undefined ? o.maxValue : "") : ""))) +
						" → " + GraphicTools.describeColor(o.color, "f", services.isDark)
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
					key: "axisLine",
					group: "appearance",
					advanced: true,
					sortPrio: 5,
					name: "Achsenlinie",
					description: "Zeigt eine Linie entlang der Achsen an",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "axisLine"),
					setter: Dashboard.defaultPropertySetter("options", "axisLine")
				},
				{
					key: "axisTickLength",
					group: "appearance",
					advanced: true,
					sortPrio: 6,
					name: "Ticklänge",
					description: "Länge der Linien bei Achsen-Beschriftungen",
					type: "number",
					unit: "px",
					min: 0,
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("options", "axisTickLength"),
					setter: Dashboard.defaultPropertySetter("options", "axisTickLength")
				},
				{
					key: "axisTickSpacing",
					group: "appearance",
					advanced: true,
					sortPrio: 7,
					name: "Tick-Abstand",
					description: "Abstand zwischen der Achse und deren Beschriftungen",
					type: "number",
					unit: "px",
					min: 0,
					defaultValue: 6,
					getter: Dashboard.defaultPropertyGetter("options", "axisTickSpacing"),
					setter: Dashboard.defaultPropertySetter("options", "axisTickSpacing")
				},
				{
					key: "grid0Intensity",
					group: "appearance",
					advanced: true,
					sortPrio: 10,
					name: "Hauptgitternetz",
					description: "Intensität der Linien des Hauptgitternetzes (Stunden-, Tageswechsel usw.)",
					type: "number",
					min: 0,
					max: 1,
					step: 0.01,
					defaultValue: 0.28,
					getter: Dashboard.defaultPropertyGetter("options", "grid0Intensity"),
					setter: Dashboard.defaultPropertySetter("options", "grid0Intensity")
				},
				{
					key: "grid1Intensity",
					group: "appearance",
					advanced: true,
					sortPrio: 11,
					name: "Gitternetz",
					description: "Intensität der Linien des normalen Gitternetzes",
					type: "number",
					min: 0,
					max: 1,
					step: 0.01,
					defaultValue: 0.12,
					getter: Dashboard.defaultPropertyGetter("options", "grid1Intensity"),
					setter: Dashboard.defaultPropertySetter("options", "grid1Intensity")
				},
				{
					key: "grid2Intensity",
					group: "appearance",
					advanced: true,
					sortPrio: 12,
					name: "Untergitternetz",
					description: "Intensität der Linien des Gitternetzes ohne Beschriftungen",
					type: "number",
					min: 0,
					max: 1,
					step: 0.01,
					defaultValue: 0.04,
					getter: Dashboard.defaultPropertyGetter("options", "grid2Intensity"),
					setter: Dashboard.defaultPropertySetter("options", "grid2Intensity")
				},
				{
					key: "axisColor",
					group: "appearance",
					advanced: true,
					sortPrio: 13,
					name: "Achsenfarbe",
					description: "Farbe der Zeit- und Wert-Achsen und Beschriftungen",
					type: "color",
					//defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("options", "axisColor"),
					setter: Dashboard.defaultPropertySetter("options", "axisColor")
				},
				{
					key: "axisColor2",
					group: "appearance",
					advanced: true,
					sortPrio: 14,
					name: "Sek. Achsenfarbe",
					description: "Farbe der sekundären Wert-Achse und Beschriftungen",
					type: "color",
					//defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("options", "axisColor2"),
					setter: Dashboard.defaultPropertySetter("options", "axisColor2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "labelColor",
					group: "appearance",
					advanced: true,
					sortPrio: 15,
					name: "Legendenfarbe",
					description: "Farbe der Legendenbeschriftungen",
					type: "color",
					//defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("options", "labelColor"),
					setter: Dashboard.defaultPropertySetter("options", "labelColor")
				},

				// Behavior
				{
					key: "hideCursor",
					group: "behavior",
					sortPrio: 0,
					name: "Cursor",
					description: "Zeigt den Wert und die Zeit unter dem Mauszeiger an",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.negatingPropertyGetter("options", "hideCursor"),
					setter: Dashboard.negatingPropertySetter("options", "hideCursor")
				},

				// Behavior (advanced)
				{
					key: "updateTimeAnimation",
					group: "behavior",
					advanced: true,
					sortPrio: 0,
					name: "Zeit-Animation",
					description: "Aktiviert einen weichen Übergang der Zeitdarstellung",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.defaultPropertyGetter("options", "updateTimeAnimation"),
					setter: Dashboard.defaultPropertySetter("options", "updateTimeAnimation")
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
					description: "Kleinster Wert der primären Y-Achse (wird ggf. auf darunterliegende Werte angepasst)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("options", "minValue"),
					setter: Dashboard.defaultPropertySetter("options", "minValue")
				},
				{
					key: "maxValue",
					group: "content",
					sortPrio: 6,
					name: "Maximum",
					description: "Größter Wert der primären Y-Achse (wird ggf. auf darüberliegende Werte angepasst)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("options", "maxValue"),
					setter: Dashboard.defaultPropertySetter("options", "maxValue")
				},
				{
					key: "unit",
					group: "content",
					sortPrio: 7,
					name: "Einheit",
					description: "Einheit des dargestellten Werts auf der primären Y-Achse",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("options", "unit"),
					setter: Dashboard.defaultPropertySetter("options", "unit")
				},
				{
					key: "valueDecimals",
					group: "content",
					sortPrio: 8,
					name: "Dezimalstellen",
					description: "Minimum dargestellter Dezimalstellen nummerischer Werte der primären Y-Achse (negative Werte für optionale Darstellung)",
					type: "number",
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("options", "valueDecimals"),
					setter: Dashboard.defaultPropertySetter("options", "valueDecimals")
				},
				{
					key: "minValue2",
					group: "content",
					sortPrio: 10,
					name: "Sek. Minimum",
					description: "Kleinster Wert der sekundären Y-Achse (wird ggf. auf darunterliegende Werte angepasst)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("options", "minValue2"),
					setter: Dashboard.defaultPropertySetter("options", "minValue2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "maxValue2",
					group: "content",
					sortPrio: 11,
					name: "Sek. Maximum",
					description: "Größter Wert der sekundären Y-Achse (wird ggf. auf darüberliegende Werte angepasst)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("options", "maxValue2"),
					setter: Dashboard.defaultPropertySetter("options", "maxValue2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "unit2",
					group: "content",
					sortPrio: 12,
					name: "Sek. Einheit",
					description: "Einheit des dargestellten Werts auf der sekundären Y-Achse",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("options", "unit2"),
					setter: Dashboard.defaultPropertySetter("options", "unit2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "valueDecimals2",
					group: "content",
					sortPrio: 13,
					name: "Sek. Dezimalstellen",
					description: "Minimum dargestellter Dezimalstellen nummerischer Werte der sekundären Y-Achse",
					type: "number",
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("options", "valueDecimals2"),
					setter: Dashboard.defaultPropertySetter("options", "valueDecimals2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "copyAxis",
					group: "content",
					sortPrio: 15,
					name: "Achse duplizieren",
					description: "Zeigt die linke Y-Achse auch auf der rechten Zeite an, wenn keine sekundäre Y-Achse verwendet wird",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "copyAxis"),
					setter: Dashboard.defaultPropertySetter("options", "copyAxis"),
					isInactive: item => item.options?.seriesList?.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "stackSeries",
					group: "content",
					sortPrio: 16,
					name: "Reihen stapeln",
					description: "Stellt alle Linienflächen oder Balken übereinander gestapelt dar",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "stackSeries"),
					setter: Dashboard.defaultPropertySetter("options", "stackSeries"),
					experimental: true
				},
				{
					key: "overlapBars",
					group: "content",
					sortPrio: 17,
					name: "Balken aufeinander",
					description: "Stellt alle Balken aufeinander statt nebeneinander dar (nicht gestapelt)",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "overlapBars"),
					setter: Dashboard.defaultPropertySetter("options", "overlapBars")
				},

				// Content (advanced)
				{
					key: "baseValue",
					group: "content",
					advanced: true,
					sortPrio: 0,
					name: "Basiswert",
					description: "Grundlinie für Balkendarstellung und ausgefüllte Flächen unter Linien auf der primären Y-Achse",
					type: "number",
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("options", "baseValue"),
					setter: Dashboard.defaultPropertySetter("options", "baseValue")
				},
				{
					key: "autoScaleToBaseValue",
					group: "content",
					advanced: true,
					sortPrio: 1,
					name: "Basis skalieren",
					description: "Hält den Basiswert in der primären Y-Achse sichtbar",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "autoScaleToBaseValue"),
					setter: Dashboard.defaultPropertySetter("options", "autoScaleToBaseValue")
				},
				{
					key: "minValueRange",
					group: "content",
					advanced: true,
					sortPrio: 2,
					name: "Mindestbereich",
					description: "Mindestweite des dargestellten Bereichs der primären Y-Achse (kleinere Schwankungen der Daten werden nicht weiter vergrößert)",
					type: "number",
					min: 0,
					getter: Dashboard.defaultPropertyGetter("options", "minValueRange"),
					setter: Dashboard.defaultPropertySetter("options", "minValueRange")
				},
				{
					key: "minValueRangePercent",
					group: "content",
					advanced: true,
					sortPrio: 3,
					name: "Mindestbereich %",
					description: "Mindestweite in Prozent des dargestellten Bereichs der primären Y-Achse (kleinere Schwankungen der Daten werden nicht weiter vergrößert)",
					type: "number",
					min: 0,
					getter: Dashboard.defaultPropertyGetter("options", "minValueRangePercent"),
					setter: Dashboard.defaultPropertySetter("options", "minValueRangePercent")
				},
				{
					key: "baseValue2",
					group: "content",
					advanced: true,
					sortPrio: 10,
					name: "Sek. Basiswert",
					description: "Grundlinie für Balkendarstellung und ausgefüllte Flächen unter Linien auf der sekundären Y-Achse",
					type: "number",
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("options", "baseValue2"),
					setter: Dashboard.defaultPropertySetter("options", "baseValue2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "autoScaleToBaseValue2",
					group: "content",
					advanced: true,
					sortPrio: 11,
					name: "Sek. Basis skalieren",
					description: "Hält den Basiswert in der sekundären Y-Achse sichtbar",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "autoScaleToBaseValue2"),
					setter: Dashboard.defaultPropertySetter("options", "autoScaleToBaseValue2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "minValueRange2",
					group: "content",
					advanced: true,
					sortPrio: 12,
					name: "Sek. Mindestbereich",
					description: "Mindestweite des dargestellten Bereichs der sekundären Y-Achse (kleinere Schwankungen der Daten werden nicht weiter vergrößert)",
					type: "number",
					min: 0,
					getter: Dashboard.defaultPropertyGetter("options", "minValueRange2"),
					setter: Dashboard.defaultPropertySetter("options", "minValueRange2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "minValueRangePercent2",
					group: "content",
					advanced: true,
					sortPrio: 13,
					name: "Sek. Mindestbereich %",
					description: "Mindestweite in Prozent des dargestellten Bereichs der sekundären Y-Achse (kleinere Schwankungen der Daten werden nicht weiter vergrößert)",
					type: "number",
					min: 0,
					getter: Dashboard.defaultPropertyGetter("options", "minValueRangePercent2"),
					setter: Dashboard.defaultPropertySetter("options", "minValueRangePercent2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "syncBase",
					group: "content",
					advanced: true,
					sortPrio: 20,
					name: "Basis ausrichten",
					description: "Richtet die Grundlinie der primären und sekundären Y-Achse aneinander aus",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "syncBase"),
					setter: Dashboard.defaultPropertySetter("options", "syncBase")
				},
				{
					key: "fixUnit",
					group: "content",
					advanced: true,
					sortPrio: 30,
					name: "Einheit fixieren",
					description: "Deaktiviert automatische Skalierung der Einheit der primären Y-Achse mit Präfixen wie k oder M",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "fixUnit"),
					setter: Dashboard.defaultPropertySetter("options", "fixUnit")
				},
				{
					key: "fixUnit2",
					group: "content",
					advanced: true,
					sortPrio: 31,
					name: "Sek. Einheit fixieren",
					description: "Deaktiviert automatische Skalierung der Einheit der sekundären Y-Achse mit Präfixen wie k oder M",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("options", "fixUnit2"),
					setter: Dashboard.defaultPropertySetter("options", "fixUnit2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "copyAxisMinWidth",
					group: "content",
					advanced: true,
					sortPrio: 40,
					name: "Min. Breite für dup. Achse",
					description: "Minimale Breite des Elements, ab der die Y-Achse dupliziert wird",
					type: "number",
					min: 0,
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("options", "copyAxisMinWidth"),
					setter: Dashboard.defaultPropertySetter("options", "copyAxisMinWidth")
				},
				{
					key: "logBase",
					group: "content",
					advanced: true,
					sortPrio: 50,
					name: "Log. Skala",
					description: "Logarithmus-Basis der der primären Y-Achse",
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
					sortPrio: 51,
					name: "Potenz. Skala",
					description: "Exponent der potenzierten Skala der primären Y-Achse",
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
					key: "logBase2",
					group: "content",
					advanced: true,
					sortPrio: 55,
					name: "Sek. Log. Skala",
					description: "Logarithmus-Basis der sekundären Y-Achse",
					type: "number",
					min: 0,
					experimental: true,
					getter: Dashboard.defaultPropertyGetter("options", "logBase2"),
					setter: Dashboard.defaultPropertySetter("options", "logBase2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "powExp2",
					group: "content",
					advanced: true,
					sortPrio: 56,
					name: "Sek. Potenz. Skala",
					description: "Exponent der potenzierten Skala der sekundären Y-Achse",
					type: "number",
					min: 0.1,
					max: 10,
					factor: Math.sqrt(2),
					factorDecimals: 2,
					defaultValue: 1,
					experimental: true,
					getter: Dashboard.defaultPropertyGetter("options", "powExp2"),
					setter: Dashboard.defaultPropertySetter("options", "powExp2"),
					isInactive: item => item.options?.seriesList?.length > 0 && !item.options.seriesList.some(s => s.secondary),
					inactiveDescription: "Inaktiv wenn keine Daten auf der sekundären Y-Achse dargestellt werden"
				},
				{
					key: "timeStopsFactor",
					group: "content",
					advanced: true,
					sortPrio: 60,
					name: "Zeitdichte",
					description: "Zeigt mehr oder weniger Beschriftungen der X-Achse an",
					type: "number",
					min: 0.25,
					max: 3,
					step: 0.25,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("options", "timeStopsFactor"),
					setter: Dashboard.defaultPropertySetter("options", "timeStopsFactor")
				},

				// Data
				{
					key: "seriesList",
					group: "data",
					sortPrio: 0,
					name: "Datenreihen",
					description: "Datenreihen, die im Diagramm dargestellt werden, und ihre Darstellungsoptionen",
					type: "array",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "seriesList"),
					setter: Dashboard.defaultPropertySetter("options", "seriesList"),
					itemSummary: (o, services) => {
						let buildText = source =>
							(o.label !== undefined ? o.label :
								source !== undefined ? source : "") +
							" → " + GraphicTools.describeColor(o.color, "f", services.isDark) +
							(o.secondary ? " (sek.)" : "");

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
					key: "timeSpanSeconds",
					group: "data",
					sortPrio: 1,
					name: "Zeitraum",
					description: "Länge des Zeitraums, der im Diagramm dargestellt wird",
					type: "timespan-seconds",
					required: true,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "timeSpanSeconds"),
					setter: Dashboard.defaultPropertySetter("options", "timeSpanSeconds")
				},
				{
					key: "alignTimeSpan",
					group: "data",
					sortPrio: 2,
					name: "Zeitraum ausrichten",
					description: "Richtet den dargestellten Zeitraum an ganzen Tagen, Monaten usw. aus",
					type: "boolean",
					defaultValue: false,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("options", "alignTimeSpan"),
					setter: Dashboard.defaultPropertySetter("options", "alignTimeSpan")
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
					description: "Art der Markierung (Linie oder Fläche im Diagramm)",
					type: "enum",
					options: [
						{
							value: "line",
							label: "Linie"
						},
						{
							value: "rect",
							label: "Fläche"
						}
					],
					required: true,
					getter: Dashboard.defaultPropertyGetter("type"),
					setter: Dashboard.defaultPropertySetter("type")
				},
				{
					key: "minValue",
					group: "appearance",
					sortPrio: 1,
					name: "Anfangswert",
					description: "Anfangswert der Markierung (wenn nicht gesetzt, gehen Flächen-Markierungen bis zum Anfang der Y-Achse)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("minValue"),
					setter: Dashboard.defaultPropertySetter("minValue")
				},
				{
					key: "maxValue",
					group: "appearance",
					sortPrio: 2,
					name: "Endwert",
					description: "Endwert der Flächen-Markierung (wenn nicht gesetzt, geht die Markierung bis zum Ende der Y-Achse)",
					type: "number",
					getter: Dashboard.defaultPropertyGetter("maxValue"),
					setter: Dashboard.defaultPropertySetter("maxValue")
				},
				{
					key: "minTime",
					group: "appearance",
					sortPrio: 3,
					name: "Anfangszeit",
					description: "Anfangszeit der Markierung, vom Ende des Darstellungszeitraums aus (wenn nicht gesetzt, gehen Flächen-Markierungen bis zum Anfang der X-Achse)",
					type: "timespan-seconds",
					getter: Dashboard.defaultPropertyGetter("minTime"),
					setter: Dashboard.defaultPropertySetter("minTime")
				},
				{
					key: "maxTime",
					group: "appearance",
					sortPrio: 4,
					name: "Endzeit",
					description: "Endzeit der Flächen-Markierung, vom Ende des Darstellungszeitraums aus (wenn nicht gesetzt, geht die Markierung bis zum Ende der X-Achse)",
					type: "timespan-seconds",
					getter: Dashboard.defaultPropertyGetter("maxTime"),
					setter: Dashboard.defaultPropertySetter("maxTime")
				},
				{
					key: "color",
					group: "appearance",
					sortPrio: 5,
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
					defaultValue: (item, dashboard) => item.type === "rect" ? 0.15 : 1,
					getter: Dashboard.defaultPropertyGetter("opacity"),
					setter: Dashboard.defaultPropertySetter("opacity")
				},
				{
					key: "lineWidth",
					group: "appearance",
					sortPrio: 7,
					name: "Linienbreite",
					description: "Breite der Linie im Diagramm (nur für Linien-Markierungen)",
					type: "number",
					min: 0.1,
					step: 0.5,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("lineWidth"),
					setter: Dashboard.defaultPropertySetter("lineWidth"),
					isInactive: (marker, item) => marker.type && marker.type !== "line",
					inactiveDescription: "Inaktiv für andere Markierungstypen als Linie"
				},
				{
					key: "dashArray",
					group: "appearance",
					sortPrio: 8,
					name: "Strichmuster",
					description: "Muster aus Strichlängen und Abständen, Angaben durch Leerzeichen getrennt (nur für Linien-Markierungen)",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("dashArray"),
					setter: Dashboard.defaultPropertySetter("dashArray"),
					isInactive: (marker, item) => marker.type && marker.type !== "line",
					inactiveDescription: "Inaktiv für andere Markierungstypen als Linie"
				},
				{
					key: "secondary",
					group: "appearance",
					sortPrio: 9,
					name: "Sekundäre Achse",
					description: "Verwendet die sekundäre Y-Achse zur Skalierung dieser Markierung",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("secondary"),
					setter: Dashboard.defaultPropertySetter("secondary")
				},
			];
		}
		if (key === "seriesList") {
			return [
				// Appearance
				{
					key: "color",
					group: "appearance",
					sortPrio: 1,
					name: "Farbe",
					description: "Farbe dieser Datenreihe",
					type: "color",
					required: true,
					defaultValue: "#000000",
					getter: Dashboard.defaultPropertyGetter("color"),
					setter: Dashboard.defaultPropertySetter("color")
				},
				{
					key: "opacity",
					group: "appearance",
					sortPrio: 2,
					name: "Deckkraft",
					description: "Deckkraft der Farbe dieser Datenreihe",
					type: "number",
					min: 0.05,
					max: 1,
					step: 0.05,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("opacity"),
					setter: Dashboard.defaultPropertySetter("opacity")
				},
				{
					key: "filled",
					group: "appearance",
					sortPrio: 3,
					name: "Fläche füllen",
					description: "Füllt die Fläche zwischen der Linie und der Grundlinie aus",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("filled"),
					setter: Dashboard.defaultPropertySetter("filled"),
					isInactive: (series, item) => series.bar,
					inactiveDescription: "Inaktiv wenn die Datenreihe als Balken dargestellt wird"
				},
				{
					key: "lineType",
					group: "appearance",
					sortPrio: 4,
					name: "Linientyp",
					description: "Darstellung der Linie",
					type: "enum",
					options: [
						{
							value: "linear",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M10,8.199l-4,-8l-5.968,11.935l3.041,1.521l2.927,-5.854l4,8l5.968,-11.935l-3.041,-1.521l-2.927,5.854Z" fill="#fff" fill-opacity="0.5"/><path d="M2.626,12.313l3.374,-6.748c-0,0 4,8 4,8l4.626,-9.252l-1.252,-0.626l-3.374,6.748c0,-0 -4,-8 -4,-8l-4.626,9.252l1.252,0.626Z"/></svg>',
							description: "Linear"
						},
						{
							value: "smooth",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M5.835,7.027c0.205,0.442 0.375,0.978 0.552,1.511c0.358,1.073 0.747,2.133 1.234,2.821c0.634,0.895 1.447,1.341 2.379,1.341c1.024,-0 2.193,-0.711 3.124,-2.001c1.399,-1.937 2.488,-5.16 2.488,-5.16l0.319,-0.95l-3.229,-1.076l-0.315,0.951c-0,0 -0.871,2.655 -2.019,4.245c-0.067,0.093 -0.135,0.182 -0.203,0.264c-0.205,-0.442 -0.375,-0.978 -0.552,-1.511c-0.358,-1.073 -0.747,-2.133 -1.234,-2.821c-0.634,-0.895 -1.447,-1.341 -2.379,-1.341c-1.024,0 -2.193,0.711 -3.124,2.001c-1.399,1.937 -2.488,5.16 -2.488,5.16l-0.319,0.95l3.229,1.076l0.315,-0.951c0,-0 0.871,-2.655 2.019,-4.245c0.067,-0.093 0.135,-0.182 0.203,-0.264Z" fill="#fff" fill-opacity="0.5"/><path d="M2.664,11.221c0,0 0.935,-2.823 2.157,-4.515c0.231,-0.319 0.469,-0.596 0.717,-0.79c0.155,-0.122 0.303,-0.216 0.462,-0.216c0.11,0 0.195,0.068 0.277,0.153c0.11,0.113 0.206,0.259 0.299,0.424c0.294,0.53 0.525,1.238 0.76,1.944c0.324,0.972 0.66,1.938 1.101,2.56c0.421,0.594 0.944,0.919 1.563,0.919c0.774,-0 1.609,-0.611 2.313,-1.586c1.326,-1.836 2.351,-4.893 2.351,-4.893l-1.328,-0.442c-0,-0 -0.935,2.823 -2.157,4.515c-0.231,0.319 -0.469,0.596 -0.717,0.79c-0.155,0.122 -0.303,0.216 -0.462,0.216c-0.11,0 -0.195,-0.068 -0.277,-0.153c-0.11,-0.113 -0.206,-0.259 -0.299,-0.424c-0.294,-0.53 -0.525,-1.238 -0.76,-1.944c-0.324,-0.972 -0.66,-1.938 -1.101,-2.56c-0.421,-0.594 -0.944,-0.919 -1.563,-0.919c-0.774,0 -1.609,0.611 -2.313,1.586c-1.326,1.836 -2.351,4.893 -2.351,4.893l1.328,0.442Z"/></svg>',
							description: "Geglättet"
						},
						{
							value: "step",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M4,6l4,-0l0,7l7,0l0,-3l-4,0l0,-7l-10,0l0,10l3,-0l0,-7Z" fill="#fff" fill-opacity="0.5"/><path d="M3,12l0,-7c-0,0 6,0 6,0c0,-0 0,7 0,7l5,0l0,-1l-4,0c0,0 0,-7 0,-7l-8,0l0,8l1,-0Z"/></svg>',
							description: "Stufe"
						}
					],
					defaultValue: "linear",
					getter: Dashboard.defaultPropertyGetter("lineType"),
					setter: Dashboard.defaultPropertySetter("lineType"),
					isInactive: (series, item) => series.bar,
					inactiveDescription: "Inaktiv wenn die Datenreihe als Balken dargestellt wird"
				},
				{
					key: "lineWidth",
					group: "appearance",
					sortPrio: 5,
					name: "Linienbreite",
					description: "Breite der Linie im Diagramm",
					type: "number",
					min: 0.1,
					step: 0.5,
					defaultValue: (series, dashboard) => series.bar ? 0 : 1.5,
					getter: Dashboard.defaultPropertyGetter("lineWidth"),
					setter: Dashboard.defaultPropertySetter("lineWidth")
				},
				{
					key: "dashArray",
					group: "appearance",
					sortPrio: 6,
					name: "Strichmuster",
					description: "Muster aus Strichlängen und Abständen, Angaben durch Leerzeichen getrennt",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("dashArray"),
					setter: Dashboard.defaultPropertySetter("dashArray")
				},
				{
					key: "bar",
					group: "appearance",
					sortPrio: 7,
					name: "Balken",
					description: "Zeigt diese Datenreihe mit Balken statt einer Linie an",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("bar"),
					setter: Dashboard.defaultPropertySetter("bar")
				},
				{
					key: "secondary",
					group: "appearance",
					sortPrio: 8,
					name: "Sekundäre Achse",
					description: "Verwendet die sekundäre Y-Achse zur Skalierung dieser Datenreihe",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("secondary"),
					setter: Dashboard.defaultPropertySetter("secondary")
				},
				{
					key: "symbol",
					group: "appearance",
					sortPrio: 10,
					name: "Symbole",
					description: "Zeigt ein Symbol bei jedem Wert an",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("symbol"),
					setter: Dashboard.defaultPropertySetter("symbol"),
					isInactive: (series, item) => series.bar || series.inAxis,
					inactiveDescription: "Inaktiv wenn die Datenreihe als Balken oder in der Y-Achse dargestellt wird"
				},
				{
					key: "symbolType",
					group: "appearance",
					sortPrio: 11,
					name: "Symboltyp",
					description: "Form der Symbole",
					type: "enum",
					options: [
						{
							value: "circle",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M8,1c3.863,0 7,3.137 7,7c0,3.863 -3.137,7 -7,7c-3.863,0 -7,-3.137 -7,-7c0,-3.863 3.137,-7 7,-7Zm0,3c-2.208,0 -4,1.792 -4,4c0,2.208 1.792,4 4,4c2.208,0 4,-1.792 4,-4c0,-2.208 -1.792,-4 -4,-4Z" fill="#fff" fill-opacity="0.5"/><path d="M8,2c3.311,0 6,2.689 6,6c0,3.311 -2.689,6 -6,6c-3.311,0 -6,-2.689 -6,-6c0,-3.311 2.689,-6 6,-6Zm0,1c-2.76,0 -5,2.24 -5,5c0,2.76 2.24,5 5,5c2.76,0 5,-2.24 5,-5c0,-2.76 -2.24,-5 -5,-5Z"/></svg>',
							description: "Kreis"
						},
						{
							value: "square",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M1,15l0,-14l14,0l0,14l-14,0Zm11,-11l-8,-0l-0,8l8,0l0,-8Z" fill="#fff" fill-opacity="0.5"/><path d="M14,14l-12,0l0,-12l12,0l0,12Zm-1,-11l-10,-0l-0,10l10,0l0,-10Z"/></svg>',
							description: "Quadrat"
						},
						{
							value: "triangle",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M14.883,14l-13.766,0l-0.858,-1.514l6.884,-11.472l1.714,-0l6.884,11.472l-0.858,1.514Zm-6.883,-8.585l-3.351,5.585l6.702,0l-3.351,-5.585Z" fill="#fff" fill-opacity="0.5"/><path d="M14.883,13l-13.766,0l6.883,-11.472l6.883,11.472Zm-6.883,-9.528l-5.117,8.528l10.234,-0l-5.117,-8.528Z"/></svg>',
							description: "Dreieck"
						},
						{
							value: "triangle-down",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M14.883,2.014l-13.766,-0l-0.858,1.514l6.884,11.472l1.714,-0l6.884,-11.472l-0.858,-1.514Zm-6.883,8.584l-3.351,-5.584l6.702,-0l-3.351,5.584Z" fill="#fff" fill-opacity="0.5"/><path d="M14.883,3.028l-13.766,0l6.883,11.472l6.883,-11.472Zm-6.883,9.528l-5.117,-8.528l10.234,0l-5.117,8.528Z"/></svg>',
							description: "Dreieck umgedreht"
						},
						{
							value: "plus",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M6,9l-5,0l-0,-3l5,-0l0,-5l3,0l0,5l5,-0l-0,3l-5,0l0,5l-3,-0l-0,-5Z" fill="#fff" fill-opacity="0.5"/><path d="M7,8l-5,0l-0,-1l5,0l0,-5l1,-0l0,5l5,0l-0,1l-5,0l0,5l-1,-0l0,-5Z"/></svg>',
							description: "Plus"
						},
						{
							value: "cross",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M5.879,8l-3.889,-3.889l2.121,-2.121c-0,-0 3.889,3.889 3.889,3.889l3.889,-3.889l2.121,2.121c0,-0 -3.889,3.889 -3.889,3.889l3.889,3.889l-2.121,2.121c0,0 -3.889,-3.889 -3.889,-3.889l-3.889,3.889l-2.121,-2.121l3.889,-3.889Z" fill="#fff" fill-opacity="0.5"/><path d="M7.293,8l-3.889,-3.889l0.707,-0.707l3.889,3.889l3.889,-3.889l0.707,0.707l-3.889,3.889l3.889,3.889l-0.707,0.707l-3.889,-3.889l-3.889,3.889l-0.707,-0.707l3.889,-3.889Z"/></svg>',
							description: "Kreuz"
						}
					],
					defaultValue: "circle",
					getter: Dashboard.defaultPropertyGetter("symbolType"),
					setter: Dashboard.defaultPropertySetter("symbolType"),
					isInactive: (series, item) => !series.symbol || series.bar || series.inAxis,
					inactiveDescription: "Inaktiv wenn Symbole deaktiviert sind oder die Datenreihe als Balken oder in der Y-Achse dargestellt wird"
				},
				{
					key: "symbolSize",
					group: "appearance",
					sortPrio: 11,
					name: "Symbolgröße",
					description: "Größe des Symbols, relativ zur Linienbreite",
					type: "number",
					min: 1,
					step: 0.25,
					defaultValue: 2,
					getter: Dashboard.defaultPropertyGetter("symbolSize"),
					setter: Dashboard.defaultPropertySetter("symbolSize"),
					isInactive: (series, item) => !series.symbol || series.bar || series.inAxis,
					inactiveDescription: "Inaktiv wenn Symbole deaktiviert sind oder die Datenreihe als Balken oder in der Y-Achse dargestellt wird"
				},
				{
					key: "symbolFilled",
					group: "appearance",
					sortPrio: 12,
					name: "Symbol füllen",
					description: "Füllt das Symbol mit Farbe aus",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("symbolFilled"),
					setter: Dashboard.defaultPropertySetter("symbolFilled"),
					isInactive: (series, item) => !series.symbol || ["plus", "cross"].includes(series.symbolType) || series.bar || series.inAxis,
					inactiveDescription: "Inaktiv wenn Symbole deaktiviert sind, ein Liniensymboltyp ausgewählt ist oder die Datenreihe als Balken oder in der Y-Achse dargestellt wird"
				},

				// Appearance (advanced)
				{
					key: "initialHidden",   // TODO: requires host application support, see test/js/page.js - other series option "hidden" is not here
					group: "appearance",
					advanced: true,
					sortPrio: 0,
					name: "Sichtbar",
					description: "Zeigt die Linie an, wenn das Diagramm geladen wird (ausgeblendete Linien können vom Benutzer über die Legende eingeblendet werden)",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.negatingPropertyGetter("initialHidden"),
					setter: Dashboard.negatingPropertySetter("initialHidden")
				},
				{
					key: "negativeColor",
					group: "appearance",
					advanced: true,
					sortPrio: 2,
					name: "Negativ-Farbe",
					description: "Farbe dieser Datenreihe für Bereiche unterhalb der Basislinie",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("negativeColor"),
					setter: Dashboard.defaultPropertySetter("negativeColor")
				},
				{
					key: "fillOpacity",
					group: "appearance",
					advanced: true,
					sortPrio: 3,
					name: "Füllung-Deckkraft",
					description: "Deckkraft der gefüllten Fläche",
					type: "number",
					min: 0.05,
					max: 1,
					step: 0.05,
					defaultValue: (series, dashboard, item) =>
						isStackedLine(series, item) ?
							1 :
							+((series.opacity || 1) * 0.3).toFixed(4),   // Fix rounding errors
					getter: Dashboard.defaultPropertyGetter("fillOpacity"),
					setter: Dashboard.defaultPropertySetter("fillOpacity"),
					isInactive: (series, item) =>
						series.bar || series.inAxis || !series.filled && !isStackedLine(series, item),
					inactiveDescription: "Inaktiv wenn die Fläche nicht gefüllt ist oder die Datenreihe als Balken oder in der Y-Achse dargestellt wird"
				},
				{
					key: "inAxis",
					group: "appearance",
					advanced: true,
					sortPrio: 5,
					name: "In Achse anzeigen",
					description: "Zeigt den Wert in der Y-Achse an, anstelle des Datenbereichs",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("inAxis"),
					setter: Dashboard.defaultPropertySetter("inAxis")
				},
				{
					key: "lineColor",
					group: "appearance",
					advanced: true,
					sortPrio: 10,
					name: "Rahmenfarbe",
					description: "Farbe des Balkenumrisses dieser Datenreihe",
					type: "color",
					getter: Dashboard.defaultPropertyGetter("lineColor"),
					setter: Dashboard.defaultPropertySetter("lineColor"),
					isInactive: (series, item) => !series.bar,
					inactiveDescription: "Inaktiv wenn die Datenreihe nicht als Balken dargestellt wird"
				},
				{
					key: "minBarLength",
					group: "appearance",
					advanced: true,
					sortPrio: 15,
					name: "Min. Balkenhöhe",
					description: "",
					type: "number",
					min: 0,
					defaultValue: 0,
					getter: Dashboard.defaultPropertyGetter("minBarLength"),
					setter: Dashboard.defaultPropertySetter("minBarLength")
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
				{
					key: "mirror",
					group: "content",
					sortPrio: 10,
					name: "Spiegeln",
					description: "Spiegelt die Werte an der X-Achse, sodass positive Werte nach unten dargestellt werden (Cursor und Legende zeigen weiterhin die ursprünglichen Werte, gespiegelte Datenreihen werden getrennt gestapelt)",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("mirror"),
					setter: Dashboard.defaultPropertySetter("mirror")
				},

				// Content (advanced)
				{
					key: "ignoreForScaling",
					group: "content",
					advanced: true,
					sortPrio: 0,
					name: "Für Skalierung ignorieren",
					description: "Ignoriert die Werte dieser Datenreihe für die automatische Skalierung der Y-Achse",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("ignoreForScaling"),
					setter: Dashboard.defaultPropertySetter("ignoreForScaling"),
					isInactive: (series, item) => series.inAxis,
					inactiveDescription: "Inaktiv wenn die Datenreihe in der Y-Achse dargestellt wird"
				},
				{
					key: "doNotStack",
					group: "content",
					advanced: true,
					sortPrio: 1,
					name: "Nicht stapeln",
					description: "Verhindert das Stapeln der Datenreihen",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("doNotStack"),
					setter: Dashboard.defaultPropertySetter("doNotStack"),
					isInactive: (series, item) => !item.options.stackSeries,
					inactiveDescription: "Inaktiv wenn die Datenreihen nicht gestapelt werden",
					experimental: true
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
					key: "resolution",
					group: "data",
					sortPrio: 1,
					name: "Auflösung",
					description: "Anpassung der zeitlichen Auflösung der optimalen Datenquelle, in Zweierpotenzen",
					type: "number",
					integer: true,
					min: -4,
					max: 4,
					defaultValue: 0,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("resolution"),
					setter: Dashboard.defaultPropertySetter("resolution")
				},
				{
					key: "interval",
					group: "data",
					sortPrio: 10,
					name: "Intervall",
					description: "Erwartetes Intervall der Daten, sofern bekannt, zur Darstellung von Unterbrechungen; auch Schrittweite für Balkendarstellung",
					type: "timespan-seconds",
					defaultValue: 0,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("interval"),
					setter: Dashboard.defaultPropertySetter("interval")
				},
				{
					key: "timeOffset",
					group: "data",
					sortPrio: 9,
					name: "Zeitversatz",
					description: "Anzahl der dargestellten Zeiträume, um die die Daten aus der Vergangenheit angezeigt werden",
					type: "number",
					integer: true,
					min: 0,
					defaultValue: 0,
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("timeOffset"),
					setter: Dashboard.defaultPropertySetter("timeOffset")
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
					setter: Dashboard.defaultPropertySetter("valueKey"),
				},
				{
					key: "minValueKey",
					group: "data",
					advanced: true,
					sortPrio: 1,
					name: "Min-Schlüssel",
					description: "Schlüssel in den Datensätzen, der zur Darstellung des Minimums ausgewählt wird",
					type: "string",
					defaultValue: "min",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("minValueKey"),
					setter: Dashboard.defaultPropertySetter("minValueKey"),
					isInactive: (series, item) => series.inAxis,
					inactiveDescription: "Inaktiv wenn der Wert in der Y-Achse angezeigt wird"
				},
				{
					key: "maxValueKey",
					group: "data",
					advanced: true,
					sortPrio: 2,
					name: "Max-Schlüssel",
					description: "Schlüssel in den Datensätzen, der zur Darstellung des Maximums ausgewählt wird",
					type: "string",
					defaultValue: "max",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("maxValueKey"),
					setter: Dashboard.defaultPropertySetter("maxValueKey"),
					isInactive: (series, item) => series.inAxis,
					inactiveDescription: "Inaktiv wenn der Wert in der Y-Achse angezeigt wird"
				},
				{
					key: "baseValueKey",
					group: "data",
					advanced: true,
					sortPrio: 3,
					name: "Basisschlüssel",
					description: "Schlüssel in den Datensätzen, der zur Darstellung der individuellen Balkenbasis ausgewählt wird",
					type: "string",
					defaultValue: "base",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("baseValueKey"),
					setter: Dashboard.defaultPropertySetter("baseValueKey"),
					isInactive: (series, item) => series.inAxis || !series.bar,
					inactiveDescription: "Inaktiv wenn der Wert in der Y-Achse oder die Datenreihe nicht als Balken dargestellt wird"
				},
				{
					key: "provisionalValueKey",
					group: "data",
					advanced: true,
					sortPrio: 4,
					name: "Vorläufig-Schlüssel",
					description: "Schlüssel in den Datensätzen, der zur Darstellung eines vorläufigen Werts ausgewählt wird",
					type: "string",
					defaultValue: "provisional",
					affectsData: true,
					getter: Dashboard.defaultPropertyGetter("provisionalValueKey"),
					setter: Dashboard.defaultPropertySetter("provisionalValueKey"),
					isInactive: (series, item) => series.inAxis || !series.bar,
					inactiveDescription: "Inaktiv wenn der Wert in der Y-Achse oder die Datenreihe nicht als Balken dargestellt wird"
				},
			];
		}
	}
};

// Determines whether a series is drawn as a stacked line, like the plot component does it. Series
// that are only temporarily hidden through the legend are also counted here.
function isStackedLine(series, item) {
	let isLine = s => !s.bar && !s.inAxis;
	return !!item.options?.stackSeries &&
		!series.doNotStack &&
		isLine(series) &&
		item.options.seriesList.filter(s => isLine(s) && !s.secondary === !series.secondary).length > 1;
}

Dashboard.addPlugin(plotDashboardPlugin);
