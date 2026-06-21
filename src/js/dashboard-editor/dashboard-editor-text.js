const itemType = "text";

let textDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets the dashboard item name.
	name: "Text",

	// Gets the SVG element source code that displays the icon of the item type.
	iconSVG: '<svg viewBox="0 0 16 16"><path d="M6,6l0,5l-1,0l0,4l6,0l0,-4l-1,0l0,-5l4,-0l0,-5l-12,0l0,5l4,-0Z" fill="#fff" fill-opacity="0.5"/><path d="M7,4l0,8l-1,0l0,2l4,0l0,-2l-1,0l0,-8l2,0c-0,0 -0,1 -0,1l2,-0l0,-3l-10,0l0,3l2,-0l0,-1l2,0Z"/></svg>',

	// Creates a new empty item of this type.
	createItem: () => ({
		type: itemType,
		"horizontal:viewHeight": 0,
		"vertical:viewHeight": 0
	}),

	// Gets all editable properties.
	getProperties: key => {
		if (!key) {
			return [
				// Appearance
				{
					key: "color",
					group: "appearance",
					sortPrio: 0,
					name: "Textfarbe",
					description: "Textfarbe des Objekts",
					type: "color",
					allowEmpty: true,
					getter: Dashboard.defaultPropertyGetter("color"),
					setter: Dashboard.defaultPropertySetter("color")
				},
				{
					key: "fontSize",
					group: "appearance",
					sortPrio: 1,
					name: "Schriftgröße",
					description: "Schriftgröße des Texts relativ zur normalen Schriftgröße der Seite",
					type: "number",
					min: 0.1,
					max: 20,
					step: 0.05,
					defaultValue: 1,
					getter: Dashboard.defaultPropertyGetter("fontSize"),
					setter: Dashboard.defaultPropertySetter("fontSize")
				},
				{
					key: "alignment",
					group: "appearance",
					sortPrio: 2,
					name: "Ausrichtung",
					description: "Horizontale Ausrichtung des Texts im Objekt",
					type: "enum",
					options: [
						{
							value: "left",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M1,8l-0,6l10,0l0,-3l4,0l0,-3l-14,0Zm0,-6l-0,6l10,0l0,-3l4,0l0,-3l-14,0Z" fill="#fff"/><path d="M10,12l-8,0l-0,1l8,0l0,-1Zm4,-3l-12,0l0,1l12,0l0,-1Zm-4,-3l-8,0l-0,1l8,0l0,-1Zm4,-3l-12,0l0,1l12,0l0,-1Z"/></svg>',
							description: "Linksbündig"
						},
						{
							value: "center",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M3,11l0,3l10,0l0,-3l2,0l0,-3l-14,0l0,3l2,0Zm-2,-6l2,0l0,3l10,0l0,-3l2,0l0,-3l-14,0l0,3Z" fill="#fff"/><path d="M12,12l-8,0l0,1l8,0l0,-1Zm2,-3l-12,0l0,1l12,0l0,-1Zm-2,-3l-8,0l0,1l8,0l0,-1Zm2,-3l-12,0l0,1l12,0l0,-1Z"/></svg>',
							description: "Zentriert"
						},
						{
							value: "right",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M15,14l0,-3l-10,0l0,3l10,0Zm0,-3l0,-3l-14,0l0,3l14,0Zm-14,-6l4,0l0,3l10,0l0,-6l-14,0l0,3Z" fill="#fff"/><path d="M14,12l-8,0l0,1l8,0l0,-1Zm0,-3l-12,0l0,1l12,0l0,-1Zm0,-3l-8,0l0,1l8,0l0,-1Zm0,-3l-12,0l0,1l12,0l0,-1Z"/></svg>',
							description: "Rechtsbündig"
						}
					],
					defaultValue: "center",
					getter: Dashboard.defaultPropertyGetter("alignment"),
					setter: Dashboard.defaultPropertySetter("alignment")
				},
				{
					key: "verticalAlignment",
					group: "appearance",
					sortPrio: 3,
					name: "Vert. Ausrichtung",
					description: "Vertikale Ausrichtung des Texts im Objekt",
					type: "enum",
					options: [
						{
							value: "top",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M2,0l-0,6l12,0l0,-6l-12,0Z" fill="#fff"/><path d="M13,4l-10,0l0,1l10,0l0,-1Zm0,-3l-10,0l0,1l10,0l0,-1Z"/></svg>',
							description: "Oben"
						},
						{
							value: "middle",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M2,5l0,6l12,0l0,-6l-12,0Z" fill="#fff"/><path d="M13,9l-10,0l0,1l10,0l0,-1Zm0,-3l-10,0l0,1l10,0l0,-1Z"/></svg>',
							description: "Mitte"
						},
						{
							value: "bottom",
							imageSVG: '<svg viewBox="0 0 16 16"><path d="M2,10l0,6l12,0l0,-6l-12,0Z" fill="#fff"/><path d="M13,14l-10,0l0,1l10,0l0,-1Zm0,-3l-10,0l0,1l10,0l0,-1Z"/></svg>',
							description: "Unten"
						}
					],
					defaultValue: "middle",
					getter: Dashboard.defaultPropertyGetter("verticalAlignment"),
					setter: Dashboard.defaultPropertySetter("verticalAlignment")
				},

				// Content
				{
					key: "content",
					group: "content",
					sortPrio: 0,
					autofocus: true,
					name: "Text",
					description: "Dargestellter Text (kann Formatierungs-Markup enthalten)",
					type: "formatted-string",
					getter: Dashboard.defaultPropertyGetter("content"),
					setter: Dashboard.defaultPropertySetter("content")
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
			];
		}
	}
};

Dashboard.addPlugin(textDashboardPlugin);
