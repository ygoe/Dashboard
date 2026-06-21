//const defaultMapStyle = "mapbox://styles/mapbox/streets-v11";
//const defaultMapStyle = "mapbox://styles/ygoe/cknkuudni0z4q17pmz4qp8pvt";
const defaultMapStyle = "mapbox://styles/mapbox/light-v11";
const defaultDarkMapStyle = "mapbox://styles/mapbox/dark-v11";

const itemType = "map";

// Items within a map layout have the following additional keys:
// - _updateLayout: This is set to a function to call when the map position has changed and the element should be updated on the map.
let mapDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Karte",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><path d="M5.612,10.5l-2.179,0c-0,0 -1.681,3.5 -1.681,3.5l12.5,-0l-1.681,-3.5l-2.172,0l1.7,-2.424c0.591,-0.842 0.908,-1.846 0.908,-2.874c0,-2.744 -2.258,-5.002 -5.002,-5.002c-2.744,-0 -5.002,2.258 -5.002,5.002c0,1.028 0.317,2.032 0.908,2.874l1.701,2.424Z" fill="#fff" fill-opacity="0.5"/><path d="M11.123,9.5l2.113,0l2.521,5.5l-15.509,0l2.52,-5.5l2.12,0l0.701,1l-2.156,0c-0,0 -1.681,3.5 -1.681,3.5l12.5,-0l-1.681,-3.5l-2.15,0l0.702,-1Z"/><path d="M8.005,11.95c-0.058,-0 -0.113,-0.029 -0.147,-0.077l-3.088,-4.4c-0.466,-0.665 -0.717,-1.458 -0.717,-2.271c0,-2.168 1.784,-3.952 3.952,-3.952c2.168,-0 3.952,1.784 3.952,3.952c0,0.813 -0.25,1.606 -0.717,2.271l-3.088,4.4c-0.033,0.048 -0.088,0.077 -0.147,0.077Zm-1.937,-6.761c0,0 0,0.001 0,0.001c0.002,1.062 0.875,1.935 1.937,1.936c-0,0 0,0 0,0c1.063,0 1.937,-0.874 1.937,-1.936c-0,-1.063 -0.874,-1.937 -1.937,-1.937c-1.062,-0 -1.936,0.874 -1.937,1.936Z"/></svg>',

	// Creates a new empty item of this type.
	createItem: () => ({
		type: itemType,
		"horizontal:viewHeight": 50,
		"vertical:viewHeight": 50,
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
				// Appearance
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

				// Appearance (advanced)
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

				// Content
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
				{
					key: "lat",
					group: "content",
					sortPrio: 5,
					name: "Breitengrad (N/S)",
					description: "Breitengrad, auf den die Karte beim Laden zentriert wird (südliche Breite als negative Zahl)",
					type: "number",
					unit: "°",
					min: -90,
					max: 90,
					step: 0.01,
					defaultValue: 49.5,
					getter: Dashboard.defaultPropertyGetter("lat"),
					setter: Dashboard.defaultPropertySetter("lat")
				},
				{
					key: "lng",
					group: "content",
					sortPrio: 6,
					name: "Längengrad (W/O)",
					description: "Längengrad, auf den die Karte beim Laden zentriert wird (westliche Länge als negative Zahl)",
					type: "number",
					unit: "°",
					min: -180,
					max: 180,
					step: 0.01,
					defaultValue: 11,
					getter: Dashboard.defaultPropertyGetter("lng"),
					setter: Dashboard.defaultPropertySetter("lng")
				},
				{
					key: "zoom",
					group: "content",
					sortPrio: 7,
					name: "Vergrößerung",
					description: "Vergrößerungswert, mit dem die Karte beim Laden angezeigt wird (größere Werte zeigen eine kleinere Fläche an)",
					type: "number",
					min: 0,
					max: 22,
					defaultValue: 9,
					getter: Dashboard.defaultPropertyGetter("zoom"),
					setter: Dashboard.defaultPropertySetter("zoom")
				},
				{
					key: "updateFromMap",
					group: "content",
					sortPrio: 8,
					name: "Aus Karte übernehmen",
					description: "Aktuelle Ansicht der Karte in die Einstellungen übertragen",
					type: "button",
					action: item => {
						if (item._map) {
							item.zoom = +item._map.getZoom().toFixed(2);
							let decimals = 3;
							if (item.zoom >= 11) decimals = 4;
							if (item.zoom >= 15) decimals = 5;
							if (item.zoom >= 19) decimals = 6;
							const center = item._map.getCenter();
							item.lat = +center.lat.toFixed(decimals);
							item.lng = +center.lng.toFixed(decimals);
						}
					}
				},

				// Content (advanced)
				{
					key: "style",
					group: "content",
					advanced: true,
					sortPrio: 0,
					name: "Kartenstil",
					description: "ID des Kartenstils",
					type: "string",
					defaultValue: defaultMapStyle,
					getter: Dashboard.defaultPropertyGetter("style"),
					setter: Dashboard.defaultPropertySetter("style")
				},
				{
					key: "darkStyle",
					group: "content",
					advanced: true,
					sortPrio: 1,
					name: "Dunkler Kartenstil",
					description: "ID des Kartenstils im dunklen Theme",
					type: "string",
					defaultValue: defaultDarkMapStyle,
					getter: Dashboard.defaultPropertyGetter("darkStyle"),
					setter: Dashboard.defaultPropertySetter("darkStyle")
				},
				{
					key: "globeProjection",
					group: "content",
					advanced: true,
					sortPrio: 5,
					name: "Globus-Projektion",
					description: "Kartenprojektion als Globus statt Mercator",
					type: "boolean",
					defaultValue: false,
					getter: Dashboard.defaultPropertyGetter("globeProjection"),
					setter: Dashboard.defaultPropertySetter("globeProjection")
				},
			];
		}
	},

	// Gets all editable properties that apply to child items.
	getChildProperties: () => {
		return [
			// Layout
			{
				key: itemType + ":lat",
				group: "layout",
				sortPrio: 100,
				name: "Breitengrad (N/S)",
				description: "Breitengrad, an dem das Objekt auf der Karte platziert wird (südliche Breite als negative Zahl)",
				type: "number",
				unit: "°",
				min: -90,
				max: 90,
				step: 0.01,
				getter: Dashboard.defaultPropertyGetter(itemType + ":lat"),
				setter: Dashboard.defaultPropertySetter(itemType + ":lat")
			},
			{
				key: itemType + ":lng",
				group: "layout",
				sortPrio: 101,
				name: "Längengrad (W/O)",
				description: "Längengrad, an dem das Objekt auf der Karte platziert wird (westliche Länge als negative Zahl)",
				type: "number",
				unit: "°",
				min: -180,
				max: 180,
				step: 0.01,
				getter: Dashboard.defaultPropertyGetter(itemType + ":lng"),
				setter: Dashboard.defaultPropertySetter(itemType + ":lng")
			},
			{
				key: itemType + ":width",
				group: "layout",
				sortPrio: 105,
				name: "Breite",
				description: "Breite des Objekts",
				type: "number",
				unit: "px",
				min: 0,
				defaultValue: 50,
				getter: Dashboard.defaultPropertyGetter(itemType + ":width"),
				setter: Dashboard.defaultPropertySetter(itemType + ":width")
			},
			{
				key: itemType + ":height",
				group: "layout",
				sortPrio: 106,
				name: "Höhe",
				description: "Höhe des Objekts",
				type: "number",
				unit: "px",
				min: 0,
				defaultValue: 50,
				getter: Dashboard.defaultPropertyGetter(itemType + ":height"),
				setter: Dashboard.defaultPropertySetter(itemType + ":height")
			},

			// Layout (advanced)
			{
				key: itemType + ":horizonAlignment",
				group: "layout",
				advanced: true,
				sortPrio: 100,
				name: "An Globus ausrichten",
				description: "Marker bei Globus-Kartenprojektion zum Horizont drehen",
				type: "boolean",
				defaultValue: false,
				getter: Dashboard.defaultPropertyGetter(itemType + ":horizonAlignment"),
				setter: Dashboard.defaultPropertySetter(itemType + ":horizonAlignment")
			},

			// Content
			{
				key: itemType + ":tooltip",
				group: "content",
				sortPrio: 100,
				name: "Tooltip",
				description: "Text, der angezeigt wird, wenn der Mauszeiger über das Objekt bewegt wird",
				type: "string",
				getter: Dashboard.defaultPropertyGetter(itemType + ":tooltip"),
				setter: Dashboard.defaultPropertySetter(itemType + ":tooltip")
			},
		];
	}
};

Dashboard.addPlugin(mapDashboardPlugin);
