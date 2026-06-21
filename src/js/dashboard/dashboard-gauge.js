const itemType = "gauge";

let gaugeDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: false,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - options: The options to pass to the content implementation.
	// - sourceId: The data source, e.g. topic.
	// - valueKey: The name of the property in the data object that contains the value. Default: "value".
	// - _value: The value to pass to the content implementation.
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.style.overflow = "hidden";
		container.classList.add("no-frontfire");

		let title, gauge, gaugeOptions;

		const createItem = () => {
			const background = dashboard.setItemBackground(container, item, options);
			title = dashboard.addTitle(container, item, options);

			gaugeOptions = Object.assign({}, item.options);
			gaugeOptions.width = container.offsetWidth;
			gaugeOptions.height = container.offsetHeight - title.offsetHeight;
			if (gaugeOptions.padding === undefined)
				gaugeOptions.padding = background ? 6 : 0;
			gaugeOptions.dark = options.dark;
			item._gaugeOptions = gaugeOptions;
			dashboard.initItem(item);
			gauge = new Gauge(container, gaugeOptions, item._value);
			item._gauge = gauge;
		};
		createItem();

		item._setOptions = newOptions => {
			options = newOptions;
			const background = dashboard.setItemBackground(container, item, options);
			if (gaugeOptions.padding === undefined)
				gaugeOptions.padding = background ? 6 : 0;
			gaugeOptions.dark = options.dark;
			gauge.setOptions(gaugeOptions);
		};
		item._resize = () => {
			dashboard.updateTitle(title, item, options);
			const newWidth = container.offsetWidth;
			const newHeight = container.offsetHeight - title.offsetHeight;
			if (!dashboard.fontsLoaded() || newWidth !== gaugeOptions.width || newHeight !== gaugeOptions.height) {
				gaugeOptions.width = newWidth;
				gaugeOptions.height = newHeight;
				gauge.setOptions(gaugeOptions);
				gauge.redraw();
			}
		};
		item._update = () => {
			gauge.setValue(item._value);
		};
		item._redraw = () => {
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			gauge.remove();
			createItem();
		};
		item._clearData = () => {
			item._value = undefined;
			item._update();
		};
		item._remove = () => {
			gauge.remove();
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
					update: item._update,
					_item: item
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

Dashboard.addPlugin(gaugeDashboardPlugin);
