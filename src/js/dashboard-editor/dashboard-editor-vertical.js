const itemType = "vertical";

let verticalDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Vertikal",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><rect x="4" y="0" width="8" height="16" fill="#fff" fill-opacity="0.5"/><rect x="5" y="1" width="6" height="4"/><rect x="5" y="6" width="6" height="4"/><rect x="5" y="11" width="6" height="4"/></svg>',

	// Creates a new empty item of this type.
	createItem: () => ({
		type: itemType,
		items: [
			{
				type: "placeholder"
			}
		]
	}),

	// Gets all editable properties.
	getProperties: key => {
		if (!key) {
			return [
				{
					key: "border",
					group: "appearance",
					sortPrio: 1,
					name: "Rand",
					description: "Zeichnet einen Rand mit Schatten um das Layout",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("border"),
					setter: Dashboard.defaultPropertySetter("border")
				},
				{
					key: "fontSize",
					group: "appearance",
					advanced: true,
					sortPrio: 0,
					name: "Schriftgröße",
					description: "Schriftgröße des Titels relativ zur normalen Schriftgröße der Seite",
					type: "number",
					min: 0.1,
					max: 10,
					step: 0.05,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("fontSize"),
					setter: Dashboard.defaultPropertySetter("fontSize")
				},
				{
					key: "fontWeight",
					group: "appearance",
					advanced: true,
					sortPrio: 1,
					name: "Schriftgewicht",
					description: "Schriftgewicht des Titels",
					type: "number",
					min: 100,
					max: 900,
					step: 100,
					defaultValue: 700,
					getter: Dashboard.defaultPropertyGetter("fontWeight"),
					setter: Dashboard.defaultPropertySetter("fontWeight")
				},
				{
					key: "title",
					group: "content",
					sortPrio: 0,
					autofocus: true,
					name: "Titel",
					description: "Überschrift des Layouts",
					type: "string",
					getter: Dashboard.defaultPropertyGetter("title"),
					setter: Dashboard.defaultPropertySetter("title")
				},
			];
		}
	},

	// Gets all editable properties that apply to child items.
	getChildProperties: () => {
		return [
			// Layout
			{
				key: itemType + ":viewHeight",
				group: "layout",
				sortPrio: 105,
				name: "Höhe",
				description: "Höhe des Objekts anteilig zur Höhe des Sichtbereichs",
				type: "number",
				unit: "%",
				min: 0,
				defaultValue: 20,
				getter: Dashboard.defaultPropertyGetter(itemType + ":viewHeight"),
				setter: Dashboard.defaultPropertySetter(itemType + ":viewHeight")
			},
			{
				key: itemType + ":minHeight",
				group: "layout",
				sortPrio: 106,
				name: "Min. Höhe",
				description: "Minimale Höhe des Objekts, die nicht unterschritten wird",
				type: "number",
				unit: "px",
				min: 0,
				defaultValue: (item, dashboard) => {
					const plugin = dashboard.getPlugin(item.type);
					if (plugin && plugin.itemMinSize)
						return plugin.itemMinSize[1];
				},
				getter: Dashboard.defaultPropertyGetter(itemType + ":minHeight"),
				setter: Dashboard.defaultPropertySetter(itemType + ":minHeight")
			},

			// Layout (advanced)
			{
				key: itemType + ":maxHeight",
				group: "layout",
				advanced: true,
				sortPrio: 105,
				name: "Max. Höhe",
				description: "Maximale Höhe des Objekts, die nicht überschritten wird",
				type: "number",
				unit: "px",
				min: 0,
				getter: Dashboard.defaultPropertyGetter(itemType + ":maxHeight"),
				setter: Dashboard.defaultPropertySetter(itemType + ":maxHeight")
			},
		];
	}
};

Dashboard.addPlugin(verticalDashboardPlugin);
