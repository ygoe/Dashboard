const itemType = "piechart";

let pieChartDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: false,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - options: The options to pass to the content implementation (including the values to display).
	//   - values: An object with the following additional keys:
	//     - sourceId: The data source, e.g. topic.
	//     - valueKey: The name of the property in the data object that contains the value. Default: "value".
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.style.overflow = "hidden";
		container.classList.add("no-frontfire");

		let title, pieChart, pieChartOptions;

		const createItem = () => {
			const background = dashboard.setItemBackground(container, item, options);
			title = dashboard.addTitle(container, item, options);

			pieChartOptions = Object.assign({}, item.options);
			pieChartOptions.width = container.offsetWidth;
			pieChartOptions.height = container.offsetHeight - title.offsetHeight;
			if (pieChartOptions.padding === undefined)
				pieChartOptions.padding = background ? 6 : 0;
			pieChartOptions.dark = options.dark;
			item._pieChartOptions = pieChartOptions;
			dashboard.initItem(item);
			pieChart = new PieChart(container, pieChartOptions);
			item._pieChart = pieChart;
		};
		createItem();

		item._setOptions = newOptions => {
			options = newOptions;
			const background = dashboard.setItemBackground(container, item, options);
			if (pieChartOptions.padding === undefined)
				pieChartOptions.padding = background ? 6 : 0;
			pieChartOptions.dark = options.dark;
			pieChart.setOptions(pieChartOptions);
		};
		item._resize = () => {
			dashboard.updateTitle(title, item, options);
			const newWidth = container.offsetWidth;
			const newHeight = container.offsetHeight - title.offsetHeight;
			if (!dashboard.fontsLoaded() || newWidth !== pieChartOptions.width || newHeight !== pieChartOptions.height) {
				pieChartOptions.width = newWidth;
				pieChartOptions.height = newHeight;
				pieChart.setOptions(pieChartOptions);
				pieChart.redraw();
			}
		};
		pieChart.dashboardLastRedrawTime = 0;
		const doRedraw = () => {
			pieChart.dashboardLastRedrawTime = Date.now();
			pieChart.redraw();
		};
		item._update = () => {
			// Redraw in 250 ms to collect more data updates, don't wait more than 2 s
			if (pieChart.dashboardRedrawTimeout)
				clearTimeout(pieChart.dashboardRedrawTimeout);
			if (Date.now() - pieChart.dashboardLastRedrawTime > 2000) {
				doRedraw();
			}
			else {
				pieChart.dashboardRedrawTimeout = setTimeout(doRedraw, 250);
			}
		};
		item._redraw = () => {
			if (pieChart.dashboardRedrawTimeout)
				clearTimeout(pieChart.dashboardRedrawTimeout);
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			pieChart.remove();
			createItem();
		};
		item._clearData = () => {
			for (let value of item.options.values) {
				value._value = undefined;
			}
			item._update();
		};
		item._remove = () => {
			if (pieChart.dashboardRedrawTimeout)
				clearTimeout(pieChart.dashboardRedrawTimeout);
			pieChart.remove();
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	},

	// Gets the configured data sources for the item.
	getDataSources: item => {
		const dataSources = [];
		if (!item.hidden && item.options && item.options.values) {
			for (let value of item.options.values) {
				if (value.sourceId) {
					let dataSource = value._dataSource;
					if (!dataSource)
						dataSource = value._dataSource = {
							getDataObject: () => value,
							useValueArray: false,
							update: item._update
						};
					dataSource.sourceId = value.sourceId;
					dataSource.startCount = 1;
					dataSource.valueKey = value.valueKey;
					dataSources.push(dataSource);
				}
			}
		}
		return dataSources;
	},

	// The minimum width and height of new items.
	itemMinSize: [150, 150]
};

Dashboard.addPlugin(pieChartDashboardPlugin);
