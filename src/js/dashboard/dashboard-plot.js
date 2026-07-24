const itemType = "plot";

let plotDashboardPlugin = {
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

		let title, plot, plotOptions;

		const applySourceIdResolver = resolver =>
			plot.setSourceIdResolver(resolver ? (sourceId, series) => resolver(sourceId, series, item) : undefined);

		const createItem = () => {
			const background = dashboard.setItemBackground(container, item, options);
			title = dashboard.addTitle(container, item, options);

			plotOptions = Object.assign({}, item.options);
			plotOptions.width = container.offsetWidth;
			plotOptions.height = container.offsetHeight - title.offsetHeight;
			if (plotOptions.padding === undefined)
				plotOptions.padding = background ? 6 : 0;
			plotOptions._axisBackground = item._effectiveBackground;
			plotOptions.currentTimeOverride = options.currentTimeOverride;
			// Disable time animation if there is no moving time, also because it's not suitable for
			// time jumps of a full plot width and that would interfere with data update at a time
			// jump.
			plotOptions.updateTimeAnimation = options.currentTimeOverride ? false : !!item.options?.updateTimeAnimation;
			plotOptions.dark = options.dark;
			item._plotOptions = plotOptions;
			dashboard.initItem(item);
			plot = new Plot(container, plotOptions);
			item._plot = plot;
			applySourceIdResolver(dashboard.getSourceIdResolver());
		};
		createItem();

		item._setOptions = newOptions => {
			options = newOptions;
			const background = dashboard.setItemBackground(container, item, options);
			if (plotOptions.padding === undefined)
				plotOptions.padding = background ? 6 : 0;
			plotOptions._axisBackground = item._effectiveBackground;
			plotOptions.currentTimeOverride = options.currentTimeOverride;
			plotOptions.updateTimeAnimation = options.currentTimeOverride ? false : !!item.options?.updateTimeAnimation;
			plotOptions.dark = options.dark;
			plot.setOptions(plotOptions);
		};

		item._resize = () => {
			dashboard.updateTitle(title, item, options);
			const newWidth = container.offsetWidth;
			const newHeight = container.offsetHeight - title.offsetHeight;
			if (!dashboard.fontsLoaded() || newWidth !== plotOptions.width || newHeight !== plotOptions.height) {
				plotOptions.width = newWidth;
				plotOptions.height = newHeight;
				plot.setOptions(plotOptions);
				plot.redraw();
			}
		};

		plot.dashboardLastRedrawTime = 0;
		// dashboardUpdatedTimes:
		// - null: no data recorded
		// - false: full plot update is due
		// - Map: contains details for each series in the keys:
		//   - false: full series update is due
		//   - Set: times in this series to update
		plot.dashboardUpdatedTimes = null;
		const doRedraw = () => {
			plot.dashboardLastRedrawTime = Date.now();
			plot.redraw(plot.dashboardUpdatedTimes || undefined);
			plot.dashboardUpdatedTimes = null;
		};

		// series: The series in the plot to update. If unset, the entire plot is redrawn.
		// updatedTimes: A Set that contains the times (as integer timestamp) of which the values
		//   should be updated. If unset, the entire series is updated.
		item._update = (series, updatedTimes) => {
			// Add to the updated times or request a full update if no update details were provided
			if (series && plot.dashboardUpdatedTimes !== false) {
				// Series was provided and no full update is due
				if (!plot.dashboardUpdatedTimes)
					plot.dashboardUpdatedTimes = new Map();
				let seriesTimes = plot.dashboardUpdatedTimes.get(series);
				if (seriesTimes !== false) {
					// No full series update is due
					if (updatedTimes) {
						// Remember provided times for update in this series
						if (!seriesTimes) {
							seriesTimes = new Set();
							plot.dashboardUpdatedTimes.set(series, seriesTimes);
						}
						updatedTimes.forEach(time => seriesTimes.add(time));
					}
					else {
						// No times provided, the entire series should be updated
						plot.dashboardUpdatedTimes.set(series, false);
					}
				}
			}

			// Redraw in 20 ms to collect more data updates, don't wait more than 500 ms
			if (plot.dashboardRedrawTimeout)
				clearTimeout(plot.dashboardRedrawTimeout);
			if (Date.now() - plot.dashboardLastRedrawTime > 500) {
				doRedraw();
			}
			else {
				plot.dashboardRedrawTimeout = setTimeout(doRedraw, 20);
			}
		};

		item._redraw = () => {
			if (plot.dashboardRedrawTimeout)
				clearTimeout(plot.dashboardRedrawTimeout);
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			plot.remove();
			createItem();
		};

		item._clearData = () => {
			for (let series of item.options.seriesList) {
				series._values = undefined;
			}
			item._update();
		};

		item._remove = () => {
			if (plot.dashboardRedrawTimeout)
				clearTimeout(plot.dashboardRedrawTimeout);
			plot.remove();
		};

		item._setSystemTimeOffset = offset => {
			plot.setSystemTimeOffset(offset);
		};

		item._setSourceIdResolver = applySourceIdResolver;

		dashboard.addDefaultEditModeBehavior(item, container);
	},

	// Gets the configured data sources for the item.
	getDataSources: item => {
		const dataSources = [];
		if (!item.hidden && item.options && item.options.seriesList && item._plot) {
			for (let series of item.options.seriesList) {
				if (series.sourceId) {
					let dataSource = series._dataSource;
					if (!dataSource)
						dataSource = series._dataSource = {
							getDataObject: () => series,
							useValueArray: true,
							update: updatedTimes => item._update(series, updatedTimes),
							getTimeRange: () => {
								let startTime = item._plot.getMinTime();
								let endTime = item._plot.getMaxTimeUnaligned();
								// Use unaligned end time to stay near the current time, which is
								// required to set the data subscription to open-end
								if (series.timeOffset) {
									const ti = new TimeInterval(item.options.timeSpanSeconds || 3600);
									startTime = ti.getOffsetUnaligned(startTime, -series.timeOffset, true);
									endTime = ti.getOffsetUnaligned(endTime, -series.timeOffset, true);
								}
								return [startTime, endTime];
							},
							getWidth: () => item._plot.getDataWidth()
						};
					dataSource.sourceId = series.sourceId;
					if (series.interval && series.bar && !series.inAxis)
						dataSource.interval = series.interval;
					else
						delete dataSource.interval;
					dataSource.startCount = 1;
					dataSource.endCount = 1;
					dataSource.resolution = series.resolution;
					dataSources.push(dataSource);
				}
			}
		}
		return dataSources;
	},

	// Pauses updating of the current time and sets it to the specified time.
	pauseUpdates: (item, time) => {
		if (item._plot) {
			item._currentTimeOverride = item._plotOptions.currentTimeOverride;
			item._plotOptions.currentTimeOverride = time;
			item._plot.setOptions(item._plotOptions);
		}
	},

	// Resumes updating of the current time.
	resumeUpdates: item => {
		if (item._plot) {
			item._plotOptions.currentTimeOverride = item._currentTimeOverride;
			delete item._currentTimeOverride;
			item._plot.setOptions(item._plotOptions);
			item._update && item._update();
		}
	},

	// The minimum width and height of new items.
	itemMinSize: [200, 200]
};

Dashboard.addPlugin(plotDashboardPlugin);
