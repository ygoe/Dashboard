const itemType = "symbol";

let symbolDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: false,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - href: The URL to link to.
	// - openNewTab: Indicates whether the link opens in a new tab/window. (Only with "href" key)
	// - options: The options to pass to the content implementation.
	// - sourceId: The data source, e.g. topic.
	// - valueKey: The name of the property in the data object that contains the value. Default: "value".
	// - _value: The value to pass to the content implementation.
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.style.overflow = "hidden";

		let title, symbol, symbolOptions;

		const createItem = () => {
			const background = dashboard.setItemBackground(container, item, options);
			let newContainer = container;
			let href = item.href;
			if (!href && item.hrefDashboard && dashboard.getDashboardUrlProvider())
				href = dashboard.getDashboardUrlProvider()(item.hrefDashboard);
			if (href) {
				container.style.display = "flex";
				container.style.flexDirection = "column";
				container.style.alignItems = "stretch";
				let a = document.createElement("a");
				a.classList.add("symbol-link");
				a.setAttribute("href", href);
				if (item.openNewTab)
					a.setAttribute("target", "_blank");
				container.appendChild(a);
				newContainer = a;
				dashboard.addLinkIcon(newContainer, getComputedStyle(a).color, item, options);
			}
			title = dashboard.addTitle(newContainer, item, options);

			symbolOptions = Object.assign({}, item.options);
			symbolOptions.width = container.offsetWidth;
			symbolOptions.height = container.offsetHeight - title.offsetHeight;
			symbolOptions.dark = options.dark;
			if (symbolOptions.padding === undefined)
				symbolOptions.padding = background ? 6 : 0;
			item._symbolOptions = symbolOptions;
			dashboard.initItem(item);
			symbol = new SymbolGraphic(newContainer, symbolOptions, item._value);
			item._symbol = symbol;
			item._anchor = symbol.getAnchor();
		};
		createItem();

		item._setOptions = newOptions => {
			options = newOptions;
			symbolOptions.dark = options.dark;
		};
		item._resize = () => {
			dashboard.updateTitle(title, item, options);
			const newWidth = container.offsetWidth;
			const newHeight = container.offsetHeight - title.offsetHeight;
			if (!dashboard.fontsLoaded() || newWidth !== symbolOptions.width || newHeight !== symbolOptions.height) {
				symbolOptions.width = newWidth;
				symbolOptions.height = newHeight;
				symbol.setOptions(symbolOptions);
				symbol.redraw();
				item._anchor = symbol.getAnchor();
			}
		};
		item._update = () => {
			symbol.setValue(item._value);
			symbol.redraw();
			item._anchor = symbol.getAnchor();
			if (item._mapMarker)
				item._mapMarker.setOffset(item._anchor.map(x => -x));   // mirror anchor to offset
		};
		item._redraw = () => {
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			symbol.remove();
			createItem();
			if (item._mapMarker)
				item._mapMarker.setOffset(item._anchor.map(x => -x));   // mirror anchor to offset
		};
		item._clearData = () => {
			item._value = undefined;
			item._update();
		};
		item._remove = () => {
			symbol.remove();
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	},

	// Gets the configured data sources for the item.
	getDataSources: item => {
		const dataSources = [];
		if (!item.hidden && item.sourceId) {
			let dataSource = item._dataSource;
			if (!dataSource)
				dataSource = item._dataSource = {
					getDataObject: () => item,
					useValueArray: false,
					update: item._update
				};
			dataSource.sourceId = item.sourceId;
			dataSource.startCount = 1;
			dataSource.valueKey = item.valueKey;
			dataSources.push(dataSource);
		}
		return dataSources;
	},

	// The minimum width and height of new items.
	itemMinSize: [100, 100]
};

Dashboard.addPlugin(symbolDashboardPlugin);
