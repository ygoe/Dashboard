const itemType = "heatmap";

let heatMapDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: false,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - options: The options to pass to the content implementation (including the values to display).
	//   - seriesList: An object with the following additional keys:
	//     - sourceId: The data source, e.g. topic.
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.style.overflow = "hidden";
		container.classList.add("no-frontfire");

		let title, heatMap, heatMapOptions;

		const createItem = () => {
			const background = dashboard.setItemBackground(container, item, options);
			title = dashboard.addTitle(container, item, options);

			// TODO: Add function to extract data to restore in a new options object
			const data = {};
			if (heatMapOptions) {
				data._values = heatMapOptions._values;
				data._shadowValues = heatMapOptions._shadowValues;
			}
			heatMapOptions = Object.assign({}, item.options, data);
			heatMapOptions.width = container.offsetWidth;
			heatMapOptions.height = container.offsetHeight - title.offsetHeight;
			if (heatMapOptions.padding === undefined)
				heatMapOptions.padding = background ? 6 : 0;
			heatMapOptions.currentTimeOverride = options.currentTimeOverride;
			heatMapOptions.dark = options.dark;
			item._heatMapOptions = heatMapOptions;
			dashboard.initItem(item);
			heatMap = new HeatMap(container, heatMapOptions);
			item._heatMap = heatMap;
		};
		createItem();

		item._setOptions = newOptions => {
			options = newOptions;
			const background = dashboard.setItemBackground(container, item, options);
			if (heatMapOptions.padding === undefined)
				heatMapOptions.padding = background ? 6 : 0;
			heatMapOptions.currentTimeOverride = options.currentTimeOverride;
			heatMapOptions.dark = options.dark;
			heatMap.setOptions(heatMapOptions);
		};
		item._resize = () => {
			dashboard.updateTitle(title, item, options);
			const newWidth = container.offsetWidth;
			const newHeight = container.offsetHeight - title.offsetHeight;
			if (!dashboard.fontsLoaded() || newWidth !== heatMapOptions.width || newHeight !== heatMapOptions.height) {
				heatMapOptions.width = newWidth;
				heatMapOptions.height = newHeight;
				heatMap.setOptions(heatMapOptions);
				heatMap.redraw();
			}
		};
		heatMap.dashboardLastRedrawTime = 0;
		const doRedraw = () => {
			heatMap.dashboardLastRedrawTime = Date.now();
			heatMap.redraw();
		};
		item._update = () => {
			// Redraw in 500 ms to collect more data updates, don't wait more than 2 s
			if (heatMap.dashboardRedrawTimeout)
				clearTimeout(heatMap.dashboardRedrawTimeout);
			if (Date.now() - heatMap.dashboardLastRedrawTime > 2000) {
				doRedraw();
			}
			else {
				heatMap.dashboardRedrawTimeout = setTimeout(doRedraw, 500);
			}
		};
		item._redraw = () => {
			if (heatMap.dashboardRedrawTimeout)
				clearTimeout(heatMap.dashboardRedrawTimeout);
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			heatMap.remove();
			createItem();
		};
		item._clearData = () => {
			for (let series of item.options.seriesList) {
				series._values = undefined;
			}
			item._update();
		};
		item._remove = () => {
			if (heatMap.dashboardRedrawTimeout)
				clearTimeout(heatMap.dashboardRedrawTimeout);
			heatMap.remove();
		};
		item._setSystemTimeOffset = offset => {
			heatMap.setSystemTimeOffset(offset);
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	},

	// Gets the configured data sources for the item.
	getDataSources: item => {
		const dataSources = [];
		if (!item.hidden && item.options && item.options.seriesList && item._heatMap) {
			for (let series of item.options.seriesList) {
				if (series.sourceId) {
					let dataSource = series._dataSource;
					if (!dataSource)
						dataSource = series._dataSource = {
							getDataObject: () => series,
							useValueArray: true,
							update: updatedTimes => item._update(series, updatedTimes),
							getTimeRange: () => [item._heatMap.getMinTime(), item._heatMap.getMaxTime()]
						};
					dataSource.sourceId = series.sourceId;
					dataSource.interval = item.options.seriesList.length > 1 ?
						item.options.rowInterval :
						item.options.columnInterval;
					dataSources.push(dataSource);
				}
			}
		}
		return dataSources;
	},

	// Pauses updating of the current time and sets it to the specified time.
	pauseUpdates: (item, time) => {
		if (item._heatMap) {
			item._currentTimeOverride = item._heatMapOptions.currentTimeOverride;
			item._heatMapOptions.currentTimeOverride = time;
			item._heatMap.setOptions(item._heatMapOptions);
		}
	},

	// Resumes updating of the current time.
	resumeUpdates: item => {
		if (item._heatMap) {
			item._heatMapOptions.currentTimeOverride = item._currentTimeOverride;
			delete item._currentTimeOverride;
			item._heatMap.setOptions(item._heatMapOptions);
			item._update && item._update();
		}
	},

	// The minimum width and height of new items.
	itemMinSize: [200, 200]
};

Dashboard.addPlugin(heatMapDashboardPlugin);
