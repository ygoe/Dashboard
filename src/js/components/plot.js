// Publish functions
window.Plot = Plot;

let nextPlotNum = 1;

// Creates a new plot element inside the container.
//
// container: The HTML element.
// options: Object with the following keys:
// - width: The width of the plot element in pixels.
// - height: The height of the plot element in pixels.
// - hideCursor: Indicates that the value cursor when hovering the plot data area is hidden. Default: false.
// - padding: The padding around the outside borders in pixels. Default: 0.
// - fontFamily: The font family. Default: Body font family.
// - fontSize: The font size relative to the body font. Default: 1.
// - timeSpanSeconds: The displayed time in seconds. Integral multiples of 30 days are treated as months.
// - alignTimeSpan: Indicates whether the time span is aligned at full intervals.
// - currentTimeOverride: If set, overrides the current time and disables automatic time updates.
// - minValue: If set, the minimum value of the value axis; otherwise automatic scaling is used.
// - maxValue: If set, the maximum value of the value axis; otherwise automatic scaling is used.
// - minValueRange: If set, the minimum range of the value axis.
// - minValueRangePercent: If set, the minimum range of the value axis, in percent.
// - minValue2: If set, the minimum value of the secondary value axis; otherwise automatic scaling is used.
// - maxValue2: If set, the maximum value of the secondary value axis; otherwise automatic scaling is used.
// - minValueRange2: If set, the minimum range of the secondary value axis.
// - minValueRangePercent2: If set, the minimum range of the secondary value axis, in percent.
// - baseValue: The base value for filled lines or bar series. Default: 0.
// - baseValue2: The base value for filled lines or bar series on the secondary value axis. Default: 0.
// - autoScaleToBaseValue: If set, automatic scaling will include the set base value for bar series.
// - autoScaleToBaseValue2: If set, automatic scaling will include the set base value for bar series on the secondary value axis.
// - syncBase: Keeps the base values of primary and secondary axis on the same level. Default: false.
// - copyAxis: Indicates whether the secondary value axis is a copy of the primary axis.
// - copyAxisMinWidth: Minimum width to show the duplicated Y axis (see copyAxis). Default: 0.
// - hideAxes: Indicates that no axes or grids are displayed.
// - hideLabels: Indicates that no labels are displayed.
// - unit: The unit label of the value axis.
// - unit2: The unit label of the secondary value axis.
// - fixUnit: Indicates whether no adaptive unit scaling should be used on the primary value axis.
// - fixUnit2: Indicates whether no adaptive unit scaling should be used on the secondary value axis.
// - valueDecimals: The minimum number of decimals to show for numeric values. Default: 0.
// - valueDecimals2: The minimum number of decimals to show for numeric values of the secondary axis. Default: 0.
// - logBase: The logarithmic base of the primary value axis.
// - logBase2: The logarithmic base of the secondary value axis.
// - powExp: The exponent of the powered scale of the primary value axis.
// - powExp2: The exponent of the powered scale of the secondary value axis.
// - timeStopsFactor: Adjusts the number of stops displayed on the time axis.
// - stackSeries: Stack all line areas or bars above each other.
// - overlapBars: Overlap all bars and draw them over each other instead of side by side.
// - axisLine: Indicates whether axis lines are displayed. Default: false.
// - axisTickLength: The length of axis tick lines in pixels. Default: 0.
// - axisTickSpacing: The space between axis tick lines and label texts in pixels. Default: 6.
// - dataBackground: The background of the plot data area.
// - grid0Intensity: The intensity of important grid lines, from 0 (invisible) to 1 (maximum contrast). Default: 0.28.
// - grid1Intensity: The intensity of normal grid lines. Default: 0.12.
// - grid2Intensity: The intensity of sub-grid lines. No label texts are displayed for these. Default: 0.04.
// - axisColor: The color of the time and value axis.
// - axisColor2: The color of the secondary value axis.
// - labelColor: The color of the labels.
// - dark: Indicates whether the dark theme is used.
// - updateTimeAnimation: Animates the displayed time span as time moves or a new bar interval starts. Default: true.
// - markers: Array with all markers to draw. Each marker is an object with the following keys:
//   - type: The type of marker. Supported values: "line", "rect".
//   - minTime: The time position of lines and the start time of rectangles, if set. Supports numbers (seconds relative to the end) or absolute strings for Date.parse() or Date objects.
//   - maxTime: The end time of rectangles, if set. Supports numbers (seconds relative to the end) or absolute strings for Date.parse() or Date objects.
//   - minValue: The value position of lines and the lower value of rectangles, if set.
//   - maxValue: The upper value of rectangles, if set.
//   - color: The color of the marker.
//   - opacity: The opacity of the marker. Default: 0.15 (rect), 1 (line).
//   - lineWidth: The line width in pixels.
//   - dashArray: A space-separated list of lengths of dashes and gaps used to paint the line.
//   - secondary: Indicates whether the marker uses the secondary value axis.
// - _addMarkers: Array with additional application-provided markers to draw. Same structure as markers, but these are not persisted and invisible to the editor.
// - seriesList: Array with all series to draw. Each series is an object with the following keys:
//   - label: The series title shown in the top row.
//   - color: The line/bar color of the series.
//   - lineColor: The line color of the bars.
//   - negativeColor: The line/bar color of the series for areas below the base value.
//   - opacity: The opacity of the line or bar of the series. Default: 1.
//   - fillOpacity: The opacity of the fill area. Default: 1 for stacked lines, otherwise 0.3 times the opacity.
//   - filled: Indicates whether the area of the series is filled with color.
//   - lineType: The line type. Supported values: "step", "smooth". Default: linear.
//   - lineWidth: The line width in pixels. Default: 1.5 for lines, 0 for bars.
//   - dashArray: A space-separated list of lengths of dashes and gaps used to paint the line.
//   - bar: Indicates whether the series is displayed with bars instead of a line.
//   - minBarLength: The minimum width of a bar to keep it visible, in pixels.
//   - inAxis: Indicates whether the value is displayed in the axis instead of the plot area.
//   - secondary: Indicates whether the series uses the secondary value axis.
//   - hidden: Indicates whether the series is initially hidden.
//   - timeOffset: The number of total plot time spans to offset the data from this series by. Default: 0.
//   - ignoreForScaling: Don't consider the series for auto scaling. Its data might be out of scale and not visible.
//   - doNotStack: Indicates that the series should not be stacked, even if stackSeries is enabled. Default: false.
//   - mirror: Indicates that the values are drawn mirrored over the X axis (negated). Labels and cursor still show the data values. Mirrored series are stacked separately from other series. Default: false.
//   - valueKey: The name of the property in the data object that contains the value. Default: "value".
//   - minValueKey: The name of the property in the data object that contains the min value. Default: "min".
//   - maxValueKey: The name of the property in the data object that contains the max value. Default: "max".
//   - baseValueKey: The name of the property in the data object that contains the bar base value, instead of the baseValue/baseValue2 option. Default: "base".
//   - symbol: Indicates whether a symbol is displayed for each point value. Default: false.
//   - symbolSize: The size of the symbol, relative to the line width. Default: 2.
//   - symbolFilled: Indicates whether the symbol shape is filled or outlined. Default: false.
//   - _values: Array of data points to draw. Each point is an object with the following keys:
//     - time: A Date object representing the point time.
//     - value: The main value at that time. Can be renamed with valueKey in the series.
//     - min: The minimum value at that time. Optional, defaults to value. Can be renamed with minValueKey in the series.
//     - max: The maximum value at that time. Optional, defaults to value. Can be renamed with maxValueKey in the series.
//     - base: The base value of the bar at that time. Optional, defaults to the plot base value. Can be renamed with baseValueKey in the series.
//   - interval: Regular point interval in seconds, if known.
// - addSeriesCallback: A function that is called when the user clicks on the "add series" button.
// - changeSeriesCallback: A function that is called when the user clicks on a series label.
// - toggleSeriesCallback: A function that is called when the user toggles a series visibility.
function Plot(container, options) {
	// Allow calling without "new" keyword
	if (!(this instanceof Plot))
		return new Plot(container, options);


	// ==================== Private fields ====================

	let plotNum = nextPlotNum++;
	let svg = {};
	let width, height;
	let hideCursor, pointerXPending, pointerX, pointerValue, pointerValue2;
	let padding = 0, innerPadding = 6;
	let fontFamily, fontSize;
	let timeSpanSeconds, timeSpanMonths, timeSpanInterval, alignTimeSpan;
	let extraMaxTimeSeconds;
	let currentTimeOverride;
	let useMonthInterval;
	let unit, displayUnit, fixUnit;
	let unit2, displayUnit2, fixUnit2;
	let formatValueForAxis, formatValueForAxis2;
	let formatValueForCursor, formatValueForCursor2;
	let valueDecimals, valueDecimals2;
	let minTime, maxTime, minValue, maxValue, minValue2, maxValue2;
	let logBase, logBase2;
	let powExp = 1, powExp2 = 1;
	let maxTimeUnaligned;
	let currentMonth;
	let setMinValue, setMaxValue, minValueRange, minValueRangePercent;
	let setMinValue2, setMaxValue2, minValueRange2, minValueRangePercent2;
	let baseValue, baseValue2, syncBase;
	let autoScaleToBaseValue, autoScaleToBaseValue2;
	let copyAxis, copyAxisMinWidth, copyAxisEffective;
	let hideAxes, hideLabels;
	let cursorTimeFormat;
	let timeGrid = [], valueGrid = [], valueGrid2 = [];
	let headerHeight, timeAxisHeight, valueAxisWidth, valueAxisWidth2, dataWidth, dataHeight;
	let updateTimeout, updateTimeAnimation, useUpdateTimeAnimation;
	let timeStopsFactor;
	let barSeriesWithMinMaxValues, stackSeries, overlapBars;
	let axisLine, axisTickLength, axisTickSpacing;
	let darkTheme;
	let dataBackground;
	let grid0Color, grid1Color, grid2Color;
	let axisColor, axisColor2;
	let labelColor;
	let markers, addMarkers;
	let seriesList = [];
	let addSeriesCallback, changeSeriesCallback, toggleSeriesCallback;
	let lineCount, lineCountPrimary, lineCountSecondary, barCount;
	let primaryAxisUsed, secondaryAxisUsed;
	let barInterval, barTimeInterval;
	let dataClipId;
	let redrawLock = false, redrawPending = false;
	let printMql = window.matchMedia("print");
	let isPrinting;
	let systemTimeOffset = 0;
	const labelHPadding = 2;
	let lastDrawnBars = new Map();
	let hoveredSeriesLabel, lockHoveredSeries, hoveredSeriesTimeout;
	let pointerSeriesLabel;
	let seriesLabelPositions = new Map();
	let sourceIdResolver;


	// ==================== Object methods ====================

	// Sets new options.
	this.setOptions = newOptions => {
		applyOptions(newOptions);
	};

	// Redraws the plot with the current options and data.
	this.redraw = redraw;

	// Completely removes the plot from the container.
	this.remove = () => {
		GraphicTools.removePointerHandler(onPointerChanged);
		clearTimeout(updateTimeout);
		clearTimeout(hoveredSeriesTimeout);
		updateTimeAnimation && updateTimeAnimation.cancel();
		while (container.firstChild) {
			container.removeChild(container.lastChild);
		}
	};

	// Gets the current start time of the plot time range.
	this.getMinTime = () => minTime;

	// Gets the current end time of the plot time range.
	this.getMaxTime = () => maxTime;

	// Gets the current end time of the plot time range, without time axis alignments for bar charts.
	this.getMaxTimeUnaligned = () => maxTimeUnaligned;

	// Sets the difference of the system time to the server-synchronized time, in milliseconds.
	this.setSystemTimeOffset = offset => {
		systemTimeOffset = checkNumber(offset, 0);
		updateTime();
	};

	// Converts any time specification accepted for markers into a Date object.
	this.convertTime = time => {
		if (isNumber(time)) {
			if (timeSpanMonths > 0)
				time = timeMonthsToMs(timeMillisecondsToMonths(maxTime) - time / (30 * 86400));
			else
				time = new Date(maxTime.getTime() - time * 1000);
		}
		else {
			if (typeof time === "string")
				time = new Date(Date.parse(time));
		}
		return time;
	};

	// resolver(sourceId, series) returns the legend tooltip source text; nullish keeps the sourceId
	this.setSourceIdResolver = resolver => sourceIdResolver = resolver;

	this.getSourceIdResolver = () => sourceIdResolver;

	// Gets the current width of the data area, in pixels.
	this.getDataWidth = () => dataWidth;

	// Gets the current width of the data area, in pixels.
	this.getDataHeight = () => dataHeight;


	// ==================== Initialization ====================

	applyOptions(options, true);

	// Initially set current time and draw everything, repeats regularly
	updateTime();

	GraphicTools.addPointerHandler(onPointerChanged);


	// ==================== Private functions ====================

	function applyOptions(options, isInitialization) {
		darkTheme = !!options.dark;   // Set before selecting any color
		width = checkPositiveNumber(options.width, 800);
		height = checkPositiveNumber(options.height, 400);
		hideCursor = !!options.hideCursor;
		padding = checkPositiveNumberOrZero(options.padding, 0);
		fontFamily = options.fontFamily || "";   // Use default page style
		fontSize = checkPositiveNumberOrZero(options.fontSize, 0);   // Use default page style
		if (!fontFamily)
			fontFamily = getComputedStyle(document.body)["font-family"];
		fontSize = (fontSize || 1) * +getComputedStyle(document.body)["font-size"].replace("px", "");
		let timeSpanChanged =
			options.timeSpanSeconds !== timeSpanSeconds ||
			!!options.alignTimeSpan !== alignTimeSpan ||
			options.currentTimeOverride !== currentTimeOverride;   // mostly true if any Date is set
		timeSpanSeconds = checkPositiveNumber(options.timeSpanSeconds, 3600);
		// Treat each 30 days as months
		timeSpanMonths = timeSpanSeconds / (30 * 86400);
		if (!Number.isInteger(timeSpanMonths))
			timeSpanMonths = 0;
		alignTimeSpan = !!options.alignTimeSpan;
		currentTimeOverride = options.currentTimeOverride;
		setMinValue = checkNumber(options.minValue);
		setMaxValue = checkNumber(options.maxValue);
		minValueRange = checkPositiveNumber(options.minValueRange);
		minValueRangePercent = checkPositiveNumber(options.minValueRangePercent);
		setMinValue2 = checkNumber(options.minValue2);
		setMaxValue2 = checkNumber(options.maxValue2);
		minValueRange2 = checkPositiveNumber(options.minValueRange2);
		minValueRangePercent2 = checkPositiveNumber(options.minValueRangePercent2);
		logBase = checkPositiveNumber(options.logBase);
		logBase2 = checkPositiveNumber(options.logBase2);
		powExp = checkPositiveNumber(options.powExp, 1);
		powExp2 = checkPositiveNumber(options.powExp2, 1);
		baseValue = checkNumber(options.baseValue, 0);
		baseValue2 = checkNumber(options.baseValue2, 0);
		autoScaleToBaseValue = !!options.autoScaleToBaseValue;
		autoScaleToBaseValue2 = !!options.autoScaleToBaseValue2;
		syncBase = !!options.syncBase;
		copyAxis = !!options.copyAxis;
		copyAxisMinWidth = checkPositiveNumber(options.copyAxisMinWidth, 0);
		hideAxes = !!options.hideAxes;
		hideLabels = !!options.hideLabels;
		unit = options.unit;
		unit2 = options.unit2;
		fixUnit = !!options.fixUnit;
		fixUnit2 = !!options.fixUnit2;
		valueDecimals = options.valueDecimals;
		valueDecimals2 = options.valueDecimals2;

		timeStopsFactor = checkPositiveNumber(options.timeStopsFactor, 1);
		if (timeStopsFactor === 0)
			timeStopsFactor = 1;
		stackSeries = !!options.stackSeries;
		overlapBars = !!options.overlapBars;
		axisLine = !!options.axisLine;
		axisTickLength = checkPositiveNumberOrZero(options.axisTickLength, 0);
		axisTickSpacing = checkPositiveNumberOrZero(options.axisTickSpacing, 6);
		dataBackground = selectBackgroundColor(options.dataBackground) || selectBackgroundColor("white;#202020");
		grid0Color = GraphicTools.getInverseColor(dataBackground, options.grid0Intensity ?? 0.28);
		grid1Color = GraphicTools.getInverseColor(dataBackground, options.grid1Intensity ?? 0.12);
		grid2Color = GraphicTools.getInverseColor(dataBackground, options.grid2Intensity ?? 0.04);
		axisColor = selectColor(options.axisColor) || selectColor("black;white");
		axisColor2 = selectColor(options.axisColor2) || axisColor;
		labelColor = selectColor(options.labelColor) || selectColor("black;white");
		useUpdateTimeAnimation = options.updateTimeAnimation ?? true;
		markers = options.markers;
		addMarkers = options._addMarkers;
		seriesList = options.seriesList || [];

		addSeriesCallback = options.addSeriesCallback;
		changeSeriesCallback = options.changeSeriesCallback;
		toggleSeriesCallback = options.toggleSeriesCallback;

		if (timeSpanChanged && !isInitialization)
			updateTime();
	}

	function selectColor(colorSpec) {
		return GraphicTools.selectColor(colorSpec, "f", darkTheme);
	}

	function selectBackgroundColor(colorSpec) {
		return GraphicTools.selectColor(colorSpec, "b", darkTheme);
	}

	// Returns the visible background behind the plot, on which the axis labels are drawn.
	// Resolved at each draw because a theme change can still be transitioning while options are
	// applied or the plot is redrawn
	function getAxisBackground() {
		return GraphicTools.getElementBackgroundColor(container) || dataBackground;
	}

	function onPointerChanged() {
		updatePointerState();
		updateCursor();
	}

	// Returns the last known pointer position relative to the top left corner of the data area, in
	// plot coordinates, or undefined if the pointer is not over the plot.
	function getPointerPlotPoint() {
		let point = GraphicTools.getElementPointerPosition(svg.svg);
		if (!point)
			return;
		return [
			point[0] - (padding + valueAxisWidth),
			point[1] - (padding + headerHeight)
		];
	}

	// Returns the legend entry at the specified data area position, if any.
	function getSeriesLabelAtPoint(point) {
		if (hideLabels)
			return;
		// Convert into the coordinates of the labels group (see drawLabels)
		let x = point[0] - labelHPadding;
		let y = point[1] + headerHeight;
		for (let [series, pos] of seriesLabelPositions) {
			if (x >= pos.hoverX && x < pos.hoverX + pos.hoverWidth &&
				y >= pos.hoverY && y < pos.hoverY + pos.hoverHeight)
				return series;
		}
	}

	// Sets the legend entry that the pointer is currently over and starts or ends its highlighting.
	function setPointerSeriesLabel(series) {
		if (series === pointerSeriesLabel)
			return;
		if (pointerSeriesLabel) {
			lockHoveredSeries = false;
			highlightSeries(null);
		}
		pointerSeriesLabel = series;
		if (series && !lockHoveredSeries)
			highlightSeries(series);
	}

	// Updates the cursor position and the hovered legend entry from the last known pointer position.
	// Called on every draw because the drawn elements the pointer is over are replaced there, and
	// whenever the pointer or the plot itself has moved.
	function updatePointerState() {
		let point = getPointerPlotPoint();

		if (!hideCursor) {
			if (point && point[0] >= 0 && point[0] < dataWidth && point[1] >= 0) {
				let [x, y] = point;
				// For touch input, only show the cursor after some horizontal movement. Vertical
				// movement for page scrolling should not activate the cursor, it would be
				// deactivated shortly afterwards anyway as the page scrolling starts.
				if (GraphicTools.getPointerType() === "touch" && !pointerX) {
					if (!pointerXPending)
						pointerXPending = x;
					else if (Math.abs(x - pointerXPending) >= 3)
						pointerX = x;
				}
				else {
					pointerX = x;
				}
				pointerValue = getValue(y);
				pointerValue2 = secondaryAxisUsed ? getValue(y, true) : undefined;
			}
			else {
				pointerX = pointerXPending = pointerValue = pointerValue2 = undefined;
			}
		}

		setPointerSeriesLabel(point && getSeriesLabelAtPoint(point));
	}

	// seriesUpdatedTimes: A Map that contains pairs of series and times to redraw. If unset, the
	//   entire plot is redrawn.
	//   - series (key): The entry from the seriesList array.
	//   - times (value): A Set that contains the times (as integer timestamp) of which the values
	//       should be updated. If false, the entire series is updated.
	function redraw(seriesUpdatedTimes) {
		if (redrawLock) {
			redrawPending = true;
			return;
		}
		redrawPending = false;

		// Dump seriesUpdatedTimes for debugging:
		//if (seriesUpdatedTimes) {
		//	seriesUpdatedTimes.forEach((times, series) => {
		//		if (times) {
		//			// Update specific data times
		//			times.forEach(time => console.log("update", series.sourceId, time.toISOString()));
		//		}
		//		else {
		//			// Update entire series
		//			console.log("update", series.sourceId);
		//		}
		//	});
		//}
		//else {
		//	console.log("update");
		//}

		isPrinting = printMql.matches;

		countLinesAndBars();
		primaryAxisUsed = seriesList.filter(s => !s.hidden && !s.secondary).length > 0;
		secondaryAxisUsed = seriesList.filter(s => !s.hidden && s.secondary).length > 0;

		copyAxisEffective = copyAxis;
		if (width < copyAxisMinWidth)
			copyAxisEffective = false;

		let scaleChanged = autoScale();

		let haveValues = false;
		if (addSeriesCallback) {
			for (let series of seriesList) {
				if (series._values && series._values.length > 0) {
					haveValues = true;
					break;
				}
			}
		}
		if (haveValues || !addSeriesCallback) {
			if (!scaleChanged && seriesUpdatedTimes && svg.data && (!stackSeries || barCount === 0)) {
				drawLabels();   // might indicate too much data for a series
				seriesUpdatedTimes.forEach((times, series) => {
					if (series.hidden)
						return;

					//let lastBar;
					//if (times) {
					//	// Update specific data times
					//	lastBar = lastDrawnBars.get(series);
					//	if (lastBar && !times.has(lastBar.time.getTime()) || times.size !== 1)
					//		lastBar = null;   // Need to update something else
					//}
					//
					//if (lastBar) {
					//	// TODO
					//	drawSeries(series, times);
					//}
					//else {
					//	// Update entire series
					//	drawSeries(series);
					//}

					drawSeries(series, times);
				});

				svg.inAxisData?.remove();
				svg.inAxisData2?.remove();
				if (primaryAxisUsed)
					drawInAxisData(false);
				if (secondaryAxisUsed || copyAxisEffective && primaryAxisUsed)
					drawInAxisData(true);
				updateAccessibleName();
				updatePointerState();
				updateCursor();
				updateSeriesTooltip();
				return;
			}

			recreateSvg();

			updateValueGrid();
			updateLabels();
			updateTimeGrid();

			svg.dataBackground = SVG.create("rect", svg.svg, null, {
				"class": "layer-data-background",
				"x": padding + valueAxisWidth,
				"y": padding + headerHeight,
				"width": dataWidth,
				"height": dataHeight,
				"fill": dataBackground
			});

			if (!hideCursor)
				svg.svg.style.touchAction = "pan-y";

			// Add data clipping (will be translated into data rectangle)
			dataClipId = "plot-" + plotNum + "-data-clip";
			svg.dataClip = SVG.create("clipPath", svg.defs, null, {
				"id": dataClipId
			});
			SVG.create("rect", svg.dataClip, null, {
				"x": 0,
				"y": 0,
				"width": dataWidth,
				"height": dataHeight
			});

			// Level 1: subgrid
			if (!isPrinting) {
				drawValueGrid(1);
				drawTimeGrid(1);
			}
			// Level 2: normal grid with labels
			drawValueGrid(2);
			drawTimeGrid(2);
			// Level 3: major lines with labels
			drawValueGrid(3);
			drawTimeGrid(3);

			if (primaryAxisUsed) {
				drawValueAxis(false);
				drawInAxisData(false);
			}
			if (secondaryAxisUsed || copyAxisEffective && primaryAxisUsed) {
				drawValueAxis(true);
				drawInAxisData(true);
			}
			drawTimeAxis();
			drawMarkers();

			drawLabels();
			drawData();

			updateAccessibleName();
			updatePointerState();
			updateCursor();
			updateSeriesTooltip();
		}
		else if (addSeriesCallback) {
			recreateSvg();

			// Add button
			let addButtonWidth = Math.min(100, Math.trunc(width / 2));
			const addButtonHeight = 50;
			let addButton = SVG.create("rect", svg.svg, null, {
				"x": Math.trunc(width / 2) - addButtonWidth / 2 - 0.5,
				"y": Math.trunc(height / 2) - addButtonHeight / 2 - 0.5,
				"width": addButtonWidth,
				"height": addButtonHeight,
				"stroke": "#000000",
				"opacity": 0.33,
				"fill": "transparent",
				"style": "cursor: pointer;"
			});
			addButton.addEventListener("click", e => addSeriesCallback && addSeriesCallback());
			addButton.addEventListener("mouseover", e => SVG.setAttribute(addButton, "opacity", 0.67));
			addButton.addEventListener("mouseout", e => SVG.setAttribute(addButton, "opacity", 0.33));
			let addButtonText = SVG.create("text", svg.svg, null, {
				"x": Math.trunc(width / 2) - 0.5,
				"y": Math.trunc(height / 2) + fontSize * 0.33,
				"dominant-baseline": "middle",
				"text-anchor": "middle",
				"fill": "black",
				"font-family": fontFamily,
				"font-weight": "bold",
				"font-size": fontSize * 2 + "px",
				"style": "pointer-events: none;"
			});
			addButtonText.textContent = "+";

			// Neither a cursor nor a legend is drawn in this state
			seriesLabelPositions.clear();
			updatePointerState();
		}
	}

	// Names the plot by the last visible value of each series, as text for what the lines show.
	function updateAccessibleName() {
		let name = seriesList
			.filter(series => !series.hidden)
			.map(series => {
				let text = GraphicTools.getValueLabel(
					getLastVisibleValue(series),
					series.secondary ? unit2 : unit);
				let label = resolveLabelText(series);
				return label ? label + ": " + text : text;
			})
			.join(", ");
		SVG.setAccessibleName(svg.svg, name);
	}

	function getLastVisibleValue(series) {
		let valueKey = series.valueKey ?? "value";
		return series._values?.findLast(point => {
			let time = getOffsetPointTime(series, point.time);
			return time && time >= minTime && time <= maxTime && isNumber(point[valueKey]);
		})?.[valueKey];
	}

	function setRedrawLock(lock) {
		if (lock && !redrawLock) {
			redrawLock = true;
		}
		else if (!lock && redrawLock) {
			redrawLock = false;
			if (redrawPending)
				redraw();
		}
	}

	function recreateSvg() {
		if (svg.svg)
			svg.svg.remove();
		for (let key in svg) {
			delete svg[key];
		}

		svg.svg = SVG.create("svg", container, null, {
			"width": width + "px",
			"height": height + "px",
			"style": "display: block; -webkit-user-select: none; user-select: none;"
		});
		svg.svg.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
		svg.defs = SVG.create("defs", svg.svg);

		//svg.background = SVG.create("rect", svg.svg, null, {
		//	"x": 0,
		//	"y": 0,
		//	"width": width,
		//	"height": height,
		//	"fill": "#f0f0f0"
		//});
	}

	function countLinesAndBars() {
		lineCount = lineCountPrimary = lineCountSecondary = 0;
		barCount = 0;
		seriesList.forEach(s => {
			if (!s.hidden && !s.inAxis) {
				if (s.bar) {
					barCount++;
				}
				else {
					lineCount++;
					if (s.secondary)
						lineCountSecondary++;
					else
						lineCountPrimary++;
				}
			}
		});
		if (barCount > 1) {
			if (stackSeries) {
				barCount = 1 + seriesList.filter(s => s.bar && !s.hidden && s.doNotStack).length;
			}
			if (overlapBars) {
				barCount = 1;
			}
		}
	}

	function updateTime() {
		countLinesAndBars();

		clearTimeout(updateTimeout);
		updateTimeAnimation && updateTimeAnimation.cancel();

		let haveStepLine = seriesList.some(s => !s.hidden && !s.bar && !s.inAxis && s.lineType === "step");
		let now = currentTimeOverride ? currentTimeOverride : new Date(Date.now() - systemTimeOffset);
		let useTimer = !currentTimeOverride ||
			currentTimeOverride > new Date() && haveStepLine;

		// Use month interval if all visible series have an interval of full months
		useMonthInterval = seriesList.some(s => !s.hidden) && seriesList.every(s => s.hidden || Number.isInteger(s.interval / (30 * 86400)));

		timeSpanInterval = new TimeInterval(timeSpanSeconds);

		let nextTime;
		if (alignTimeSpan) {
			nextTime = now;
			// Only find the end of the interval if the current time is within an interval
			if (!timeSpanInterval.isOffset(now, 0))
				nextTime = timeSpanInterval.getOffset(now, 1);
			maxTimeUnaligned = nextTime;
		}
		else {
			maxTimeUnaligned = now;
		}
		//console.log("set maxTimeUnaligned =", maxTimeUnaligned, container);

		// Remember the shortest interval of all visible bar series
		let visibleBarSeriesIntervals = seriesList.filter(s => !s.hidden && s.bar && !s.inAxis && s.interval > 0).map(s => s.interval);
		//console.log("visibleBarSeriesIntervals:", visibleBarSeriesIntervals, seriesList);
		if (visibleBarSeriesIntervals.length > 0)
			barInterval = Math.min(...visibleBarSeriesIntervals);
		else
			barInterval = 0;
		barTimeInterval = new TimeInterval(barInterval);
		// TODO: Try to use the greatest common divisor instead of the minimum to handle non-aligning intervals

		if (lineCount > 0 || barCount === 0) {
			let newMaxTime;
			let msPerPx = Math.round(timeSpanSeconds * 1000 / (dataWidth || width));
			if (!alignTimeSpan) {
				//newMaxTime = now;
				newMaxTime = new Date(now.getTime() + msPerPx);
			}
			else if (timeSpanMonths === 1 && seriesList.filter(s => !s.hidden && s.timeOffset).length > 0) {
				// Set maxTime after the virtual 31st of the current month to keep data of previous (longer) months visible
				let currentMonthDays = daysInMonth(nextTime.getFullYear(), nextTime.getMonth() - 1);
				newMaxTime = new Date(nextTime.getFullYear(), nextTime.getMonth(), nextTime.getDate() + (31 - currentMonthDays));
				extraMaxTimeSeconds = (newMaxTime.getTime() - nextTime.getTime()) / 1000;
			}
			else {
				newMaxTime = nextTime;
			}

			// Only animate if the movement is more than 5 pixels
			// and if it doesn't happen too often (for a very short display timespan)
			if (maxTime &&
				Math.abs(newMaxTime.getTime() - maxTime.getTime()) > msPerPx * 5 &&
				(msPerPx >= 100 || alignTimeSpan) &&
				useUpdateTimeAnimation) {
				updateTimeAnimation = GraphicTools.animate(maxTime.getTime(), newMaxTime.getTime(), v => { maxTime = new Date(v); redraw(); });
			}
			else {
				maxTime = newMaxTime;
				redraw();
			}

			if (useTimer && (!alignTimeSpan || haveStepLine)) {
				// Update after exactly 1 pixel on the screen has passed to avoid different rounding
				// errors for each grid line and the data points
				msPerPx = Math.round(timeSpanSeconds * 1000 / (dataWidth || width) / devicePixelRatio);
				if (!isNaN(msPerPx)) {
					if (msPerPx < 150)
						msPerPx = 150;   // 100 ms will be added anyway
					nextTime = new Date(now.getTime() + msPerPx);
				}
			}
		}
		else {
			// Update after the next interval's bars should become visible
			if (!alignTimeSpan)
				nextTime = barTimeInterval.getOffset(now, 1);

			// Snap between bar intervals to keep the right-most bars completely visible
			let newMaxTime;
			if (useMonthInterval) {
				newMaxTime = timeMonthsToMs(timeMillisecondsToMonths(nextTime) - 0.5 * barInterval / (30 * 86400));
			}
			else {
				let myNextTime = nextTime;
				if (alignTimeSpan && timeSpanMonths === 1 && seriesList.filter(s => !s.hidden && s.timeOffset).length > 0) {
					// Set maxTime after the virtual 31st of the current month to keep data of previous (longer) months visible
					let currentMonthDays = daysInMonth(nextTime.getFullYear(), nextTime.getMonth() - 1);
					myNextTime = new Date(nextTime.getFullYear(), nextTime.getMonth(), nextTime.getDate() + (31 - currentMonthDays));
					extraMaxTimeSeconds = (myNextTime.getTime() - nextTime.getTime()) / 1000;
				}
				newMaxTime = new Date(myNextTime.getTime() - 0.5 * barInterval * 1000);
			}

			if (maxTime && newMaxTime.getTime() !== maxTime.getTime() && useUpdateTimeAnimation) {
				updateTimeAnimation = GraphicTools.animate(maxTime.getTime(), newMaxTime.getTime(), v => { maxTime = new Date(v); redraw(); });
			}
			else {
				maxTime = newMaxTime;
				redraw();
			}
		}
		//console.log("barInterval:", barInterval, "nextTime:", nextTime.toLocaleString(), "maxTime:", maxTime.toLocaleString());

		if (useTimer && nextTime) {
			let ms = nextTime.getTime() - now.getTime() + 100;   // add safety margin into next interval
			if (ms > 0x7fffffff)
				ms = 0x7fffffff;   // timeouts cause trouble above 2^31
			if (document.hidden && ms < 1000)
				ms = 1000;   // avoid queued events at reduced timer frequency in hidden documents
			updateTimeout = setTimeout(updateTime, ms);
		}
	}

	function autoScale() {
		let scaleChanged = false;

		// Set visible time range
		let newMinTime;
		if (alignTimeSpan && timeSpanMonths === 1 && seriesList.filter(s => !s.hidden && s.timeOffset).length > 0)
			newMinTime = timeMonthsToMs(timeMillisecondsToMonths(new Date(maxTime.getTime() - extraMaxTimeSeconds * 1000)) - timeSpanMonths);
		else if (timeSpanMonths)
			newMinTime = timeMonthsToMs(timeMillisecondsToMonths(maxTime) - timeSpanMonths);
		else if (Number.isInteger(timeSpanSeconds / 86400))
			newMinTime = new Date(maxTime.getFullYear(), maxTime.getMonth(), maxTime.getDate() - timeSpanSeconds / 86400, maxTime.getHours(), maxTime.getMinutes(), maxTime.getSeconds(), maxTime.getMilliseconds());
		else
			newMinTime = new Date(maxTime.getTime() - timeSpanSeconds * 1000);
		scaleChanged |= minTime?.getTime() !== newMinTime.getTime();
		minTime = newMinTime;

		if (timeSpanMonths === 1 && alignTimeSpan) {
			let midMonth = new Date((minTime.getTime() + maxTime.getTime()) / 2);
			currentMonth = midMonth.getFullYear() * 12 + midMonth.getMonth();
		}
		else {
			currentMonth = 0;
		}

		// Find all bars that have min/max values.
		// (Not really a scale issue but it has an effect on the size and position of bars in a bar
		// chart, so we just update and check that here, too.)
		// Also assign indices to all line and bar series that can be used for stacked drawing.
		let oldBarSeriesWithMinMaxValues = barSeriesWithMinMaxValues;
		let lineIndex = 0;
		let barIndex = 0;
		barSeriesWithMinMaxValues = 0;
		for (let i = seriesList.length - 1; i >= 0; i--) {
			let series = seriesList[i];
			if (!series.hidden && !series.bar && !series.inAxis) {
				series._lineIndex = lineIndex++;
			}
			else {
				series._lineIndex = -1;
			}
			if (!series.hidden && series.bar && !series.inAxis) {
				if (series._values && barSeriesWithMinMaxValues !== -1) {
					let minValueKey = series.minValueKey ?? "min";
					let maxValueKey = series.maxValueKey ?? "max";
					if (!!series._values.find(p => isNumber(p[minValueKey]) || isNumber(p[maxValueKey]))) {
						barSeriesWithMinMaxValues |= 1 << barIndex
						if (stackSeries || overlapBars)
							barSeriesWithMinMaxValues = -1;
					}
				}
				series._barIndex = barIndex++;
			}
			else {
				series._barIndex = -1;
			}
		}
		scaleChanged |= barSeriesWithMinMaxValues !== oldBarSeriesWithMinMaxValues;

		// Set visible value range
		let oldMinValue = minValue, oldMaxValue = maxValue, oldMinValue2 = minValue2, oldMaxValue2 = maxValue2;
		minValue = maxValue = minValue2 = maxValue2 = undefined;
		let useGlobalBaseValue = false;
		let useGlobalBaseValue2 = false;
		for (let series of seriesList) {
			if (series.hidden || !series._values || series.inAxis || series.ignoreForScaling)
				continue;

			let stackBelowSeries = getStackBelowSeries(series);

			let usePoint = point => {
				let pointValue = mirrorValue(series, point[series.valueKey ?? "value"]);
				let [pointMinValue, pointMaxValue] = mirrorMinMax(series, point[series.minValueKey ?? "min"], point[series.maxValueKey ?? "max"]);

				if (stackBelowSeries.length > 0)
					pointValue += getStackBaseSum(stackBelowSeries, getOffsetPointTime(series, point.time));

				if (series.secondary) {
					if (isNumber(pointValue) && (minValue2 === undefined || pointValue < minValue2))
						minValue2 = pointValue;
					if (isNumber(pointMinValue) && (minValue2 === undefined || pointMinValue < minValue2))
						minValue2 = pointMinValue;

					if (isNumber(pointValue) && (maxValue2 === undefined || pointValue > maxValue2))
						maxValue2 = pointValue;
					if (isNumber(pointMaxValue) && (maxValue2 === undefined || pointMaxValue > maxValue2))
						maxValue2 = pointMaxValue;
				}
				else {
					if (isNumber(pointValue) && (minValue === undefined || pointValue < minValue))
						minValue = pointValue;
					if (isNumber(pointMinValue) && (minValue === undefined || pointMinValue < minValue))
						minValue = pointMinValue;

					if (isNumber(pointValue) && (maxValue === undefined || pointValue > maxValue))
						maxValue = pointValue;
					if (isNumber(pointMaxValue) && (maxValue === undefined || pointMaxValue > maxValue))
						maxValue = pointMaxValue;
				}
			};

			let prevPoint, prevPointTime;
			for (let point of series._values) {
				let pointTime = point.time;
				if (series.timeOffset) {
					pointTime = timeSpanInterval.getOffsetUnaligned(pointTime, series.timeOffset);
					//console.log("point.time:", point.time, "series.timeOffset:", series.timeOffset, "pointTime:", pointTime);
				}
				if (pointTime >= minTime && pointTime <= maxTime) {
					if (prevPointTime !== undefined && prevPointTime < minTime) {
						// This is the first point in the visible time range.
						if (!series.bar && !series.inAxis && series.lineType === "step") {
							// The previous value is still relevant for the incoming step line.
							// Also consider it for scaling.
							usePoint(prevPoint);
						}
					}
					usePoint(point);
				}
				if (series.bar) {
					let pointBaseValue = mirrorValue(series, point[series.baseValueKey ?? "base"]);
					if (isNumber(pointBaseValue)) {
						if (series.secondary) {
							if (minValue2 === undefined || pointBaseValue < minValue2)
								minValue2 = pointBaseValue;
							if (maxValue2 === undefined || pointBaseValue > maxValue2)
								maxValue2 = pointBaseValue;
						}
						else {
							if (minValue === undefined || pointBaseValue < minValue)
								minValue = pointBaseValue;
							if (maxValue === undefined || pointBaseValue > maxValue)
								maxValue = pointBaseValue;
						}
					}
					else {
						if (series.secondary)
							useGlobalBaseValue2 = true;
						else
							useGlobalBaseValue = true;
					}
				}
				prevPoint = point;
				prevPointTime = pointTime;
			}

			// The last point of a step line is extended to the current time, so it is visible in the
			// visible time range even if it lies before it. Also consider it for scaling.
			if (!series.bar && !series.inAxis && series.lineType === "step" &&
				prevPointTime !== undefined && prevPointTime < minTime &&
				isNumber(prevPoint[series.valueKey ?? "value"])) {
				usePoint(prevPoint);
			}
		}

		let fixedMin = false, fixedMax = false, fixedMin2 = false, fixedMax2 = false;
		if (isSet(setMinValue) && (setMinValue <= minValue || minValue === undefined)) {
			minValue = setMinValue;
			fixedMin = true;
		}
		if (isSet(setMaxValue) && (setMaxValue >= maxValue || maxValue === undefined)) {
			maxValue = setMaxValue;
			fixedMax = true;
		}
		if (isSet(setMinValue2) && (setMinValue2 <= minValue2 || minValue2 === undefined)) {
			minValue2 = setMinValue2;
			fixedMin2 = true;
		}
		if (isSet(setMaxValue2) && (setMaxValue2 >= maxValue2 || maxValue2 === undefined)) {
			maxValue2 = setMaxValue2;
			fixedMax2 = true;
		}

		if (barCount > 0) {
			if (useGlobalBaseValue && autoScaleToBaseValue) {
				if (baseValue < minValue)
					minValue = baseValue;
				if (baseValue > maxValue)
					maxValue = baseValue;
			}
			if (useGlobalBaseValue2 && autoScaleToBaseValue2) {
				if (baseValue2 < minValue2)
					minValue2 = baseValue2;
				if (baseValue2 > maxValue2)
					maxValue2 = baseValue2;
			}
		}

		// If only one end is set, copy it to the other end
		if (minValue === undefined && maxValue !== undefined)
			minValue = maxValue;
		if (minValue2 === undefined && maxValue2 !== undefined)
			minValue2 = maxValue2;
		if (maxValue === undefined && minValue !== undefined)
			maxValue = minValue;
		if (maxValue2 === undefined && minValue2 !== undefined)
			maxValue2 = minValue2;

		if (minValue === undefined) {
			// maxValue must also be undefined now
			minValue = 0;
			maxValue = 0;
		}
		else {
			let rawMinValue = minValue;
			// Extend value range by 5% on both ends
			let range = maxValue - minValue;
			if (!fixedMin)
				minValue -= range * 0.05;
			if (!fixedMax)
				maxValue += range * 0.05;
			// Never extend at the bottom across the zero line
			if (rawMinValue >= 0 && minValue < 0)
				minValue = 0;
		}
		if (minValue2 === undefined) {
			// maxValue2 must also be undefined now
			minValue2 = 0;
			maxValue2 = 0;
		}
		else {
			let rawMinValue = minValue2;
			// Extend value range by 5% on both ends
			let range = maxValue2 - minValue2;
			if (!fixedMin2)
				minValue2 -= range * 0.05;
			if (!fixedMax2)
				maxValue2 += range * 0.05;
			// Never extend at the bottom across the zero line
			if (rawMinValue >= 0 && minValue2 < 0)
				minValue2 = 0;
		}

		if (minValueRange > maxValue - minValue) {
			let extend = (minValueRange - (maxValue - minValue)) / 2;
			minValue -= extend;
			maxValue += extend;
		}
		if (minValueRangePercent / 100 * minValue > maxValue - minValue) {
			let extend = (minValueRangePercent / 100 * minValue - (maxValue - minValue)) / 2;
			minValue -= extend;
			maxValue += extend;
		}
		if (minValueRange2 > maxValue2 - minValue2) {
			let extend = (minValueRange2 - (maxValue2 - minValue2)) / 2;
			minValue2 -= extend;
			maxValue2 += extend;
		}
		if (minValueRangePercent2 / 100 * minValue2 > maxValue2 - minValue2) {
			let extend = (minValueRangePercent2 / 100 * minValue2 - (maxValue2 - minValue2)) / 2;
			minValue2 -= extend;
			maxValue2 += extend;
		}

		// If there's only a single value, the range is zero; extend it to be visible
		if (minValue !== undefined && minValue === maxValue) {
			if (minValue !== 0)
				minValue--;
			maxValue++;
		}
		if (minValue2 !== undefined && minValue2 === maxValue2) {
			if (minValue2 !== 0)
				minValue2--;
			maxValue2++;
		}

		if (syncBase && primaryAxisUsed && secondaryAxisUsed && useGlobalBaseValue && useGlobalBaseValue2) {
			// Need dataHeight now, use a virtual value
			// (it doesn't matter because it's used for scaling and immediately scaling back again)
			dataHeight = height;
			if (minValue === maxValue && minValue2 === maxValue2) {
				// No values on either axis: nothing to do
			}
			else if (minValue === maxValue && minValue2 !== maxValue2) {
				// No value on primary axis: copy from secondary axis
				minValue = minValue2;
				maxValue = maxValue2;
			}
			else if (minValue !== maxValue && minValue2 === maxValue2) {
				// No value on secondary axis: copy from primary axis
				minValue2 = minValue;
				maxValue2 = maxValue;
			}
			else {
				// Values on both axes: synchronise
				let baseY = getY(baseValue);
				let baseY2 = getY(baseValue2, true);
				if (baseY !== baseY2) {
					let y = (baseY + baseY2) / 2;
					let minY = getY(minValue);
					let maxY = getY(maxValue);
					let minY2 = getY(minValue2, true);
					let maxY2 = getY(maxValue2, true);
					if (baseY > y) {
						// Primary axis base moves up (extend minValue), secondary moves down (extend maxValue2)
						let minFactor = (minY - maxY) / (y - maxY);
						let newMinY = maxY + minFactor * (baseY - maxY);
						minValue = getValue(newMinY);

						let maxFactor2 = (minY2 - maxY2) / (minY2 - y);
						let newMaxY2 = minY2 - maxFactor2 * (minY2 - baseY2);
						maxValue2 = getValue(newMaxY2, true);
					}
					else {
						// Primary axis base moves down (extend maxValue), secondary moves up (extend minValue2)
						let maxFactor = (minY - maxY) / (minY - y);
						let newMaxY = minY - maxFactor * (minY - baseY);
						maxValue = getValue(newMaxY);

						let minFactor2 = (minY2 - maxY2) / (y - maxY2);
						let newMinY2 = maxY2 + minFactor2 * (baseY2 - maxY2);
						minValue2 = getValue(newMinY2, true);
					}
				}
			}
		}
		scaleChanged |= minValue !== oldMinValue || maxValue !== oldMaxValue || minValue2 !== oldMinValue2 || maxValue2 !== oldMaxValue2;

		//console.log("minValue:", minValue, "maxValue:", maxValue, "minValue2:", minValue2, "maxValue2:", maxValue2, "scaleChanged:", scaleChanged);
		return scaleChanged;
	}

	function updateValueGrid() {
		valueAxisWidth = 0;
		valueAxisWidth2 = 0;
		headerHeight = fontSize + innerPadding;
		if (hideAxes) {
			valueGrid = [];
			valueGrid2 = [];
			displayUnit = undefined;
			displayUnit2 = undefined;
			dataWidth = width - 2 * padding;
			return;
		}

		let base1024 = unit === "B" || unit === "KiB" || unit === "MiB" || unit === "GiB" || unit === "TiB";
		let base1024_2 = unit2 === "B" || unit2 === "KiB" || unit2 === "MiB" || unit2 === "GiB" || unit2 === "TiB";
		let estTimeExisHeight = fontSize + axisTickLength + axisTickSpacing;   // Estimate time axis
		let availHeight = height - 2 * padding - headerHeight - estTimeExisHeight;

		if (primaryAxisUsed) {
			let data = { stops: valueGrid, minValue, maxValue, availSpace: availHeight, fontSize, unit, base1024, decimals: valueDecimals, fixUnit, logBase };
			if (logBase >= 2 && minValue > 0 && maxValue > 0) {
				GraphicTools.setLogGridStops(data);
				displayUnit = unit;
			}
			else {
				GraphicTools.setGridStops(data);
				displayUnit = data.displayUnit;
			}
			formatValueForAxis = data.formatValueForAxis;
			formatValueForCursor = data.formatValueForCursor;
		}
		else {
			displayUnit = undefined;
			formatValueForAxis = undefined;
			formatValueForCursor = undefined;
		}

		if (secondaryAxisUsed) {
			let data = { stops: valueGrid2, minValue: minValue2, maxValue: maxValue2, availSpace: availHeight, fontSize, unit: unit2, base1024: base1024_2, decimals: valueDecimals2, fixUnit: fixUnit2, logBase2 };
			if (logBase2 >= 2 && minValue2 > 0 && maxValue2 > 0) {
				GraphicTools.setLogGridStops(data);
				displayUnit2 = unit;
			}
			else {
				GraphicTools.setGridStops(data);
				displayUnit2 = data.displayUnit;
			}
			formatValueForAxis2 = data.formatValueForAxis;
			formatValueForCursor2 = data.formatValueForCursor;
		}
		else {
			displayUnit2 = undefined;
			formatValueForAxis2 = undefined;
			formatValueForCursor2 = undefined;
		}

		// Measure axis width and set data width
		if (primaryAxisUsed) {
			if (isSet(displayUnit))
				valueAxisWidth += Math.ceil(GraphicTools.getTextWidth(displayUnit, fontSize, fontFamily));
			for (let i = 0; i < valueGrid.length; i++) {
				let gridItem = valueGrid[i];
				if (gridItem.length >= 2) {
					let label = gridItem[1];
					let labelWidth = Math.ceil(GraphicTools.getTextWidth(label, fontSize, fontFamily, "700"));
					if (labelWidth > valueAxisWidth)
						valueAxisWidth = labelWidth;
				}
			}
			valueAxisWidth += axisTickSpacing;
			valueAxisWidth += axisTickLength;
			valueAxisWidth += axisLine ? 1 : 0;
		}
		dataWidth = width - 2 * padding - valueAxisWidth;

		// Measure axis width and set data width
		valueAxisWidth2 = 0;
		if (secondaryAxisUsed) {
			valueAxisWidth2 = 0;
			if (isSet(displayUnit2))
				valueAxisWidth2 += Math.ceil(GraphicTools.getTextWidth(displayUnit2, fontSize, fontFamily));
			for (let i = 0; i < valueGrid2.length; i++) {
				let gridItem = valueGrid2[i];
				if (gridItem.length >= 2) {
					let label = gridItem[1];
					let labelWidth = Math.ceil(GraphicTools.getTextWidth(label, fontSize, fontFamily, "700"));
					if (labelWidth > valueAxisWidth2)
						valueAxisWidth2 = labelWidth;
				}
			}
			valueAxisWidth2 += axisTickSpacing;
			valueAxisWidth2 += axisTickLength;
			valueAxisWidth2 += axisLine ? 1 : 0;
			dataWidth -= valueAxisWidth2;
		}
		else if (copyAxisEffective) {
			dataWidth -= valueAxisWidth;
		}
	}

	function updateLabels() {
		if (hideLabels) {
			headerHeight = 0;
			return;
		}

		let x = 0;
		for (let series of seriesList) {
			let labelWidth = 16 + Math.ceil(GraphicTools.getTextWidth(resolveLabelText(series), fontSize, fontFamily));
			if (series.secondary)
				labelWidth += 6;
			if (x > 0 && x + labelWidth > dataWidth - 2 * labelHPadding) {
				// Does not fit in the same line, move to next line
				headerHeight += Math.round(fontSize * 1.3);
				x = 0;
			}
			x += labelWidth + 10;
		}

		// Add button
		if (addSeriesCallback) {
			const addButtonWidth = 30;
			if (x > 0 && x + addButtonWidth > dataWidth - 2 * labelHPadding) {
				// Does not fit in the same line, move to next line
				headerHeight += Math.round(fontSize * 1.3);
				x = 0;
			}
			x += addButtonWidth + 10;
		}

		headerHeight += innerPadding;
	}

	function resolveLabelText(series) {
		let text = series.label;
		if (text?.includes("$D")) {
			// Resolve current time placeholder
			if (alignTimeSpan) {
				let timeFormat;
				switch (timeSpanInterval.getType()) {
					case TimeInterval.YEAR:
						timeFormat = new TimeFormat("yyyy");
						break;
					case TimeInterval.MONTH:
						timeFormat = new TimeFormat("MMM yyyy");
						break;
					case TimeInterval.WEEK:
						timeFormat = new TimeFormat("'W' w");
						break;
					case TimeInterval.DAY:
						timeFormat = new TimeFormat("ddd, d.M.");
						break;
					case TimeInterval.HOUR:
						timeFormat = new TimeFormat("d.M. H'h'");
						break;
					case TimeInterval.MINUTE:
						timeFormat = new TimeFormat("H:mm");
						break;
					default:
						timeFormat = new TimeFormat("H:mm:ss");
						break;
				}
				// It's not 100% clear whether the maxTime is in the time range or already at the
				// beginning of the next range. And in a bar chart, everything is offset by half a bar.
				// So we're using the middle time of the plot, assuming it only spans a single base
				// interval (day, month etc.). Any longer plots would result in confusing time-based
				// labels anyway.
				let midTime = new Date((minTime.getTime() + maxTime.getTime()) / 2);
				let seriesStartTime = timeSpanInterval.getOffset(midTime, -(series.timeOffset ?? 0));
				let timeStr = timeFormat(seriesStartTime);
				text = text.replace("$D", timeStr);
			}
			else {
				let offset = series.timeOffset ?? 0;
				let replacement;
				if (offset === 0) {
					replacement = "aktuell";
				}
				else {
					let count = offset * timeSpanInterval.getCount();
					let names;
					switch (timeSpanInterval.getType()) {
						case TimeInterval.YEAR:
							names = ["Jahr", "Jahre"];
							break;
						case TimeInterval.MONTH:
							names = ["Monat", "Monate"];
							break;
						case TimeInterval.WEEK:
							names = ["Woche", "Wochen"];
							break;
						case TimeInterval.DAY:
							names = ["Tag", "Tage"];
							break;
						case TimeInterval.HOUR:
							names = ["Stunde", "Stunden"];
							break;
						case TimeInterval.MINUTE:
							names = ["Minute", "Minuten"];
							break;
					}
					replacement = -count + (names ? " " + names[count === 1 ? 0 : 1] : "");
				}
				text = text.replace("$D", replacement);
			}
		}
		return text;
	}

	function updateTimeGrid() {
		timeGrid.length = 0;

		if (hideAxes) {
			timeAxisHeight = 0;
			dataHeight = Math.max(0, height - 2 * padding - headerHeight);
			return;
		}

		// NOTE: All integer time spans in this function are in seconds.
		// Keep the available width positive to prevent later data mess and browser blocking
		let availWidth = Math.max(1, dataWidth);
		//let timeSpanSeconds = (maxTime.getTime() - minTime.getTime()) / 1000;
		let textWidth = 50 / timeStopsFactor;
		let tickCount = availWidth / textWidth;
		let timePerTick = timeSpanSeconds / tickCount;
		if (useMonthInterval && timePerTick < 30 * 86400)
			timePerTick = 30 * 86400;
		if (lineCount === 0 && barInterval > 0 && timePerTick < barInterval)
			timePerTick = barInterval;
		const pixelsPerSubTick = 10;
		let subTickCount = availWidth / pixelsPerSubTick;
		let timePerSubTick = timeSpanSeconds / subTickCount;
		if (lineCount === 0 && barInterval > 0 && timePerSubTick < barInterval)
			timePerSubTick = barInterval;

		// Separate value of seconds per pixel (not for bar chart ticks), used for the cursor time
		let timePerPixel = timePerTick;
		if (lineCount > 0 || barInterval === 0)
			timePerPixel = timeSpanSeconds / availWidth;

		let timeFormat;   // Use "|" in the format to segment the text, make first part bold
		let tickInterval, subTickInterval, mainTickInterval;
		let filterDays = false;
		let longestMonth = false;
		if (seriesList.every(s => s.interval === 7 * 86400)) {
			// All series have a week interval
			if (timePerTick <= 7 * 86400) {
				// Up to a week
				tickInterval = TimeInterval.weeks(1);
			}
			else {
				// Longer
				let weeksPerTick = Math.ceil(timePerTick / (7 * 86400));
				tickInterval = TimeInterval.weeks(weeksPerTick);
				subTickInterval = TimeInterval.weeks(1);
			}
			//timeFormat = TimeFormat("'W' w");

			// tick needs year
			if (timeSpanSeconds > 360 * 86400) {
				// span > 360 days, also need years (only within first week)
				timeFormat = time => (time.getMonth() === 0 && time.getDate() <= 7 ? TimeFormat("yyyy |'W' w") : TimeFormat("|'W' w"))(time);
				cursorTimeFormat = TimeFormat("yyyy 'W' w");
			}
			else {
				// Never show year
				timeFormat = TimeFormat("'W' w");
				cursorTimeFormat = TimeFormat("'W' w");
			}
		}
		else if (timePerTick <= 30) {
			// Up to 30 seconds
			let seconds = getNextGreaterValue(timePerTick, [1, 2, 5, 10, 15, 30]);
			tickInterval = TimeInterval.seconds(seconds);

			let options;
			switch (seconds) {
				case 1: options = [1]; break;
				case 2: options = [1, 2]; break;
				case 5: options = [1, 5]; break;
				case 10: options = [1, 2, 5, 10]; break;
				case 15: options = [1, 5, 15]; break;
				case 30: options = [1, 2, 5, 10, 15, 30]; break;
			}
			let subSeconds = getNextGreaterValue(timePerSubTick, options);
			subTickInterval = TimeInterval.seconds(subSeconds);
			mainTickInterval = seconds >= 30 ? TimeInterval.hours() : TimeInterval.minutes();

			// tick needs seconds
			if (timeSpanSeconds > 3600) {
				// span > 1 hour, also need hours (only at full hour)
				timeFormat = time => (TimeInterval.hours().isOffset(time) ? TimeFormat("H:mm:ss") : TimeFormat(":mm:ss"))(time);
			}
			else {
				// Never show hour
				timeFormat = TimeFormat(":mm:ss");
			}
			if (timePerPixel <= 0.2) {
				// Up to 200 milliseconds
				cursorTimeFormat = TimeFormat("H:mm:ss,fff");
			}
			else {
				cursorTimeFormat = TimeFormat("H:mm:ss");
			}
		}
		else if (timePerTick <= 30 * 60) {
			// Up to 30 minutes
			let minutes = getNextGreaterValue(timePerTick / 60, [1, 2, 5, 10, 15, 30]);
			tickInterval = TimeInterval.minutes(minutes);

			let options;
			switch (minutes) {
				case 1: options = [2, 5, 10, 15, 30, 60]; break;
				case 2: options = [5, 10, 15, 30, 60, 120]; break;
				case 5: options = [10, 15, 30, 60, 300]; break;
				case 10: options = [30, 60, 120, 300, 600]; break;
				case 15: options = [30, 60, 300, 900]; break;
				case 30: options = [60, 120, 300, 600, 900, 1200]; break;
			}
			let subSeconds = getNextGreaterValue(timePerSubTick, options);
			if (subSeconds < 60)
				subTickInterval = TimeInterval.seconds(subSeconds);
			else
				subTickInterval = TimeInterval.minutes(subSeconds / 60);
			mainTickInterval = minutes >= 30 ? TimeInterval.days() : TimeInterval.hours();

			// tick needs minutes
			if (timeSpanSeconds > 86400) {
				// span > 1 day, also need days (only at full day)
				timeFormat = time => (TimeInterval.days().isOffset(time) ? TimeFormat("ddd, |H:mm") : TimeFormat("|H:mm"))(time);
				if (timePerPixel <= 20) {
					// Up to 20 seconds
					cursorTimeFormat = TimeFormat("ddd, H:mm:ss");
				}
				else {
					cursorTimeFormat = TimeFormat("ddd, H:mm");
				}
			}
			else {
				// Never show day
				timeFormat = TimeFormat("H:mm");
				if (timePerPixel <= 20) {
					// Up to 20 seconds
					cursorTimeFormat = TimeFormat("H:mm:ss");
				}
				else {
					cursorTimeFormat = TimeFormat("H:mm");
				}
			}
		}
		else if (timePerTick <= 12 * 3600) {
			// Up to 12 hours
			let hours = getNextGreaterValue(timePerTick / 3600, [1, 2, 3, 6, 12]);
			tickInterval = TimeInterval.hours(hours);

			let options;
			switch (hours) {
				case 1: options = [2, 5, 10, 15, 30, 60]; break;
				case 2: options = [5, 10, 15, 30, 60, 120]; break;
				case 3: options = [10, 15, 30, 60, 180]; break;
				case 6: options = [15, 30, 60, 120, 180, 360]; break;
				case 12: options = [30, 60, 180, 360, 720]; break;
			}
			let subMinutes = getNextGreaterValue(timePerSubTick / 60, options);
			if (subMinutes < 60)
				subTickInterval = TimeInterval.minutes(subMinutes);
			else
				subTickInterval = TimeInterval.hours(subMinutes / 60);
			mainTickInterval = hours >= 12 ? TimeInterval.weeks() : TimeInterval.days();

			// tick needs hours
			if (timeSpanSeconds > 7 * 86400) {
				// span > 1 week, also need day numbers (only at full day)
				timeFormat = time => (TimeInterval.days().isOffset(time) ? TimeFormat("d. |H'h'") : TimeFormat("|H'h'"))(time);
				cursorTimeFormat = TimeFormat("d. H:mm");
			}
			else if (timeSpanSeconds > 86400) {
				// span > 1 day, also need weekdays (only at full day)
				timeFormat = time => (TimeInterval.days().isOffset(time) ? TimeFormat("ddd, |H'h'") : TimeFormat("|H'h'"))(time);
				cursorTimeFormat = TimeFormat("ddd, H:mm");
			}
			else {
				// Never show day
				timeFormat = TimeFormat("H'h'");
				cursorTimeFormat = TimeFormat("H:mm");
			}
		}
		else if (timePerTick <= 2 * 86400) {
			// Up to 2 days
			let days = getNextGreaterValue(timePerTick / 86400, [1, 2]);
			tickInterval = TimeInterval.days(days);

			let options;
			switch (days) {
				case 1: options = [1, 3, 6, 12, 24]; break;
				case 2: options = [3, 6, 12, 24, 48]; break;
			}
			let subHours = getNextGreaterValue(timePerSubTick / 3600, options);
			if (subHours < 24)
				subTickInterval = TimeInterval.hours(subHours);
			else
				subTickInterval = TimeInterval.days(subHours / 24);
			mainTickInterval = TimeInterval.weeks();

			// tick needs days
			if (timeSpanMonths === 1 && alignTimeSpan) {
				timeFormat = TimeFormat("d.");
				mainTickInterval = undefined;
				longestMonth = true;
				cursorTimeFormat = TimeFormat("d. H:mm");
			}
			else {
				timeFormat = TimeFormat("ddd, d.");
				cursorTimeFormat = TimeFormat("ddd, H:mm");
			}
		}
		else if (timePerTick <= 2 * 7 * 86400) {
			// Up to 2 weeks
			let weeks = getNextGreaterValue(timePerTick / 7 / 86400, [1, 2]);
			tickInterval = TimeInterval.weeks(weeks);

			let options;
			switch (weeks) {
				case 1: options = [1, 7]; break;
				case 2: options = [1, 7, 14]; break;
			}
			let subDays = getNextGreaterValue(timePerSubTick / 86400, options);
			if (subDays < 7)
				subTickInterval = TimeInterval.days(subDays);
			else
				subTickInterval = TimeInterval.weeks(subDays / 7);
			// No mainTickInterval available here

			// tick needs days
			if (timeSpanSeconds > 360 * 86400) {
				// span > 360 days, also need years (only first after full year), with day and month
				timeFormat = time => (TimeInterval.years().getOffset(time).getTime() + weeks * 7 * 86400 * 1000 > time.getTime() ? TimeFormat("d.M.yyyy") : TimeFormat("d.M."))(time);
				cursorTimeFormat = TimeFormat("d.M.yyyy");
			}
			else if (timeSpanSeconds > 7 * 86400) {
				// span > 1 week, use day and month
				timeFormat = TimeFormat("d.M.");
				cursorTimeFormat = TimeFormat("d.M. H'h'");
			}
			else {
				// Use weekdays instead
				timeFormat = TimeFormat("ddd");
				cursorTimeFormat = TimeFormat("ddd H'h'");
			}
		}
		else if (timePerTick <= 180 * 86400) {
			// Up to 6 months
			let months = getNextGreaterValue(timePerTick / 30 / 86400, [1, 2, 3, 6]);
			tickInterval = TimeInterval.months(months);

			// Define a month as 30 days for internal calculation
			let options;
			switch (months) {
				case 1: options = [1, 5, 10, 15, 30]; break;
				case 2: options = [30, 60]; break;
				case 3: options = [30, 90]; break;
				case 6: options = [30, 60, 90, 180]; break;
			}
			let subDays = getNextGreaterValue(timePerSubTick / 86400, options);
			if (subDays < 30) {
				subTickInterval = TimeInterval.days(subDays);
				filterDays = true;   // No lines close to next month start
			}
			else {
				subTickInterval = TimeInterval.months(subDays / 30);
			}
			mainTickInterval = months >= 6 ? TimeInterval.years(5) : TimeInterval.years();

			// tick needs months
			if (timeSpanSeconds > 360 * 86400) {
				// span > 360 days, also need years (only at full year)
				timeFormat = time => (TimeInterval.years().isOffset(time) ? TimeFormat("MMM yy") : TimeFormat("MMM"))(time);
				if (timePerPixel <= 12 * 3600) {
					// Up to 12 hours
					cursorTimeFormat = TimeFormat("d.M.yyyy H'h'");
				}
				else {
					cursorTimeFormat = TimeFormat("d.M.yyyy");
				}
			}
			else {
				// Never show year
				timeFormat = TimeFormat("MMM");
				if (timePerPixel <= 12 * 3600) {
					// Up to 12 hours
					cursorTimeFormat = TimeFormat("d.M. H'h'");
				}
				else {
					cursorTimeFormat = TimeFormat("d.M.");
				}
			}
		}
		else {
			// 6 months and more
			let years = getNextGreaterValue(timePerTick / 360 / 86400, [1, 2, 5, 10, 20, 50, 100]);
			tickInterval = TimeInterval.years(years);

			let options;
			switch (years) {
				case 1: options = [3, 6, 12]; break;
				case 2: options = [6, 12, 24]; break;
				case 5: options = [12, 5 * 12]; break;
				case 10: options = [1 * 12, 2 * 12, 5 * 12, 10 * 12]; break;
				case 20: options = [2 * 12, 5 * 12, 10 * 12, 20 * 12]; break;
				case 50: options = [5 * 12, 10 * 12, 25 * 12, 50 * 12]; break;
				case 100: options = [10 * 12, 25 * 12, 50 * 12, 100 * 12]; break;
			}
			let subMonths = getNextGreaterValue(timePerSubTick / 30 / 86400, options);
			if (subMonths < 12)
				subTickInterval = TimeInterval.months(subMonths);
			else
				subTickInterval = TimeInterval.years(subMonths / 12);
			mainTickInterval = years >= 50 ? TimeInterval.years(1000) :
				years >= 5 ? TimeInterval.years(100) :
					TimeInterval.years(10);

			// tick needs just years
			timeFormat = TimeFormat("yyyy");
			if (timePerPixel <= 20 * 86400) {
				// Up to 20 days
				cursorTimeFormat = TimeFormat("d.M.yyyy");
			}
			else if (timePerPixel <= 9 * 30 * 86400) {
				// Up to 9 months
				cursorTimeFormat = TimeFormat("MMM yyyy");
			}
			else {
				cursorTimeFormat = TimeFormat("yyyy");
			}
		}

		let tickRange = tickInterval.getTimes(maxTime, minTime);
		let subTickRange = subTickInterval?.getTimes(maxTime, minTime);
		if (filterDays)
			subTickRange = subTickRange?.filter(time => time.getDate() < 28);
		if (mainTickInterval) {
			let mainTickRange = mainTickInterval.getTimes(maxTime, minTime);
			for (let time of mainTickRange) {
				if (time > maxTime)
					continue;   // Include exact stop at maxTime
				let withLabel = tickRange.some(t => t.getTime() === time.getTime());
				timeGrid.push([time, withLabel ? timeFormat(time) : null, true]);
			}
		}
		for (let time of tickRange) {
			if (time > maxTime)
				continue;   // Include exact stop at maxTime
			if (!timeGrid.some(g => g[0].getTime() === time.getTime())) {
				let timeStr;
				if (longestMonth) {
					// Move the tick date to a longest month (use January) to get all day numbers
					// (the time format only contains the day number, no weekdays, months of years)
					let timeInLongestMonth = new Date(time.getTime());
					let midMonth = new Date((minTime.getTime() + maxTime.getTime()) / 2);
					let days = daysInMonth(midMonth.getFullYear(), midMonth.getMonth());
					if (days !== 31) {
						// Move by the number of days in this month, the next month has 31 days
						timeInLongestMonth.setDate(timeInLongestMonth.getDate() + days);
					}
					timeStr = timeFormat(timeInLongestMonth);
				}
				else {
					timeStr = timeFormat(time);
				}
				timeGrid.push([time, timeStr]);
			}
		}
		if (subTickRange) {
			for (let time of subTickRange) {
				if (time > maxTime)
					continue;   // Include exact stop at maxTime
				if (!timeGrid.some(g => g[0].getTime() === time.getTime()))
					timeGrid.push([time]);
			}
		}

		// Measure axis height and set data height
		timeAxisHeight = Math.ceil(fontSize * 1.2);   // add space for font descender
		timeAxisHeight += axisTickSpacing;
		timeAxisHeight += axisTickLength;
		timeAxisHeight += axisLine ? 1 : 0;
		dataHeight = Math.max(0, height - 2 * padding - headerHeight - timeAxisHeight);
	}

	function getNextGreaterValue(value, options) {
		if (!options || options.length === 0)
			return undefined;
		for (let i = 0; i < options.length; i++) {
			if (value <= options[i])
				return options[i];
		}
		return options[options.length - 1];
	}

	function drawValueAxis(secondary) {
		let secondaryData = secondary && secondaryAxisUsed;
		if (hideAxes || dataHeight <= 0)
			return;

		let tickStart = axisLine ? 1 : 0;
		let tickEnd = tickStart + axisTickLength;
		let labelStart = tickEnd + axisTickSpacing;

		let xOffset = secondary ? padding + valueAxisWidth + dataWidth : padding;
		let lineX = secondary ? 0.5 : valueAxisWidth - 0.5;
		let tickX1 = secondary ? tickEnd : valueAxisWidth - tickEnd;
		let tickX2 = secondary ? tickStart : valueAxisWidth - tickStart;
		let labelX = secondary ? labelStart : valueAxisWidth - labelStart;
		let textAnchor = secondary ? "start" : "end";

		let svgLayer = SVG.create("g", svg.svg, null, {
			"class": "layer-value-axis",
			"transform": "translate(" + xOffset + " " + (padding + headerHeight) + ")"
		});
		if (secondary)
			svg.valueAxis2 = svgLayer;
		else
			svg.valueAxis = svgLayer;

		if (axisLine) {
			SVG.create("line", svgLayer, null, {
				"x1": lineX,
				"y1": 0,
				"x2": lineX,
				"y2": dataHeight + 1,   // Overlap with other axis
				"stroke": secondary ? axisColor2 : axisColor
			});
		}

		let unitY = -headerHeight;
		let grid = secondaryData ? valueGrid2 : valueGrid;
		for (let i = 0; i < grid.length; i++) {
			let gridItem = grid[i];
			if (gridItem.length >= 2 && gridItem[1]) {
				let gridY = dpRound(getY(gridItem[0], secondaryData));
				if (axisTickLength > 0) {
					SVG.create("line", svgLayer, null, {
						"x1": tickX1,
						"y1": gridY + 0.5,
						"x2": tickX2,
						"y2": gridY + 0.5,
						"stroke": secondaryData ? axisColor2 : axisColor
					});
				}

				let labelText = SVG.create("text", svgLayer, null, {
					"x": labelX,
					"y": gridY + 1,
					"dominant-baseline": "middle",
					"text-anchor": textAnchor,
					"fill": secondaryData ? axisColor2 : axisColor,
					"font-family": fontFamily,
					"font-size": fontSize + "px",
					"font-weight": gridItem.length >= 3 ? "700" : "400"
				});
				labelText.textContent = gridItem[1];
				if (hideLabels)
					unitY = gridY + fontSize;
			}
		}

		let unitBaseline = hideLabels ? "middle" : "hanging";
		if (hideLabels && unitY > fontSize * 2.5) {
			// There's enough space to show the unit as usual above the top-most axis label
			unitY = 0;
			unitBaseline = "hanging";
		}
		let unitText = SVG.create("text", svgLayer, null, {
			"x": labelX,
			"y": unitY,
			"dominant-baseline": unitBaseline,
			"text-anchor": textAnchor,
			"fill": secondaryData ? axisColor2 : axisColor,
			"font-family": fontFamily,
			"font-size": fontSize + "px"
		});
		unitText.textContent = secondaryData ? displayUnit2 : displayUnit;
	}

	function drawInAxisData(secondary) {
		let secondaryData = secondary && secondaryAxisUsed;
		if (hideAxes || dataHeight <= 0)
			return;

		let tickStart = axisLine ? 1 : 0;
		let tickEnd = tickStart + axisTickLength + axisTickSpacing;
		let labelStart = tickEnd;

		let xOffset = secondary ? padding + valueAxisWidth + dataWidth : padding;
		let tickX1 = secondary ? tickEnd : valueAxisWidth - tickEnd;
		let tickX2 = secondary ? tickStart : valueAxisWidth - tickStart;
		let labelX = secondary ? labelStart : valueAxisWidth - labelStart;
		let textAnchor = secondary ? "start" : "end";

		let svgLayer = SVG.create("g", svg.svg, null, {
			"class": "layer-in-axis-data",
			"transform": "translate(" + xOffset + " " + (padding + headerHeight) + ")"
		});
		if (secondary)
			svg.inAxisData2 = svgLayer;
		else
			svg.inAxisData = svgLayer;

		let labels = [];
		for (let series of seriesList) {
			if (series.hidden || !series._values || series._values.length === 0 || !series.inAxis || !!series.secondary !== secondaryData)
				continue;
			if (isNaN(getY(0, secondaryData)))
				continue;   // No Y scaling available at the moment

			let point = series._values[series._values.length - 1];
			let pointValue = point[series.valueKey ?? "value"];
			let layoutPointValue = mirrorValue(series, pointValue);
			if (isNumber(pointValue) && layoutPointValue >= (secondaryData ? minValue2 : minValue) && layoutPointValue <= (secondaryData ? maxValue2 : maxValue)) {
				let y = dpRound(getY(layoutPointValue, secondaryData));

				let formatValue = (secondaryData ? formatValueForAxis2 : formatValueForAxis) ??
					(value => GraphicTools.formatNumber(value, secondaryData ? valueDecimals2 : valueDecimals));

				//const valueText = GraphicTools.formatNumber(pointValue, secondaryData ? valueDecimals2 : valueDecimals);
				let valueText = formatValue(pointValue);
				let textWidth = Math.ceil(GraphicTools.getTextWidth(valueText, fontSize, fontFamily))
				let rectHeight = Math.ceil(fontSize * 1.2 / 2) * 2;

				labels.push({
					y,
					height: rectHeight,
					textWidth,
					color: selectColor(series.color) || "black",
					valueText
				});
			}
		}

		GraphicTools.avoidCollisions(labels, 0, dataHeight);

		for (let label of labels) {
			let y = label.y;
			let height = label.height;
			let textWidth = label.textWidth;
			let color = label.color;
			let valueText = label.valueText;

			SVG.create("rect", svgLayer, null, {
				"x": dpRound(secondary ? labelX : labelX - textWidth) - 2,
				"y": dpRound(y - height / 2),
				"width": textWidth + 4,
				"height": height,
				"stroke": "none",
				"fill": color
			});
			if (axisTickLength > 0) {
				SVG.create("line", svgLayer, null, {
					"x1": tickX1,
					"y1": y + 0.5,
					"x2": tickX2,
					"y2": y + 0.5,
					"stroke": color
				});
			}

			let labelText = SVG.create("text", svgLayer, null, {
				"x": labelX,
				"y": y + 1,
				"dominant-baseline": "middle",
				"text-anchor": textAnchor,
				"fill": GraphicTools.getTextColor(color),
				"font-family": fontFamily,
				"font-size": fontSize + "px"
			});
			labelText.textContent = valueText;
		}
	}

	function drawTimeAxis() {
		if (hideAxes)
			return;

		let tickStart = axisLine ? 1 : 0;
		let tickEnd = tickStart + axisTickLength;
		let labelStart = tickEnd + axisTickSpacing;

		svg.timeAxis = SVG.create("g", svg.svg, null, {
			"class": "layer-time-axis",
			"transform": "translate(" + (padding + valueAxisWidth) + " " + (padding + headerHeight + dataHeight) + ")"
		});
		if (axisLine) {
			SVG.create("line", svg.timeAxis, null, {
				"x1": -1,   // Overlap with other axis
				"y1": 0.5,
				"x2": dataWidth,
				"y2": 0.5,
				"stroke": axisColor
			});
		}
		for (let i = 0; i < timeGrid.length; i++) {
			let gridItem = timeGrid[i];
			if (gridItem.length >= 2 && gridItem[1]) {
				let gridX = dpRound(getX(gridItem[0]));
				if (axisTickLength > 0) {
					SVG.create("line", svg.timeAxis, null, {
						"x1": gridX + 0.5,
						"y1": tickStart,
						"x2": gridX + 0.5,
						"y2": tickEnd,
						"stroke": axisColor
					});
				}

				let label = gridItem[1].split("|");
				let labelText = SVG.create("text", svg.timeAxis, null, {
					"x": gridX,
					"y": labelStart,
					"dominant-baseline": "hanging",
					"text-anchor": "middle",
					"fill": axisColor,
					"font-family": fontFamily,
					"font-size": fontSize + "px"
				});
				if (label.length === 1) {
					// Label not segmented
					labelText.textContent = label[0];
				}
				else if (label[0] === "") {
					// Segmented label but first part is empty
					labelText.textContent = label[1];
				}
				else if (label[1] === "") {
					// Segmented label but second part is empty (make text bold)
					labelText.setAttribute("font-weight", "700");
					labelText.textContent = label[0];
				}
				else {
					// Segmented label with two non-empty parts (make first text bold)
					let width1 = GraphicTools.getTextWidth(label[0], fontSize, fontFamily, 700);
					let width2 = GraphicTools.getTextWidth(label[1], fontSize, fontFamily);

					labelText.setAttribute("x", gridX - width2 / 2);
					labelText.setAttribute("font-weight", "700");
					labelText.textContent = label[0];

					let labelText2 = SVG.create("text", svg.timeAxis, null, {
						"x": gridX + width1 / 2,
						"y": labelStart,
						"dominant-baseline": "hanging",
						"text-anchor": "middle",
						"fill": axisColor,
						"font-family": fontFamily,
						"font-size": fontSize + "px"
					});
					labelText2.textContent = label[1];
				}
			}
		}
	}

	function drawValueGrid(level) {
		if (hideAxes)
			return;

		svg["valueGrid" + level] = SVG.create("g", svg.svg, null, {
			"class": "layer-value-grid-" + level,
			"transform": "translate(" + (padding + valueAxisWidth) + " " + (padding + headerHeight) + ")"
		});
		let grid = valueGrid;
		let sec = false;
		if (!primaryAxisUsed && secondaryAxisUsed) {
			grid = valueGrid2;
			sec = true;
		}
		let strokeWidth = isPrinting ? 0.25 : Math.max(0.5, 1 / devicePixelRatio);
		for (let i = 0; i < grid.length; i++) {
			let gridItem = grid[i];
			if (gridItem.length === level) {
				let gridY = dpRound(getY(gridItem[0], sec));
				if (!isFinite(gridY))
					continue;   // no value range set (minValue === maxValue === 0)
				SVG.create("line", svg["valueGrid" + level], null, {
					"x1": 0,
					"y1": gridY + 0.5,
					"x2": dataWidth,
					"y2": gridY + 0.5,
					"stroke": level === 3 ? grid0Color : level === 2 ? grid1Color : grid2Color,
					"stroke-width": strokeWidth
				});
			}
		}
	}

	function drawTimeGrid(level) {
		if (hideAxes)
			return;

		svg["timeGrid" + level] = SVG.create("g", svg.svg, null, {
			"class": "layer-time-grid-" + level,
			"transform": "translate(" + (padding + valueAxisWidth) + " " + (padding + headerHeight) + ")"
		});
		let strokeWidth = isPrinting ? 0.25 : Math.max(0.5, 1 / devicePixelRatio);
		for (let i = 0; i < timeGrid.length; i++) {
			let gridItem = timeGrid[i];
			if (gridItem.length === level) {
				let gridX = dpRound(getX(gridItem[0]));
				SVG.create("line", svg["timeGrid" + level], null, {
					"x1": gridX + 0.5,
					"y1": 0,
					"x2": gridX + 0.5,
					"y2": dataHeight,
					"stroke": level === 3 ? grid0Color : level === 2 ? grid1Color : grid2Color,
					"stroke-width": strokeWidth
				});
			}
		}
	}

	function drawMarkers() {
		if (markers || addMarkers) {
			svg.markers = SVG.create("g", svg.svg, null, {
				"class": "layer-markers",
				"transform": "translate(" + (padding + valueAxisWidth) + " " + (padding + headerHeight) + ")"
			});
			let allMarkers = markers || addMarkers;
			if (markers && addMarkers)
				allMarkers = markers.concat(addMarkers);
			for (let marker of allMarkers) {
				if (!marker.secondary && !primaryAxisUsed)
					continue;
				if (marker.secondary && !secondaryAxisUsed)
					continue;

				let isLineNotHorizontal =
					marker.type === "line" &&
					(isNumber(marker.minValue) && isNumber(marker.maxValue) ||
					!isNumber(marker.minValue) && isSet(marker.minTime));

				// Shift the marker left and right edge so that it lies between the bars, not at their center.
				// This assumes that the marker times are aligned with the bar interval.
				// If not, they still look strange, and now also off. So better align the marker times with bars!
				// Vertical/diagonal line markers are not affected by this.
				let moveTimeBeforeBars = time => {
					if (isLineNotHorizontal)
						return time;
					else if (useMonthInterval)
						return timeMonthsToMs(timeMillisecondsToMonths(time) - 0.5 * barInterval / (30 * 86400));
					else
						return new Date(time.getTime() - 0.5 * barInterval * 1000);
				};

				let convertTime = (time, edgeTime) => {
					if (isNumber(time)) {
						if (timeSpanMonths > 0)
							time = timeMonthsToMs(timeMillisecondsToMonths(maxTime) - time / (30 * 86400));
						else
							time = new Date(maxTime.getTime() - time * 1000);
					}
					else {
						if (typeof time === "string")
							time = new Date(Date.parse(time));
						if (time instanceof Date && time.getTime() !== edgeTime.getTime() && lineCount === 0 && barCount > 0)
							time = moveTimeBeforeBars(time);
					}
					return time;
				};

				let markerMinTime = convertTime(isSet(marker.minTime) ? marker.minTime : minTime, minTime);
				let markerMaxTime = convertTime(isSet(marker.maxTime) ? marker.maxTime : maxTime, maxTime);
				if (markerMinTime >= maxTime || markerMaxTime <= minTime)
					continue;   // This marker is out of view

				switch (marker.type) {
					case "line":
						if (isNumber(marker.minValue)) {
							let markerMinValue = marker.minValue;
							let markerMaxValue = marker.maxValue;
							if (!isNumber(markerMaxValue))
								markerMaxValue = markerMinValue;
							// Horizontal (w/o maxValue) or diagonal (w/ maxValue) line
							// NOTE: markerMinValue may be greater than markerMaxValue if the line
							// goes downwards, so Math.min/max must be used to find the really
							// lower/higher value to compare for visibility.
							// NOTE: Visibility test must use <=/>= instead of </> to keep horizontal
							// lines directly on the min/max value still visible.
							if (Math.min(markerMinValue, markerMaxValue) <= (marker.secondary ? maxValue2 : maxValue) &&
								Math.max(markerMinValue, markerMaxValue) >= (marker.secondary ? minValue2 : minValue)) {
								let y1 = dpRound(getY(markerMinValue, marker.secondary));
								let y2 = dpRound(getY(markerMaxValue, marker.secondary));
								SVG.create("line", svg.markers, null, {
									"x1": dpRound(getX(markerMinTime)),
									"y1": y1 + 0.5,
									"x2": dpRound(getX(markerMaxTime)),
									"y2": y2 + 0.5,
									"stroke": selectColor(marker.color) || "black",
									"stroke-width": marker.lineWidth || 1,
									"stroke-dasharray": marker.dashArray || "",
									"opacity": marker.opacity || 1,
									"clip-path": "url(#" + dataClipId + ")"
								});
							}
						}
						else if (isSet(marker.minTime)) {
							// Vertical line
							let x = dpRound(getX(markerMinTime));
							SVG.create("line", svg.markers, null, {
								"x1": x + 0.5,
								"y1": 0,
								"x2": x + 0.5,
								"y2": dataHeight,
								"stroke": selectColor(marker.color) || "black",
								"stroke-width": marker.lineWidth || 1,
								"stroke-dasharray": marker.dashArray || "",
								"opacity": marker.opacity || 1,
								"clip-path": "url(#" + dataClipId + ")"
							});
						}
						break;
					case "rect":
						let markerMinValue = isNumber(marker.minValue) ? marker.minValue : (marker.secondary ? minValue2 : minValue);
						let markerMaxValue = isNumber(marker.maxValue) ? marker.maxValue : (marker.secondary ? maxValue2 : maxValue);
						if (markerMinValue < (marker.secondary ? maxValue2 : maxValue) && markerMaxValue > (marker.secondary ? minValue2 : minValue)) {
							SVG.create("rect", svg.markers, null, {
								"x": dpRound(getX(markerMinTime)),
								"y": dpRound(getY(markerMaxValue, marker.secondary)),
								"width": Math.max(0, dpRound(getX(markerMaxTime)) - dpRound(getX(markerMinTime))),
								"height": Math.max(0, dpRound(getY(markerMinValue, marker.secondary)) - dpRound(getY(markerMaxValue, marker.secondary))),
								"stroke": "none",
								"fill": selectColor(marker.color) || "gray",
								"opacity": marker.opacity || 0.15,
								"clip-path": "url(#" + dataClipId + ")"
							});
						}
						break;
				}
			}
		}
	}

	function drawLabels() {
		if (hideLabels)
			return;

		svg.labels = SVG.create("g", svg.svg, svg.labels, {
			"class": "layer-labels",
			"transform": "translate(" + (padding + valueAxisWidth + labelHPadding) + " " + padding + ")"
		});

		// Remember the position of each legend entry (in svg.labels-group coordinates) so the
		// series tooltip can be anchored below the hovered entry, even on the first hover, and so
		// that the hovered entry can be found from the pointer position (see getSeriesLabelAtPoint).
		seriesLabelPositions.clear();

		let havePrimarySeries = seriesList.filter(s => !s.secondary).length > 0;
		let x = 0, y = 0;
		for (let i = 0; i < seriesList.length; i++) {
			let series = seriesList[i];
			let label = resolveLabelText(series);
			let smallLabel;
			const smallLabelSize = 0.75;
			const smallLabelMargin = 4;
			// Only count the values of the series that are actually visible (considering time offset)
			let visibleValuesCount = 0;
			for (let j = 0; j < series._values?.length; j++) {
				let time = getOffsetPointTime(series, series._values[j].time);
				if (time >= minTime && time <= maxTime)
					visibleValuesCount++;
				if (visibleValuesCount > dataWidth * 4)
					break;
			}
			if (visibleValuesCount > dataWidth * 4) {
				// More values rendered than visually needed, indicate about potential for optimisation
				smallLabel = "◈";
				if (series._values.length >= 1000000)
					smallLabel += Math.round(series._values.length / 1000000) + "M";
				else if (series._values.length >= 1000)
					smallLabel += Math.round(series._values.length / 1000) + "k";
			}
			let textWidth = Math.ceil(GraphicTools.getTextWidth(label, fontSize, fontFamily));
			let smallTextWidth = smallLabel ? smallLabelMargin + Math.ceil(GraphicTools.getTextWidth(smallLabel, fontSize * smallLabelSize, fontFamily)) : 0;
			let labelWidth = 16 + textWidth + smallTextWidth;
			if (x > 0 && x + labelWidth > dataWidth - 2 * labelHPadding) {
				// Does not fit in the same line, move to next line
				y += Math.round(fontSize * 1.3);
				x = 0;
			}
			// The hover area spans the colour marker and the label text, matching the labelGroup
			// elements created below
			seriesLabelPositions.set(series, {
				x, y,
				hoverX: x - 3,
				hoverY: y - 4,
				hoverWidth: 3 + 14 + textWidth,
				hoverHeight: fontSize + 6
			});

			let seriesColor = ((series.bar && series.lineWidth > 0) ? selectColor(series.lineColor) || selectColor(series.color) : selectColor(series.color)) || "black";
			if (series.dashArray && !series.hidden) {
				let patternId = "plot-" + plotNum + "-pattern-" + i;
				let pattern = SVG.create("pattern", svg.defs, null, {
					"id": patternId,
					"width": 1,
					"height": 1,
					"patternUnits": "objectBoundingBox",
					"patternContentUnits": "objectBoundingBox"
				});
				SVG.create("path", pattern, null, {
					"d": "M0.125,0 L0.125,1 M0.5,0 L0.5,1 M0.875,0 L0.875,1",
					"stroke": seriesColor,
					"stroke-width": 0.25
				});
				seriesColor = "url(#" + patternId + ")";
			}
			SVG.create("circle", svg.labels, null, {
				"cx": x + 4,
				"cy": y + Math.round(fontSize * 0.5),
				"r": 4,
				"stroke": series.hidden ? seriesColor : "none",
				"fill": series.hidden ? "none" : seriesColor,
				"stroke-dasharray": series.hidden && series.dashArray ? "2 2" : "",
				"opacity": series.opacity || 1
			});
			if (series.negativeColor) {
				let x0 = x;
				let y0 = y + Math.round(fontSize * 0.5);
				SVG.create("path", svg.labels, null, {
					"d": "M" + x0 + "," + y0 + " A 4 4 0 0 0 " + (x0 + 8) + " " + y0,
					"stroke": series.hidden ? selectColor(series.negativeColor) : "none",
					"fill": series.hidden ? "none" : selectColor(series.negativeColor),
					"opacity": series.opacity || 1
				});
			}
			let labelGroup = SVG.create("g", svg.labels);

			let circleRect = SVG.create("rect", labelGroup, null, {
				"x": x - 3,
				"y": y - 4,
				"width": 3 + 13 + (changeSeriesCallback ? 0 : 1),   // when both areas have the same click action, leave no gap between them
				"height": fontSize + 6,
				"stroke": "none",
				"fill": "transparent",
				"style": "cursor: pointer;"
			});
			x += 14;

			// TODO: If label is empty and series.isAxis is effectively true, draw a y-axis icon instead (and measure that further up)
			let labelText = SVG.create("text", labelGroup, null, {
				"x": x,
				"y": y,
				"dominant-baseline": "hanging",
				"text-anchor": "start",
				"fill": labelColor,
				"font-family": fontFamily,
				"font-size": fontSize + "px",
				"style": "cursor: pointer;"
			});
			labelText.textContent = label;
			x += textWidth;

			// click events are cancelled if the plot is redrawn while the mouse button is pressed
			labelGroup.addEventListener("mousedown", e => {
				if (e.button === 0)
					setRedrawLock(true);
			});
			labelGroup.addEventListener("mouseleave", e => {
				setRedrawLock(false);
			});
			labelGroup.addEventListener("click", e => {
				if (changeSeriesCallback) {
					e.stopPropagation();
					setRedrawLock(false);
					changeSeriesCallback(series);
				}
				else {
					// Same as for circleRect above
					e.stopPropagation();
					setRedrawLock(false);
					series.hidden = !series.hidden;
					if (series.hidden)
						highlightSeries(null);
					else
						lockHoveredSeries = true;
					toggleSeriesCallback?.(series);
					updateTime();
				}
			});
			// Hovering is not handled here: this element is replaced on every redraw, so a
			// pointerenter could be answered by a pointerleave that never arrives. The hovered entry
			// is determined from the pointer position instead (see updatePointerState).

			// TODO: Show the currently used data source, but for frequently-updating sources, the SVG is redrawn too often and a title can't be seen most of the time
			// - use same concept as cursor: remember pointer position across redraws, then do hit test and include the tooltip panel on each redraw
			//const title = SVG.create("title", labelGroup);
			//title.textContent = series._dataSource?._optimalTopic ?? "?";

			if (smallLabel) {
				let smallLabelText = SVG.create("text", svg.labels, null, {
					"x": x + smallLabelMargin,
					"y": y + fontSize * (1 - smallLabelSize),
					"dominant-baseline": "hanging",
					"text-anchor": "start",
					"fill": labelColor,
					"font-family": fontFamily,
					"font-size": (fontSize * smallLabelSize) + "px",
					"opacity": "0.75"
				});
				smallLabelText.textContent = smallLabel;
				x += smallTextWidth;
				smallLabelText.addEventListener("click", () => {
					console.log("This symbol indicates much more loaded data values than necessary for display.");
					console.log("Source ID:", series.sourceId, "Length:", series._values?.length, "Data:", series._values);
				});
			}

			if (series.secondary && havePrimarySeries) {
				SVG.create("path", svg.labels, null, {
					"d": "M " + (x + 2) + "," + (y + fontSize * 0.35) +
						" L " + (x + 6) + "," + (y + fontSize * 0.6) +
						" L " + (x + 2) + "," + (y + fontSize * 0.85) +
						" Z",
					"stroke": "none",
					"fill": labelColor
				});
				x += 6;
			}

			x += 10;
		}

		// Add button
		if (addSeriesCallback) {
			const addButtonWidth = 30;
			if (x > 0 && x + addButtonWidth > dataWidth - 2 * labelHPadding) {
				// Does not fit in the same line, move to next line
				y += Math.round(fontSize * 1.3);
				x = 0;
			}
			let addButton = SVG.create("rect", svg.labels, null, {
				"x": x - 0.5,
				"y": y - 4 - 0.5,
				"width": addButtonWidth,
				"height": fontSize + 6,
				"stroke": "#000000",
				"opacity": 0.33,
				"fill": "transparent",
				"style": "cursor: pointer;"
			});
			addButton.addEventListener("click", e => addSeriesCallback && addSeriesCallback());
			addButton.addEventListener("mouseover", e => SVG.setAttribute(addButton, "opacity", 0.67));
			addButton.addEventListener("mouseout", e => SVG.setAttribute(addButton, "opacity", 0.33));
			let addButtonText = SVG.create("text", svg.labels, null, {
				"x": x + addButtonWidth / 2 - 0.5,
				"y": y,
				"dominant-baseline": "hanging",
				"text-anchor": "middle",
				"fill": "black",
				"font-family": fontFamily,
				"font-weight": "bold",
				"font-size": fontSize + "px",
				"style": "pointer-events: none;"
			});
			addButtonText.textContent = "+";
			x += addButtonWidth + 10;
		}
	}

	function highlightSeries(series) {
		if (series?.hidden || series?.inAxis)
			return;

		if (series) {
			clearTimeout(hoveredSeriesTimeout);
			hoveredSeriesTimeout = setTimeout(() => {
				highlightSeriesInternal(series);
			}, 500);
		}
		else {
			clearTimeout(hoveredSeriesTimeout);
			highlightSeriesInternal(null);
		}
	}

	function highlightSeriesInternal(series) {
		hoveredSeriesLabel = series;
		for (let i = 0; i < seriesList.length; i++) {
			let svgLayer = svg["data" + i];
			if (svgLayer) {
				let target = series ?
					series === seriesList[i] ? "1" : "0.25" :
					"1";
				svgLayer.animate([
					{ "opacity": svgLayer.style.opacity },
					{ "opacity": target }
				], {
					duration: 200,
					easing: "ease-out"
				});
				svgLayer.style.opacity = target;
			}
		}
		updateSeriesTooltip(true);
	}

	// Scans the visible data points of a series once and collects the information shown in the
	// series tooltip. The min/max timestamps are kept as well so a marker can be drawn at those
	// points later without scanning the values again.
	function computeSeriesTooltipData(series) {
		let valueKey = series.valueKey ?? "value";
		let count = 0;
		let min, max;   // each: { value, time }
		if (series._values) {
			for (let point of series._values) {
				let time = getOffsetPointTime(series, point.time);
				if (!time || time < minTime || time > maxTime)
					continue;
				count++;
				let value = point[valueKey];
				if (!isNumber(value))
					continue;
				if (!min || value < min.value)
					min = { value, time };
				if (!max || value > max.value)
					max = { value, time };
			}
		}
		return {
			sourceId: series._dataSource?._optimalTopic ?? series.sourceId,
			count,
			min,
			max
		};
	}

	// Shows or hides the info tooltip for the currently hovered legend entry (hoveredSeriesLabel).
	// Like updateCursor, this is state-driven and called on every redraw so the tooltip survives
	// the SVG being recreated. When animate is true (called from the hover handler) it fades in/out;
	// on redraws (animate falsy) it is rebuilt instantly so it stays put without flickering.
	function updateSeriesTooltip(animate) {
		let series = hoveredSeriesLabel;
		let pos = series && seriesLabelPositions.get(series);

		// Hide when nothing is hovered (or the entry is no longer drawable)
		if (!series || series.hidden || series.inAxis || hideLabels || !pos) {
			if (svg.seriesTooltip) {
				let layer = svg.seriesTooltip;
				delete svg.seriesTooltip;
				if (animate) {
					let fade = layer.animate([
						{ "opacity": layer.style.opacity || "1" },
						{ "opacity": "0" }
					], {
						duration: 200,
						easing: "ease-out"
					});
					fade.onfinish = () => layer.remove();
				}
				else {
					layer.remove();
				}
			}
			return;
		}

		let data = computeSeriesTooltipData(series);
		let valueFormatter = series.secondary ? formatValueForCursor2 : formatValueForCursor;
		let formatValue = value => valueFormatter ? valueFormatter(value) : GraphicTools.formatNumber(value, -6, 4);

		let sourceText = data.sourceId;
		if (sourceText && sourceIdResolver)
			sourceText = sourceIdResolver(data.sourceId, series) ?? data.sourceId;

		// multiline resolver result replaces the labeled line with its own full lines; empty lines dropped
		let sourceLines;
		if (sourceText?.includes("\n"))
			sourceLines = sourceText.split(/\r?\n/).filter(line => line.trim() !== "");
		else
			sourceLines = ["Quelle: " + (sourceText ?? "—")];

		let valuesLine = data.count + " " + (data.count === 1 ? "Wert" : "Werte");
		if (data.min && data.max)
			valuesLine += ", Min: " + formatValue(data.min.value) + ", Max: " + formatValue(data.max.value);

		let lines = [
			...sourceLines,
			valuesLine
		];

		// Size the box from its content
		let boxPad = innerPadding;
		let lineHeight = Math.round(fontSize * 1.3);
		let textWidth = 0;
		for (let line of lines)
			textWidth = Math.max(textWidth, Math.ceil(GraphicTools.getTextWidth(line, fontSize, fontFamily)));
		let boxWidth = textWidth + 2 * (boxPad + 2);
		let boxHeight = lines.length * lineHeight + 2 * boxPad;

		// Anchor below the hovered legend entry, clamped to the plot width
		let groupX = padding + valueAxisWidth + labelHPadding;
		let groupY = padding;
		let left = groupX + pos.x;
		let top = groupY + pos.y + fontSize + innerPadding;
		if (left + boxWidth > width - padding)
			left = width - padding - boxWidth;
		if (left < padding)
			left = padding;

		let hadTooltip = !!svg.seriesTooltip;
		svg.seriesTooltip?.remove();
		let layer = svg.seriesTooltip = SVG.create("g", svg.svg, null, {
			"class": "layer-series-tooltip",
			"transform": "translate(" + left + " " + top + ")",
			"pointer-events": "none"
		});

		let seriesColor = ((series.bar && series.lineWidth > 0) ? selectColor(series.lineColor) || selectColor(series.color) : selectColor(series.color)) || "black";
		SVG.create("rect", layer, null, {
			"x": 0.5,
			"y": 0.5,
			"width": boxWidth,
			"height": boxHeight,
			"fill": dataBackground,
			"stroke": seriesColor,
			"stroke-width": 1,
			"style": "filter: drop-shadow(0 2px 3px rgb(0, 0, 0, 0.25));"
		});

		for (let i = 0; i < lines.length; i++) {
			let text = SVG.create("text", layer, null, {
				"x": boxPad + 2,
				"y": boxPad + i * lineHeight,
				"dominant-baseline": "hanging",
				"text-anchor": "start",
				"fill": labelColor,
				"font-family": fontFamily,
				"font-size": fontSize + "px"
			});
			text.textContent = lines[i];
		}

		layer.style.opacity = "1";
		// Only fade in when appearing fresh from a hover; redraws while already shown rebuild instantly
		if (animate && !hadTooltip) {
			layer.animate([
				{ "opacity": "0" },
				{ "opacity": "1" }
			], {
				duration: 200,
				easing: "ease-out"
			});
		}
	}

	function drawData() {
		svg.data = SVG.create("g", svg.svg, null, {
			"class": "layer-data",
			"transform": "translate(" + (padding + valueAxisWidth) + " " + (padding + headerHeight) + ")"
		});

		// Draw series in reverse order, from back to front
		lastDrawnBars.clear();
		for (let i = seriesList.length - 1; i >= 0; i--) {
			let series = seriesList[i];
			if (series.hidden)
				continue;
			if (isNaN(getY(0, series.secondary)))
				continue;   // No Y scaling available at the moment

			drawSeries(series);
		}
	}

	function drawSeries(series, updatedTimes) {
		if (series.bar && !series.inAxis) {
			drawBarSeries(series, updatedTimes);
		}
		else if (!series.inAxis) {
			drawLineSeries(series);
		}
	}

	function drawBarSeries(series, updatedTimes) {
		let intervalWidth;
		if (useMonthInterval) {
			let intervalMonths = barInterval / (30 * 86400);
			let myTimeSpanMonths = timeSpanMonths;
			if (!myTimeSpanMonths) {
				let minTimeMonths = timeMillisecondsToMonths(minTime.getTime());
				let maxTimeMonths = timeMillisecondsToMonths(maxTime.getTime());
				myTimeSpanMonths = maxTimeMonths - minTimeMonths;
			}
			intervalWidth = intervalMonths / myTimeSpanMonths * dataWidth * 0.8;
		}
		else {
			let now = new Date();   // No synchronized time required
			intervalWidth = (getX(now) - getX(new Date(now.getTime() - barInterval * 1000))) * 0.8;
		}
		// If bars are getting thin (below 9px), keep them all at the same width to look consistent.
		// (1px is subtracted later, so add it here for the calculation.)
		let haveMinMaxValues = barSeriesWithMinMaxValues & 1 << series._barIndex;
		if (intervalWidth / barCount < (9 + 1) / devicePixelRatio) {
			intervalWidth = dpRound(intervalWidth / barCount) * barCount;
			// If there are min/max lines, avoid the bar width 4 because the inner bar width
			// would be set to 2 which is hardly a difference. Reduce to 3 instead.
			// Also don't let the bar width go below 3 because then the min/max line would
			// not be distinguishable.
			if (haveMinMaxValues) {
				if (intervalWidth / barCount <= (4 + 1) / devicePixelRatio) {
					intervalWidth = (3 + 1) * barCount / devicePixelRatio;
				}
			}
		}

		let seriesIndex = seriesList.indexOf(series);
		let layerId = "data" + seriesIndex;
		let svgParent = svg[layerId];

		if (false && svgParent && updatedTimes) {
			// Only update the bars at the specified times. Someone else already made sure that the
			// other bars stay as they are and the scaling hasn't changed. New bars are added for
			// new times within the displayed time span.
			// TODO: Here's a bug with uglify-js that makes plots mostly disappear (not happening in non-minified code files)
			// - create a minimal test case with only the Plot and a controller script that generates data and calls the update method
			if (!window.loopstop) window.loopstop = 0;
			window.loopstop++;
			if (window.loopstop > 50) {
				rmpClient?.close();
				return;
			}
			console.error("Updating times:", updatedTimes);
			//return;

			for (let i = 0; i < series._values.length; i++) {
				let point = series._values[i];
				console.log("getPointTime:", getPointTime);
				let pointTime = getPointTime(series, point);
				console.log("Point at time", pointTime);
				if (pointTime && updatedTimes.has(pointTime.getTime())) {
					console.log("Point at time", pointTime, "should be updated");
					let bar = svgParent.querySelector("path[data-time='" + pointTime.getTime() + "']");
					if (bar) {
						console.log("Removing SVG bar element", bar);
						bar.remove();
					}
					else {
						console.log("Bar doesn't exist yet");
					}

					let [pointValue, pointBaseValue, pointMinValue, pointMaxValue, pointBaseValueSet] = getPointValues(series, point);
					let d = getPointPath(series, pointTime, pointValue, pointBaseValue, pointMinValue, pointMaxValue, pointBaseValueSet);
					bar = createBar(series, pointValue < pointBaseValue, d);
					bar.dataset.time = pointTime.getTime();
				}
			}
			console.log("Done updating the bars, returning");
			return;
		}

		svgParent = svg[layerId] = SVG.create("g", svg.data, svgParent, {
			"class": "layer-" + layerId,
			"data-label": series.label   // Debugging help
		});
		if (hoveredSeriesLabel && hoveredSeriesLabel !== series) {
			svgParent.style.opacity = "0.25";
		}
		else {
			svgParent.style.opacity = "1";
		}

		if (!series._values)
			return;   // Nothing to do, but the layer was created in order

		let stackBelowSeries = getStackBelowSeries(series);

		let paintedTimes = new Set();
		for (let i = 0; i < series._values.length; i++) {
			let point = series._values[i];

			let pointTime = getPointTime(series, point);
			if (!pointTime)
				continue;   // Not to paint
			if (paintedTimes.has(pointTime.getTime()))
				continue;   // Already painted that cell (happens with unaligned/high-res source data)
			paintedTimes.add(pointTime.getTime());

			let [pointValue, pointBaseValue, pointMinValue, pointMaxValue, pointBaseValueSet] = getPointValues(series, point);

			if (stackSeries && !series.doNotStack) {
				let baseSum = getStackBaseSum(stackBelowSeries, getOffsetPointTime(series, point.time));
				pointValue += baseSum;
				pointBaseValue = baseSum;
				pointBaseValueSet = true;
			}

			let d = getPointPath(series, pointTime, pointValue, pointBaseValue, pointMinValue, pointMaxValue, pointBaseValueSet);
			let bar = createBar(series, pointValue < pointBaseValue, d);
			bar.dataset.time = pointTime.getTime();
			if (point[series.provisionalValueKey ?? "provisional"])
				SVG.setAttribute(bar, "opacity", (series.opacity || 1) * 0.5);

			//if (i === series._values.length - 1) {
			//	let info = {
			//		time: pointTime,
			//		value: pointValue,
			//		base: pointBaseValue,
			//		min: pointMinValue,
			//		max: pointMaxValue,
			//		bar: bar,
			//		update: value => {
			//			// TODO
			//		}
			//	};
			//	lastDrawnBars.set(series, info);
			//}
		}

		function getPointTime(series, point) {
			if (!point.time) return;
			let alignedPointTime = barTimeInterval.getOffset(point.time);
			////console.log("point.time:", point.time, "barTimeInterval:", barTimeInterval + "", "alignedPointTime:", alignedPointTime);
			let pointTime = getOffsetPointTime(series, alignedPointTime);
			if (!pointTime)
				return null;
			return pointTime;
		}

		function getPointValues(series, point) {
			let valueKey = series.valueKey ?? "value";
			let minValueKey = series.minValueKey ?? "min";
			let maxValueKey = series.maxValueKey ?? "max";
			let baseValueKey = series.baseValueKey ?? "base";

			let pointBaseValueSet = isNumber(point[baseValueKey]);
			let pointValue = isNumber(point[valueKey]) ? mirrorValue(series, point[valueKey]) : null;
			let pointBaseValue = pointBaseValueSet ? mirrorValue(series, point[baseValueKey]) : series.secondary ? baseValue2 : baseValue;
			let [pointMinValue, pointMaxValue] = mirrorMinMax(series, point[minValueKey], point[maxValueKey]);
			if (!isNumber(pointMinValue))
				pointMinValue = pointValue;
			if (!isNumber(pointMaxValue))
				pointMaxValue = pointValue;

			return [pointValue, pointBaseValue, pointMinValue, pointMaxValue, pointBaseValueSet];
		}

		function getPointPath(series, pointTime, pointValue, pointBaseValue, pointMinValue, pointMaxValue, pointBaseValueSet) {
			let centerX = getX(pointTime) + 1;
			let intervalLeft = centerX - intervalWidth / 2;
			let barIndex = (stackSeries && !series.doNotStack) || overlapBars ? 0 : series._barIndex;
			let x0 = intervalLeft + ((barCount - barIndex - 1) / barCount) * intervalWidth;
			let x1 = intervalLeft + ((barCount - barIndex) / barCount) * intervalWidth - 1;
			let rx0 = dpRound(x0);
			let rx1 = dpRound(x1);
			// Make sure a bar is at least 1 or 3 device pixels wide to keep it visible
			let minBarWidth = haveMinMaxValues ? 3 : 1;
			if (rx1 - rx0 < minBarWidth / devicePixelRatio)
				rx1 = rx0 + minBarWidth / devicePixelRatio;
			let y0 = dpRound(getY(pointBaseValue, series.secondary));
			let y1 = dpRound(getY(pointValue, series.secondary));
			if (y1 < y0) {
				let t = y0;
				y0 = y1;
				y1 = t;
			}
			if (series.minBarLength > 0 && y1 - y0 < series.minBarLength) {
				let offset = series.minBarLength - (y1 - y0);
				if (!pointBaseValueSet) {
					// Keep the base edge
					if (pointValue >= pointBaseValue)
						y0 -= offset;   // Extend to top
					else
						y1 += offset;   // Extend to bottom
				}
				else {
					let halfOffset = dpRound(offset / 2);
					y0 -= halfOffset;   // Equally extend in both directions, maintaining pixel rounding and length
					y1 += offset - halfOffset;
				}
			}
			let barWidth = x1 - x0;
			let lineWidth = series.lineWidth || 0;
			let d = "M " + (rx0 + lineWidth / 2) + "," + (y0 + lineWidth / 2) +
				" L " + (rx1 - lineWidth / 2) + "," + (y0 + lineWidth / 2) +
				" L " + (rx1 - lineWidth / 2) + "," + (y1 - lineWidth / 2) +
				" L " + (rx0 + lineWidth / 2) + "," + (y1 - lineWidth / 2) +
				" L " + (rx0 + lineWidth / 2) + "," + (y0 + lineWidth / 2);
			if (pointMinValue !== pointValue || pointMaxValue !== pointValue) {
				// Add inner bar to the path for min/max value
				let innerBarWidth = Math.max(1 / devicePixelRatio, barWidth / 6);
				if (barWidth / devicePixelRatio % 2 === 0 && innerBarWidth / devicePixelRatio % 2 > 0) {
					// Inner bars will not be centered like this (even/odd), make them 1 dp wider
					innerBarWidth += 1 / devicePixelRatio;
				}
				let middle = dpRound(x0 + barWidth / 2);
				innerBarWidth = dpRound(innerBarWidth / 2) * 2;   // Round to even number of pixels to keep it centered
				x0 = middle - innerBarWidth / 2;
				x1 = middle + innerBarWidth / 2;
				y0 = getY(pointMaxValue, series.secondary);
				y1 = getY(pointMinValue, series.secondary);
				if (!pointBaseValueSet) {
					// Cut out the min/max line from the end of the bar
					// (min/max usually deviate around the value)
					d += " M " + (x0 + lineWidth / 2) + "," + (y1 - lineWidth / 2) +
						" H " + (x1 - lineWidth / 2) +
						" V " + (y0 + lineWidth / 2) +
						" H " + (x0 + lineWidth / 2)
						" Z";
				}
				else {
					// Add the min/max line to the bar
					// (min/max are usually both outside the bar range, like a candlestick chart)
					d += " M " + (x0 + lineWidth / 2) + "," + (y1 - lineWidth / 2) +
						" V " + (y0 + lineWidth / 2) +
						" H " + (x1 - lineWidth / 2) +
						" V " + (y1 - lineWidth / 2)
						" Z";
				}
			}
			return d;
		}

		function createBar(series, isNegativeValue, d) {
			let color = selectColor(series.color) || "black";
			if (series.negativeColor && isNegativeValue)
				color = selectColor(series.negativeColor);

			let bar = SVG.create("path", svgParent, null, {
				"d": d,
				"stroke": series.lineColor || "none",
				"stroke-width": series.lineWidth || 0,
				"stroke-dasharray": series.dashArray || "",
				"fill": color,
				"opacity": series.opacity || 1,
				"clip-path": "url(#" + dataClipId + ")"
			});
			return bar;
		}
	}

	function drawLineSeries(series) {
		let seriesIndex = seriesList.indexOf(series);
		let layerId = "data" + seriesIndex;
		let svgParent = svg[layerId] = SVG.create("g", svg.data, svg[layerId], {
			"data-label": series.label   // Debugging help
		});
		if (hoveredSeriesLabel && hoveredSeriesLabel !== series) {
			svgParent.style.opacity = "0.25";
		}
		else {
			svgParent.style.opacity = "1";
		}

		if (!series._values)
			return;   // Nothing to do, but the layer was created in order

		let points = [];
		let minPoints = [];
		let maxPoints = [];
		let lastTime, lastValue, lastMinValue, lastMaxValue;
		let withMinMax = false;

		let drawCommand, extendLast = false;
		switch (series.lineType) {
			case "step":
				drawCommand = steplineCommand;
				extendLast = true;
				break;
			case "smooth":
				drawCommand = bezierCommand;
				//drawCommand = bezierThroughPointsCommand;
				break;
			default:
				drawCommand = lineCommand;
				break;
		}

		let stackBelowSeries = getStackBelowSeries(series);

		for (let point of series._values) {
			let pointTime = getOffsetPointTime(series, point.time);
			if (!pointTime)
				continue;
			if (pointTime < minTime && points.length === 1) {
				// This point is before the visible time range and we already have one there.
				// Replace the previous point to only keep a single point before the visible time
				// range and speed up rendering a bit.
				points.length = 0;
				minPoints.length = 0;
				maxPoints.length = 0;
			}

			let valueKey = series.valueKey ?? "value";
			let minValueKey = series.minValueKey ?? "min";
			let maxValueKey = series.maxValueKey ?? "max";
			let pointValue = isNumber(point[valueKey]) ? mirrorValue(series, point[valueKey]) : null;
			let [pointMinValue, pointMaxValue] = mirrorMinMax(series, point[minValueKey], point[maxValueKey]);
			if (!isNumber(pointMinValue))
				pointMinValue = pointValue;
			if (!isNumber(pointMaxValue))
				pointMaxValue = pointValue;

			// TimeData aggregation can generate min/max values that do not cover the main value.
			// Since this cannot be seen, we deliberately extend the min/max values to cover the
			// main value to make the existence of the extremes visible.
			if (pointMinValue > pointValue)
				pointMinValue = pointValue;
			if (pointMaxValue < pointValue)
				pointMaxValue = pointValue;

			if (lastTime &&
				(series.interval > 0 && pointTime.getTime() - lastTime.getTime() > series.interval * 1000 * 2.5 || !isSet(pointValue)) &&
				points.length > 0) {
				drawLineSegment(svgParent, drawCommand, series, points.length === 1 && !series.symbol, false, points, minPoints, maxPoints, lastTime, lastValue, lastMinValue, lastMaxValue, series.interval);
				points = [];
				minPoints = [];
				maxPoints = [];
			}
			if (isSet(pointValue)) {
				if (stackBelowSeries.length > 0)
					pointValue += getStackBaseSum(stackBelowSeries, pointTime);

				points.push([getX(pointTime), getY(pointValue, series.secondary)]);
				if (isSet(point[minValueKey]) || isSet(point[maxValueKey]))
					withMinMax = true;
				minPoints.push([getX(pointTime), getY(pointMinValue, series.secondary)]);
				maxPoints.push([getX(pointTime), getY(pointMaxValue, series.secondary)]);
				lastTime = pointTime;
				lastValue = pointValue;
				lastMinValue = pointMinValue;
				lastMaxValue = pointMaxValue;
			}

			if (pointTime > maxTime)
				break;
		}
		if (!withMinMax) {
			minPoints = null;
			maxPoints = null;
		}
		if (points.length > 0)
			drawLineSegment(svgParent, drawCommand, series, points.length === 1 && !series.symbol, extendLast, points, minPoints, maxPoints, lastTime, lastValue, lastMinValue, lastMaxValue, series.interval);
	}

	function drawLineSegment(svgParent, drawCommand, series, extend, extendLast, points, minPoints, maxPoints, lastTime, lastValue, lastMinValue, lastMaxValue, interval) {
		if (extend || extendLast) {
			// Extend single/last point to line of 5 pixels (but at most an interval's length, and at least 1 pixel) to make it visible
			if (isNaN(interval))
				interval = 0;
			let clamp = (min, val, max) => Math.min(Math.max(val, min), max);
			let x;
			if (extendLast) {
				// Extend line to the current time, if not already there or beyond
				// (for timeOffset series from the past in time-aligned plots, data beyond the current time position can exist)
				let nowX = clamp(0, getX(new Date()), dataWidth);
				if (points[points.length - 1][0] < nowX)
					x = nowX;
			}
			else {
				// Extend line between 1 and 5 px from last value
				x = clamp(
					points[points.length - 1][0] + 1,
					getX(new Date(lastTime.getTime() + interval * 1000)),
					points[points.length - 1][0] + 5);
			}
			if (x !== undefined) {
				points.push([x, getY(lastValue, series.secondary)]);
				if (minPoints && maxPoints) {
					minPoints.push([x, getY(lastMinValue, series.secondary)]);
					maxPoints.push([x, getY(lastMaxValue, series.secondary)]);
				}
			}
		}
		let effectiveStacked = stackSeries && !series.doNotStack && (series.secondary ? lineCountSecondary : lineCountPrimary) > 1;
		if (series.filled || effectiveStacked) {
			let yBase = getY(series.secondary ? baseValue2 : baseValue, series.secondary);

			// TODO: finish this; create gradient further up (once, not for each line segment), test with different scales, also use for bars
			//let seriesNum = seriesList.indexOf(series);
			//let gradientId = "plot-" + plotNum + "-gradient-" + seriesNum;
			//let gradient = SVG.create("linearGradient", svg.defs, null, {
			//	"id": gradientId,
			//	"gradientUnits": "userSpaceOnUse",
			//	"x1": "0",
			//	"x2": "0",
			//	"y1": 0,
			//	"y2": dataHeight
			//});
			//SVG.create("stop", gradient, null, {
			//	"offset": "0%",
			//	"stop-color": selectColor(series.color)
			//});
			//SVG.create("stop", gradient, null, {
			//	"offset": yBase / dataHeight,
			//	"stop-color": selectColor(series.color),
			//	"stop-opacity": "0.2"
			//});
			//SVG.create("stop", gradient, null, {
			//	"offset": "100%",
			//	"stop-color": selectColor(series.color)
			//});

			SVG.create("path", svgParent, null, {
				"d": "M " + round(points[0][0]) + "," + round(yBase) +
					" L " + round(points[0][0]) + "," + round(points[0][1]) + " " +
					svgPathData(points, drawCommand, true) +
					" L " + round(points[points.length - 1][0]) + "," + round(yBase) +
					" Z",
				"stroke": "none",
				"fill": selectColor(series.color) || "black",
				//"fill": `url(#${gradientId})`,
				// TODO: fillOpacity can override effectiveStacked but makes the painting hack visible that the stacked areas all reach down to the axis. Either ignore fillOpacity again or do the series area painting properly.
				// TODO: That hack becomes even more visible when hovering a series' label to dim out all other series.
				"opacity": series.fillOpacity || (effectiveStacked ? 1 : (series.opacity || 1) * 0.3),
				"clip-path": "url(#" + dataClipId + ")"
			});
		}
		if (minPoints && maxPoints) {
			SVG.create("path", svgParent, null, {
				"d": svgPathData(minPoints, maxPoints, drawCommand),
				"stroke": "none",
				"fill": selectColor(series.color) || "black",
				"opacity": (series.opacity || 1) * 0.3,
				"clip-path": "url(#" + dataClipId + ")"
			});
		}
		if (effectiveStacked) {
			// Stacked lines are fully filled, no transparency, no outline needed
			let haveStackAboveSeries = seriesList.some(s => s._lineIndex >= 0 && s._lineIndex < series._lineIndex && !!s.mirror === !!series.mirror);
			if (haveStackAboveSeries) {
				// Draw a thin white line between the series, similar to the gap between pie chart segments
				SVG.create("path", svgParent, null, {
					"d": svgPathData(points, drawCommand),
					"stroke": dataBackground,
					"stroke-width": 1,
					"fill": "none",
					"clip-path": "url(#" + dataClipId + ")"
				});
			}
		}
		else {
			SVG.create("path", svgParent, null, {
				"d": svgPathData(points, drawCommand),
				"stroke": selectColor(series.color) || "black",
				"stroke-width": series.lineWidth || 1.5,
				"stroke-dasharray": series.dashArray || "",
				"fill": "none",
				"opacity": series.opacity || 1,
				"clip-path": "url(#" + dataClipId + ")"
			});
		}
		if (series.symbol) {
			points.forEach((point, index) => {
				// Don't draw a symbol if there was no original data
				if ((extend || extendLast) && index === points.length - 1)
					return;
				let size = (series.lineWidth || 1.5) * (series.symbolSize || 2);
				switch (series.symbolType) {
					case "square":
						SVG.create("rect", svgParent, null, {
							"x": round(point[0]) - size,
							"y": round(point[1]) - size,
							"width": 2 * size,
							"height": 2 * size,
							"stroke": selectColor(series.color) || "black",
							"stroke-width": series.symbolFilled ? 0 : series.lineWidth || 1.5,
							"fill": series.symbolFilled ? selectColor(series.color) || "black" : dataBackground,
							"opacity": series.opacity || 1,
							"clip-path": "url(#" + dataClipId + ")"
						});
						break;
					case "triangle":
					case "triangle-down":
						let flip = series.symbolType === "triangle-down" ? -1 : 1;
						SVG.create("path", svgParent, null, {
							"d": svgPathData([
								[point[0] - size * 1.4, point[1] + size * flip],
								[point[0] + size * 1.4, point[1] + size * flip],
								[point[0], point[1] - size * 1.4 * flip]
							], lineCommand) + " Z",
							"stroke": selectColor(series.color) || "black",
							"stroke-width": series.symbolFilled ? 0 : series.lineWidth || 1.5,
							"fill": series.symbolFilled ? selectColor(series.color) || "black" : dataBackground,
							"opacity": series.opacity || 1,
							"clip-path": "url(#" + dataClipId + ")"
						});
						break;
					case "plus":
						SVG.create("path", svgParent, null, {
							"d": svgPathData([
								[point[0] - size * 1.4, point[1]],
								[point[0] + size * 1.4, point[1]]
							], lineCommand) + svgPathData([
								[point[0], point[1] - size * 1.4],
								[point[0], point[1] + size * 1.4]
							], lineCommand),
							"stroke": selectColor(series.color) || "black",
							"stroke-width": series.lineWidth || 1.5,
							"opacity": series.opacity || 1,
							"clip-path": "url(#" + dataClipId + ")"
						});
						break;
					case "cross":
						SVG.create("path", svgParent, null, {
							"d": svgPathData([
								[point[0] - size, point[1] - size],
								[point[0] + size, point[1] + size]
							], lineCommand) + svgPathData([
								[point[0] + size, point[1] - size],
								[point[0] - size, point[1] + size]
							], lineCommand),
							"stroke": selectColor(series.color) || "black",
							"stroke-width": series.lineWidth || 1.5,
							"opacity": series.opacity || 1,
							"clip-path": "url(#" + dataClipId + ")"
						});
						break;
					case "circle":
					default:
						SVG.create("circle", svgParent, null, {
							"cx": round(point[0]),
							"cy": round(point[1]),
							"r": size,
							"stroke": selectColor(series.color) || "black",
							"stroke-width": series.symbolFilled ? 0 : series.lineWidth || 1.5,
							"fill": series.symbolFilled ? selectColor(series.color) || "black" : dataBackground,
							"opacity": series.opacity || 1,
							"clip-path": "url(#" + dataClipId + ")"
						});
						break;
				}
			});
		}
	}

	function svgPathData(points, revPoints, command, skipFirstMove) {
		// Second parameter is optional
		if (typeof revPoints === "function") {
			skipFirstMove = command;
			command = revPoints;
			revPoints = null;
		}

		// Build SVG path for single line
		let d = points.reduce(
			(acc, point, i, a) => i === 0 ?
				(skipFirstMove ? "" : "M " + round(point[0]) + "," + round(point[1])) :
				acc + " " + command(point, i, a),
			"");
		if (revPoints) {
			// Un-reverse points
			revPoints.reverse();

			// Extend to closed area with reversed points for the way back
			d += revPoints.reduce(
				(acc, point, i, a) => i === 0 ?
					"L " + round(point[0]) + "," + round(point[1]) :
					acc + " " + command(point, i, a, true),
				"");
			d += " Z";
		}
		return d;
	}

	// BEGIN: Line segment draw commands

	// Straight line:

	// Creates the line path command.
	//
	// point (array) [x,y]: The current point coordinates.
	// Returns: (string) SVG line path command.
	function lineCommand(point) {
		return "L " + round(point[0]) + " " + round(point[1]);
	}

	// Step line:

	// Creates the line path commands.
	//
	// point (array) [x,y]: The current point coordinates.
	// i (integer): The index of 'point' in the array 'a'. Must be 1 or greater.
	// a (array): The complete array of points coordinates.
	// reverse (boolean, optional): Set true for the way back of the polygon.
	// Returns: (string) SVG line path commands.
	function steplineCommand(point, i, a, reverse) {
		if (!reverse)
			return "H " + round(point[0]) + " V " + round(point[1]);
		else
			return "V " + round(point[1]) + " H " + round(point[0]);
	}

	// Smooth line averaged:

	var bezier_prev1, bezier_prev2;   // used in functions defined below and called above

	// Creates the bezier curve path command (cubic basis spline, as in d3.curveBasis).
	//
	// point (array) [x,y]: The current point coordinates.
	// i (integer): The index of 'point' in the array 'a'. Must be 1 or greater.
	// a (array): The complete array of points coordinates.
	// Returns: (string) 'C x2,y2 x1,y1 x,y': SVG cubic bezier path command.
	function bezierCommand(point, i, a) {
		let curve = point => "C " +
			round((2 * bezier_prev2[0] + bezier_prev1[0]) / 3) + "," + round((2 * bezier_prev2[1] + bezier_prev1[1]) / 3) + " " +
			round((bezier_prev2[0] + 2 * bezier_prev1[0]) / 3) + "," + round((bezier_prev2[1] + 2 * bezier_prev1[1]) / 3) + " " +
			round((bezier_prev2[0] + 4 * bezier_prev1[0] + point[0]) / 6) + "," + round((bezier_prev2[1] + 4 * bezier_prev1[1] + point[1]) / 6);

		let cmd = "";
		switch (i) {
			case 1:
				bezier_prev1 = a[0];
				break;
			case 2:
				cmd += "L " + round((5 * bezier_prev2[0] + bezier_prev1[0]) / 6) + "," + round((5 * bezier_prev2[1] + bezier_prev1[1]) / 6) + " ";
				// no break
			default:
				cmd += curve(point);
				break;
		}
		bezier_prev2 = bezier_prev1;
		bezier_prev1 = point;

		if (i === a.length - 1) {
			if (i >= 2)
				cmd += " " + curve(bezier_prev1);
			cmd += " L " + round(bezier_prev1[0]) + "," + round(bezier_prev1[1]);
		}
		return cmd;
	}

	// END: Line segment draw commands

	// BEGIN: Smooth line through points

	// Source: https://medium.com/@francoisromain/smooth-a-svg-path-with-cubic-bezier-curves-e37b49d46c74

	// Determines the properties of a line defined by two points.
	//
	// pointA (array) [x,y]: The first point coordinates.
	// pointB (array) [x,y]: The second point coordinates.
	// Returns: (object) { length, angle }: The properties of the line.
	function lineData(pointA, pointB) {
		let dx = pointB[0] - pointA[0];
		let dy = pointB[1] - pointA[1];
		return {
			length: Math.sqrt(Math.pow(dx, 2) + Math.pow(dy, 2)),
			angle: Math.atan2(dy, dx)
		}
	}

	// Determines the position of a bezier control point.
	//
	// current (array) [x, y]: The current point coordinates.
	// previous (array) [x, y]: The previous point coordinates.
	// next (array) [x, y]: The next point coordinates.
	// isEnd (boolean, optional): Sets the direction of the control point.
	// Returns: (array) [x,y]: The coordinates of the control point.
	function controlPoint(current, previous, next, isEnd) {
		// When 'current' is the first or last point of the array, 'previous' or 'next' don't
		// exist. Replace with 'current'.
		let p = previous || current;
		let n = next || current;

		// The smoothing ratio
		const smoothing = 0.2;

		// Properties of the opposed-line
		let o = lineData(p, n);

		// If is end-control-point, add PI to the angle to go backward
		let angle = o.angle + (isEnd ? Math.PI : 0);
		let length = o.length * smoothing;

		// The control point position is relative to the current point
		let x = current[0] + Math.cos(angle) * length;
		let y = current[1] + Math.sin(angle) * length;

		return [x, y];
	}

	// Creates the bezier curve path command.
	//
	// point (array) [x,y]: The current point coordinates.
	// i (integer): The index of 'point' in the array 'a'.
	// a (array): The complete array of points coordinates.
	// Returns: (string) 'C x2,y2 x1,y1 x,y': SVG cubic bezier path command.
	function bezierThroughPointsCommand(point, i, a) {
		// Start control point
		let [cpsX, cpsY] = controlPoint(a[i - 1], a[i - 2], point);

		// End control point
		let [cpeX, cpeY] = controlPoint(point, a[i - 1], a[i + 1], true);

		return "C " + round(cpsX) + "," + round(cpsY) + " " + round(cpeX) + "," + round(cpeY) + " " + round(point[0]) + "," + round(point[1]);
	}

	// END: Smooth line through points

	// Draws the cursor at the current pointer position or removes the cursor.
	function updateCursor() {
		let cursorOffsetX = padding + valueAxisWidth;
		if (!svg.cursor && isSet(pointerX)) {
			svg.cursor = SVG.create("g", svg.svg, null, {
				"class": "layer-cursor",
				"transform": "translate(" + cursorOffsetX + " " + (padding + headerHeight) + ")",   // same as data layer
				"pointer-events": "none"
			});
		}
		else if (svg.cursor && !isSet(pointerX)) {
			svg.cursor.remove();
			delete svg.cursor;
		}
		if (!svg.cursor)
			return;

		svg.cursor.replaceChildren();

		let pointerTime = getTime(pointerX);
		let cursors = [];

		// Collect all cursor values.
		for (let i = 0; i < seriesList.length; i++) {
			let series = seriesList[i];
			if (series.hidden || series.inAxis || !series._values)
				continue;
			if (isNaN(getY(0, series.secondary)))
				continue;   // No Y scaling available at the moment

			let nearestPoint, nearestPointTime;
			for (let point of series._values) {
				let pointTime = getOffsetPointTime(series, point.time);
				if (!pointTime)
					continue;

				if (pointTime > pointerTime)
					break;
				nearestPoint = point;
				nearestPointTime = pointTime;
			}
			if (!isSet(nearestPoint))
				continue;

			let valueKey = series.valueKey ?? "value";
			let baseValueKey = series.baseValueKey ?? "base";
			let pointBaseValueSet = isNumber(nearestPoint[baseValueKey]);
			let pointValue = isNumber(nearestPoint[valueKey]) ? nearestPoint[valueKey] : null;
			let pointBaseValue = pointBaseValueSet ? mirrorValue(series, nearestPoint[baseValueKey]) : series.secondary ? baseValue2 : baseValue;
			if (!isSet(pointValue))
				continue;

			let layoutPointValue = mirrorValue(series, pointValue);
			let stackBelowSeries = getStackBelowSeries(series);
			if (stackBelowSeries.length > 0)
				layoutPointValue += getStackBaseSum(stackBelowSeries, nearestPointTime);

			let pointX = Math.max(0, dpRound(getX(nearestPointTime)));
			let y = getY(layoutPointValue, series.secondary);

			let valueFormatter = series.secondary ? formatValueForCursor2 : formatValueForCursor;
			let valueText = valueFormatter ? valueFormatter(pointValue) :
				GraphicTools.formatNumber(pointValue, -6, 4);
			let textWidth = Math.ceil(GraphicTools.getTextWidth(valueText, fontSize, fontFamily))
			let height = Math.ceil(fontSize * 1.2 / 2) * 2;

			let isNegativeValue = mirrorValue(series, pointValue) < pointBaseValue;
			let color = selectColor(series.color) || "black";
			if (series.negativeColor && isNegativeValue)
				color = selectColor(series.negativeColor);
			if (series.opacity < 1)
				color = GraphicTools.blendColor(dataBackground, color, series.opacity);

			cursors.push({
				pointX,
				pointTime: nearestPointTime,
				y,
				valueText,
				textWidth,
				height,
				color,
				index: i
			});
		}
		if (cursors.length === 0)
			return;

		// Resolve collisions between cursor boxes and keep all boxes completely within the data height
		GraphicTools.avoidCollisions(cursors, 0, dataHeight);

		// Move the cursor to the closest series point time
		let x = Math.max(...cursors.map(c => c.pointX));
		let cursorTime = Math.max(...cursors.map(c => c.pointTime));
		SVG.create("line", svg.cursor, null, {
			"x1": x + 0.5,
			"y1": 0,
			"x2": x + 0.5,
			"y2": dataHeight,
			"stroke": axisColor,
			"stroke-width": 1,
			"stroke-dasharray": "3 2",
			"clip-path": "url(#" + dataClipId + ")"
		});

		// Draw cursor time
		let tickStart = dataHeight + (axisLine ? 1 : 0);
		let tickEnd = tickStart + axisTickLength;
		let labelStart = tickEnd + axisTickSpacing;

		let timeStr = cursorTimeFormat(new Date(cursorTime)).replace("|", "");
		let timeWidth = Math.ceil(GraphicTools.getTextWidth(timeStr, fontSize, fontFamily)) + 2;
		if (x - timeWidth / 2 < -cursorOffsetX)
			x = -cursorOffsetX + timeWidth / 2;
		if (x + timeWidth / 2 > width - cursorOffsetX)
			x = width - cursorOffsetX - timeWidth / 2;
		// Add padding around time to separate from time axis text, after range limiting to not keep the padding at the axis end
		timeWidth += 28;

		SVG.create("rect", svg.cursor, null, {
			"x": x - timeWidth / 2,
			"y": labelStart - 1,
			"width": timeWidth,
			"height": timeAxisHeight + 2,
			"stroke": "none",
			"fill": getAxisBackground()
		});
		let timeText = SVG.create("text", svg.cursor, null, {
			"x": x,
			"y": labelStart,
			"dominant-baseline": "hanging",
			"text-anchor": "middle",
			"fill": axisColor,
			"font-family": fontFamily,
			"font-size": fontSize + "px",
			"font-weight": "700"
		});
		timeText.textContent = timeStr;

		// Draw the cursor values
		for (let cursor of cursors) {
			let pointX = cursor.pointX;
			let y = cursor.y;
			let valueText = cursor.valueText;
			let textWidth = cursor.textWidth;
			let height = cursor.height;
			let color = cursor.color;

			let isLeftSide = x / dataWidth >= 0.75;
			let dx = 0;
			if (isLeftSide)
				dx = -6 * 2 - (textWidth + 5);

			let top = dpRound(y - height / 2) - 0.5;
			let bottom = top + height + 1;
			let left = pointX + 6 - 0.5 + dx;
			let right = left + textWidth + 5;
			let middle = (top + bottom) / 2;
			let arrowWidth = 5;
			let arrowHeight = 8;
			let pathData = isLeftSide ?
				`M${left},${top} L${right},${top} L${right},${middle - arrowHeight / 2} L${right + arrowWidth},${middle} L${right},${middle + arrowHeight / 2} L${right},${bottom} L${left},${bottom} Z` :
				`M${left},${top} L${right},${top} L${right},${bottom} L${left},${bottom} L${left},${middle + arrowHeight / 2} L${left - arrowWidth},${middle} L${left},${middle - arrowHeight / 2} Z`
			SVG.create("path", svg.cursor, null, {
				"d": pathData,
				"stroke": dataBackground,
				"stroke-width": 1,
				"fill": color,
				"style": "filter: drop-shadow(0 1px 1px rgb(0, 0, 0, 0.2));"
			});
			let labelText = SVG.create("text", svg.cursor, null, {
				"x": pointX + 6 + 2 + dx,
				"y": dpRound(y + 1),
				"dominant-baseline": "middle",
				"text-anchor": "start",   // or "end"
				"fill": GraphicTools.getTextColor(color),
				"font-family": fontFamily,
				"font-size": fontSize + "px"
			});
			labelText.textContent = valueText;
		}
	}

	function getX(time) {
		let r;
		if (useMonthInterval) {
			let timeMonths = timeMillisecondsToMonths(time.getTime());
			let minTimeMonths = timeMillisecondsToMonths(minTime.getTime());
			let maxTimeMonths = timeMillisecondsToMonths(maxTime.getTime());
			r = (timeMonths - minTimeMonths) / (maxTimeMonths - minTimeMonths);
		}
		else {
			r = (time.getTime() - minTime.getTime()) / (maxTime.getTime() - minTime.getTime());
		}
		//r = Math.pow(r, 2);
		// TODO: Cut off the left 20% of the 0..1 range to avoid all values falling onto each other at the left end
		// Distribute the time over one pixel less than the dataWidth to keep both the left and the
		// right edge line visible and exactly within the available space.
		return r * (dataWidth - 1);
	}

	function getTime(x) {
		let r = x / (dataWidth - 1);
		//r = Math.pow(r, 1 / 2);
		if (useMonthInterval) {
			let minTimeMonths = timeMillisecondsToMonths(minTime.getTime());
			let maxTimeMonths = timeMillisecondsToMonths(maxTime.getTime());
			return timeMonthsToMs((r * (maxTimeMonths - minTimeMonths)) + minTimeMonths);
		}
		return new Date((r * (maxTime.getTime() - minTime.getTime())) + minTime.getTime());
	}

	function getY(value, secondary) {
		let min = secondary ? minValue2 : minValue;
		let max = secondary ? maxValue2 : maxValue;
		let lbase = secondary ? logBase2 : logBase;
		let pexp = secondary ? powExp2 : powExp;
		if (lbase >= 2 && min > 0 && max > 0) {
			value = Math.log(value) / Math.log(lbase);
			min = Math.log(min) / Math.log(lbase);
			max = Math.log(max) / Math.log(lbase);
		}
		let rval = (value - min) / (max - min);
		if (pexp !== 1)
			rval = rval >= 0 ? Math.pow(rval, pexp) : 0;
		return dataHeight - rval * dataHeight;
	}

	function getValue(y, secondary) {
		let min = secondary ? minValue2 : minValue;
		let max = secondary ? maxValue2 : maxValue;
		let lbase = secondary ? logBase2 : logBase;
		let pexp = secondary ? powExp2 : powExp;
		if (lbase >= 2 && min > 0 && max > 0) {
			y = Math.pow(lbase, y);
			min = Math.pow(lbase, min);
			max = Math.pow(lbase, max);
		}
		let rval = (dataHeight - y) / dataHeight * (max - min);
		if (pexp !== 1)
			rval = rval >= 0 ? Math.pow(rval, 1 / pexp) : 0;
		return rval + min;
	}

	function getOffsetPointTime(series, time) {
		if (series.timeOffset) {
			if (currentMonth) {
				// Single aligned month is displayed
				let monthDiff = currentMonth - (time.getFullYear() * 12 + time.getMonth());
				if (monthDiff !== series.timeOffset)
					return;   // Broke out of month, that's up to another series
			}
			time = timeSpanInterval.getOffsetUnaligned(time, series.timeOffset);
		}
		return time;
	}

	// Drawn value of a data value, negated for mirrored series
	function mirrorValue(series, value) {
		return series.mirror && isNumber(value) ? -value : value;
	}

	// Drawn [min, max] of a data point, swapped for mirrored series
	function mirrorMinMax(series, min, max) {
		return series.mirror ? [mirrorValue(series, max), mirrorValue(series, min)] : [min, max];
	}

	// Mirrored series form their own stack
	function getStackBelowSeries(series) {
		if (!stackSeries || series.doNotStack)
			return [];
		return seriesList.filter(s => !s.doNotStack && !!s.mirror === !!series.mirror && (series.bar ?
			s._barIndex > series._barIndex :
			s._lineIndex > series._lineIndex));
	}

	function getStackBaseSum(stackBelowSeries, pointTime) {
		let sum = 0;
		stackBelowSeries.forEach(s => {
			let otherPoint = s._values?.find(p => getOffsetPointTime(s, p.time)?.getTime() === pointTime?.getTime());
			if (otherPoint) {
				let otherValue = mirrorValue(s, otherPoint[s.valueKey ?? "value"]);
				if (isNumber(otherValue))
					sum += otherValue;
			}
		});
		return sum;
	}

	function round(v) {
		return Math.round(v * 1000) / 1000;
	}

	function dpRound(v) {
		return Math.round(v * devicePixelRatio) / devicePixelRatio;
	}
	// TODO: Also provide the offset of half a device pixel for crisp line drawing, replace all "+ 0.5" with this - or does it rather come from the 1.0px stroke width?

	function isSet(v) {
		return v !== undefined && v !== null;
	}

	function isNumber(x) {
		return typeof x === "number" && !isNaN(x);
	}

	function checkNumber(x, defaultValue) {
		return isNumber(x) ? x : defaultValue;
	}

	function checkPositiveNumberOrZero(x, defaultValue) {
		return isNumber(x) && x >= 0 ? x : defaultValue;
	}

	function checkPositiveNumber(x, defaultValue) {
		return isNumber(x) && x > 0 ? x : defaultValue;
	}

	// Converts a time in milliseconds to fractional months.
	function timeMillisecondsToMonths(timeMs) {
		let date = new Date(timeMs);
		let year = date.getFullYear();
		let monthIndex = date.getMonth();
		let timeMonth = year * 12 + monthIndex;
		let msInMonth = daysInMonth(year, monthIndex) * 86400 * 1000;
		let timeMsPart = ((((date.getDate() - 1) * 24 + date.getHours()) * 60 + date.getMinutes()) * 60 + date.getSeconds()) * 1000 + date.getMilliseconds();
		return timeMonth + timeMsPart / msInMonth;
	}

	// Converts a time in fractional months to milliseconds.
	function timeMonthsToMs(timeMonths) {
		let timeMonth = Math.trunc(timeMonths);
		let year = Math.trunc(timeMonth / 12);
		let monthIndex = timeMonth % 12;
		let msInMonth = daysInMonth(year, monthIndex) * 86400 * 1000;
		let timeMsPart = Math.round((timeMonths - timeMonth) * msInMonth);
		return new Date(year, monthIndex, 1, 0, 0, 0, timeMsPart);
	}

	// Returns the number of days in the specified month.
	function daysInMonth(year, monthIndex) {
		return new Date(year, monthIndex + 1, 0).getDate();
	}
}
