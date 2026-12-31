// Publish functions
window.HeatMap = HeatMap;

let nextHeatMapNum = 1;

// Creates a new heat map element inside the container.
//
// container: The HTML element.
// options: Object with the following keys:
// - width: The width of the heat map element in pixels.
// - height: The height of the heat map element in pixels.
// - padding: The padding around the outside borders in pixels. Default: 0.
// - fontFamily: The font family. Default: Body font family.
// - fontSize: The font size relative to the body font. Default: 1.
// - verticalHeaders: Shows column headers in vertical text.
// - columnInterval: The interval of the columns in seconds. Integral multiples of 30 days are treated as months.
// - rowInterval: The interval of the rows in seconds. Integral multiples of 30 days are treated as months.
// - rowCount: The number of displayed rows.
// - gap: The gap between cells in pixels. Default: 1.
// - alignTimeSpan: Indicates whether the rows time span is aligned at full intervals.
// - currentTimeOverride: If set, overrides the current time and disables automatic time updates.
// - minValue: If set, the minimum value of the value range; otherwise automatic scaling is used.
// - maxValue: If set, the maximum value of the value range; otherwise automatic scaling is used.
// - minColor: The color of the minimum value.
// - maxColor: The color of the maximum value.
// - largeColorArc: Indicates whether the colors are blended along the large color hue arc.
// - powExp: The exponent of the powered scale of the values.
// - showValues: Indicates whether the values are displayed in the cells.
// - showKey: Indicates whether the key is displayed.
// - unit: The unit label of the value key.
// - aggregateColumn: The type of the additional aggregation column. Supported values: "", "avg", "max", "median", "min", "sum".
// - aggregateRow: The type of the additional aggregation row. Supported values: "", "avg", "max", "median", "min", "sum".
// - dataBackground: The background of the heat map data area.
// - axisColor: The color of the time and data axis.
// - keyColor: The color of the key labels.
// - gridColor: The color of the grid lines between the values.
// - aggregateGridColor: The color of the grid lines between data and aggregate cells.
// - dark: Indicates whether the dark theme is used.
// - seriesList: Array with all series to draw. Each series is an object with the following keys:
//   - label: The series title shown in the top row.
//   - color: The text color of the series.
//   - valueDecimals: The number of decimals to show for numeric values. Default: 0.
//   - valueKey: The name of the property in the data object that contains the value. Default: "value".
//   - _values: Array of values to draw. Each item is an object with the following keys:
//     - time: A Date object representing the value time.
//     - value: The value at that time.
// - _formatter: A function that is called for each displayed value and returns formatting data for that value. Parameters:
//   - series: The series of the current column.
//   - value: The value object of the current cell.
//   - rowIndex: The zero-based index of the current row.
//   - columnIndex: The zero-based index of the current column.
//   The returned objects may contain the following keys:
//   - background: The background color of the cell. Any value supported by the SVG attribute <rect background>.
//   - backgroundOpacity: The opacity of the background of the cell. Value between 0 and 1, defaults to 1.
//   - color: The color of the text. Any value supported by the SVG attribute <text fill>.
function HeatMap(container, options) {
	// Allow calling without "new" keyword
	if (!(this instanceof HeatMap))
		return new HeatMap(container, options);


	// ==================== Private fields ====================

	let heatMapNum = nextHeatMapNum++;
	let svg = {};
	let width, height;
	let padding = 0;
	let innerPadding = 6;   // space between row headers (vertically) / column headers (horizontally) and the heat map cells
	let fontFamily, fontSize;
	let verticalHeaders;
	let columnInterval, rowInterval, rowCount, columnCount, alignTimeSpan;
	let gap, hGap;
	let xGridArray = [], yGridArray = [];
	let currentTimeOverride;
	let minTime, maxTime, minValue, maxValue;
	let powExp = 1;
	let setMinValue, setMaxValue;
	let minColor, maxColor, largeColorArc;
	let showGrid, showValues, showKey, unit;
	let aggregateColumn, aggregateRow;
	let aggregateColumnWeight;
	let dataBackground, axisColor, keyColor, gridColor, aggregateGridColor;
	let darkTheme;
	let seriesList = [];
	let columnHeaderHeight, rowHeaderWidth, keyHeight, dataWidth, dataHeight;
	let rowHeaders, columnHeaders;
	let columnTimeInterval, rowTimeInterval;
	let stepRowTimeInterval, stepRowFactor;
	let updateTimeout;
	let systemTimeOffset = 0;
	let formatter;

	let aggregateLabels = {
		"avg": "Mittelwert",
		"max": "Maximum",
		"median": "Median",
		"min": "Minimum",
		"sum": "Summe"
	};


	// ==================== Object methods ====================

	// Sets new options.
	this.setOptions = newOptions => {
		applyOptions(newOptions);
	};

	// Redraws the heat map with the current options and data.
	this.redraw = redraw;

	// Completely removes the heat map from the container.
	this.remove = () => {
		clearTimeout(updateTimeout);
		while (container.firstChild) {
			container.removeChild(container.lastChild);
		}
	};

	// Gets the current start time of the heat map time range.
	this.getMinTime = () => minTime;

	// Gets the current end time of the heat map time range.
	this.getMaxTime = () => maxTime;

	// Sets the difference of the system time to the server-synchronized time, in milliseconds.
	this.setSystemTimeOffset = offset => {
		systemTimeOffset = checkNumber(offset, 0);
		updateTime();
	};


	// ==================== Initialization ====================

	applyOptions(options, true);

	// Initially set current time and draw everything, repeats regularly
	updateTime();


	// ==================== Private functions ====================

	function applyOptions(options, isInitialization) {
		darkTheme = !!options.dark;   // Set before selecting any color
		width = checkPositiveNumber(options.width, 800);
		height = checkPositiveNumber(options.height, 400);
		padding = checkPositiveNumberOrZero(options.padding, 0);
		fontFamily = options.fontFamily || "";   // Use default page style
		fontSize = checkPositiveNumber(options.fontSize, 0);   // Use default page style
		if (!fontFamily)
			fontFamily = getComputedStyle(document.body)["font-family"];
		fontSize = (fontSize || 1) * +getComputedStyle(document.body)["font-size"].replace("px", "");
		verticalHeaders = !!options.verticalHeaders;
		let timeSpanChanged =
			options.rowInterval !== rowInterval ||
			!!options.alignTimeSpan !== alignTimeSpan ||
			options.currentTimeOverride !== currentTimeOverride;   // mostly true if any Date is set
		rowInterval = checkPositiveNumber(options.rowInterval, 3600);
		rowCount = checkPositiveNumber(options.rowCount, 1);
		if (options.columnInterval) {
			columnInterval = checkPositiveNumber(options.columnInterval, 15 * 60);
		}
		else {
			// Default to a reasonable column interval based on the row interval (should be set anyway)
			if (rowInterval >= 360 * 86400)   // 1 year -> 1 month
				columnInterval = 30 * 86400;
			else if (rowInterval >= 7 * 86400)   // 1 week -> 1 day
				columnInterval = 86400;
			else if (rowInterval >= 86400)   // 1 day -> 1 hour
				columnInterval = 3600;
			else   // minimum: 15 minutes
				columnInterval = 15 * 60;
		}
		seriesList = options.seriesList || [];
		alignTimeSpan = !!options.alignTimeSpan;
		currentTimeOverride = options.currentTimeOverride;
		setMinValue = checkNumber(options.minValue);
		setMaxValue = checkNumber(options.maxValue);
		minColor = GraphicTools.parseColor(selectColor(options.minColor));
		maxColor = GraphicTools.parseColor(selectColor(options.maxColor));
		largeColorArc = !!options.largeColorArc;
		powExp = checkPositiveNumber(options.powExp, 1);
		showGrid = seriesList.length > 1 ? true : !!options.showGrid;
		showValues = showGrid ? true : !!options.showValues;
		showKey = showGrid ? false : options.showKey !== false;
		gap = showGrid ? 1 : checkPositiveNumberOrZero(options.gap, 1);
		unit = options.unit;
		aggregateColumn = showValues ? options.aggregateColumn : "";
		aggregateRow = showValues ? options.aggregateRow : "";
		aggregateColumnWeight = checkPositiveNumber(options.aggregateColumnWeight, 1);
		dataBackground = selectBackgroundColor(options.dataBackground) || selectColor("white;#202020");
		axisColor = selectColor(options.axisColor) || selectColor("black;white");
		keyColor = selectColor(options.keyColor) || selectColor("black;white");
		gridColor = selectColor(options.gridColor) || selectColor("#dddddd;#606060");
		aggregateGridColor = selectColor(options.aggregateGridColor) || selectColor("#606060;#dddddd");
		formatter = options._formatter;

		if (timeSpanChanged && !isInitialization)
			updateTime();
	}

	function selectColor(colorSpec) {
		return GraphicTools.selectColor(colorSpec, "f", darkTheme);
	}

	function selectBackgroundColor(colorSpec) {
		return GraphicTools.selectColor(colorSpec, "b", darkTheme);
	}

	function redraw() {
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

		autoScale();
		updateRowHeaders();
		updateColumnHeaders();

		drawRowHeaders();
		drawColumnHeaders();
		if (showKey)
			drawKey();
		drawData();
		if (showGrid)
			drawGrid();
		updateAccessibleName();
	}

	// Names the heat map by the last visible value of each series.
	function updateAccessibleName() {
		let name = seriesList
			.map(series => {
				let valueKey = series.valueKey ?? "value";
				let lastValue = series._values?.findLast(value =>
					value.time >= minTime && value.time < maxTime && isNumber(value[valueKey]));
				let text = GraphicTools.getValueLabel(lastValue?.[valueKey], unit);
				return series.label ? series.label + ": " + text : text;
			})
			.join(", ");
		// Displayed values are text that must stay accessible, which the contents of an image are not
		SVG.setAccessibleName(svg.svg, name, showValues ? "group" : "img");
	}

	function updateTime() {
		clearTimeout(updateTimeout);

		let now = currentTimeOverride ? currentTimeOverride : new Date(Date.now() - systemTimeOffset);
		let useTimer = !currentTimeOverride;

		rowTimeInterval = new TimeInterval(rowInterval);
		stepRowTimeInterval = rowTimeInterval;
		stepRowFactor = 1;
		if (rowTimeInterval.getCount() > 1 &&
			(rowTimeInterval.getType() === TimeInterval.DAY || rowTimeInterval.getType() === TimeInterval.WEEK)) {
			// There is no fixed grid to align intervals of multiple days or weeks at.
			// Find the end of the current day/week and count intervals back from there.
			stepRowTimeInterval = new TimeInterval(1, rowTimeInterval.getType());
			stepRowFactor = rowTimeInterval.getCount();
		}
		maxTime = now;
		// Only find the end of the interval if the current time is within an interval
		if (!stepRowTimeInterval.isOffset(now, 0))
			maxTime = stepRowTimeInterval.getOffset(now, 1);
		// Week row intervals cannot be aligned
		if (alignTimeSpan && rowTimeInterval.getType() !== TimeInterval.WEEK) {
			let allTimeInterval = new TimeInterval(rowInterval * rowCount);
			if (!allTimeInterval.isOffset(now, 0))
				maxTime = allTimeInterval.getOffset(now, 1);
		}
		minTime = stepRowTimeInterval.getOffset(maxTime, -rowCount * stepRowFactor);
		//console.log("minTime:", minTime.toLocaleString(), "maxTime:", maxTime.toLocaleString());
		if (seriesList.length > 1) {
			columnTimeInterval = undefined;
			columnCount = seriesList.length;
		}
		else {
			columnTimeInterval = new TimeInterval(columnInterval);
			let columnFactor;
			switch (rowTimeInterval.getType()) {
				case TimeInterval.YEAR:
					switch (columnTimeInterval.getType()) {
						case TimeInterval.YEAR:
							columnFactor = 1;
							break;
						case TimeInterval.MONTH:
							columnFactor = 12;
							break;
						case TimeInterval.WEEK:
							columnFactor = 52;
							break;
						case TimeInterval.DAY:
							columnFactor = 366;
							break;
						case TimeInterval.HOUR:
							columnFactor = 24 * 366;
							break;
						case TimeInterval.MINUTE:
							columnFactor = 60 * 24 * 366;
							break;
						case TimeInterval.SECOND:
							columnFactor = 60 * 60 * 24 * 366;
							break;
					}
					break;
				case TimeInterval.MONTH:
					switch (columnTimeInterval.getType()) {
						case TimeInterval.MONTH:
							columnFactor = 1;
							break;
						case TimeInterval.WEEK:
							columnFactor = 5;
							break;
						case TimeInterval.DAY:
							columnFactor = 31;
							break;
						case TimeInterval.HOUR:
							columnFactor = 24 * 31;
							break;
						case TimeInterval.MINUTE:
							columnFactor = 60 * 24 * 31;
							break;
						case TimeInterval.SECOND:
							columnFactor = 60 * 60 * 24 * 31;
							break;
					}
					break;
				case TimeInterval.WEEK:
					switch (columnTimeInterval.getType()) {
						case TimeInterval.WEEK:
							columnFactor = 1;
							break;
						case TimeInterval.DAY:
							columnFactor = 7;
							break;
						case TimeInterval.HOUR:
							columnFactor = 24 * 7;
							break;
						case TimeInterval.MINUTE:
							columnFactor = 60 * 24 * 7;
							break;
						case TimeInterval.SECOND:
							columnFactor = 60 * 60 * 24 * 7;
							break;
					}
					break;
				case TimeInterval.DAY:
					switch (columnTimeInterval.getType()) {
						case TimeInterval.DAY:
							columnFactor = 1;
							break;
						case TimeInterval.HOUR:
							columnFactor = 24;
							break;
						case TimeInterval.MINUTE:
							columnFactor = 60 * 24;
							break;
						case TimeInterval.SECOND:
							columnFactor = 60 * 60 * 24;
							break;
					}
					break;
				case TimeInterval.HOUR:
					switch (columnTimeInterval.getType()) {
						case TimeInterval.HOUR:
							columnFactor = 1;
							break;
						case TimeInterval.MINUTE:
							columnFactor = 60;
							break;
						case TimeInterval.SECOND:
							columnFactor = 60 * 60;
							break;
					}
					break;
				case TimeInterval.MINUTE:
					switch (columnTimeInterval.getType()) {
						case TimeInterval.MINUTE:
							columnFactor = 1;
							break;
						case TimeInterval.SECOND:
							columnFactor = 60;
							break;
					}
					break;
			}
			if (columnFactor > 0)
				columnCount = columnFactor * rowTimeInterval.getCount() / columnTimeInterval.getCount();
			else
				columnCount = 1;
		}

		redraw();

		if (useTimer && maxTime) {
			let ms = maxTime.getTime() - now.getTime() + 100;   // add safety margin into next interval
			if (ms > 0x7fffffff)
				ms = 0x7fffffff;   // timeouts cause trouble above 2^31
			if (document.hidden && ms < 1000)
				ms = 1000;   // avoid queued events at reduced timer frequency in hidden documents
			updateTimeout = setTimeout(updateTime, ms);
		}
	}

	function autoScale() {
		// Set visible value range
		minValue = maxValue = undefined;
		if (seriesList[0]?._values) {
			let series = seriesList[0];
			for (let value of seriesList[0]._values) {
				let valueValue = value[series.valueKey ?? "value"];
				if (value.time >= minTime && value.time <= maxTime && typeof valueValue === "number") {
					if (minValue === undefined || valueValue < minValue)
						minValue = valueValue;
					if (maxValue === undefined || valueValue > maxValue)
						maxValue = valueValue;
				}
			}
		}

		if (setMinValue !== undefined && setMinValue !== null && (setMinValue <= minValue || minValue === undefined))
			minValue = setMinValue;
		if (setMaxValue !== undefined && setMaxValue !== null && (setMaxValue >= maxValue || maxValue === undefined))
			maxValue = setMaxValue;

		if (minValue === undefined) {
			minValue = 0;
			maxValue = 1;
		}
		else if (minValue === maxValue) {
			maxValue = minValue + 1;
		}
	}

	function updateRowHeaders() {
		let timeFormat;
		switch (rowTimeInterval.getType()) {
			case TimeInterval.YEAR:
				timeFormat = new TimeFormat("yyyy");
				break;
			case TimeInterval.MONTH:
				timeFormat = new TimeFormat("MMM yyyy");
				break;
			case TimeInterval.WEEK:
				timeFormat = new TimeFormat("'KW' ww");
				break;
			case TimeInterval.DAY:
				timeFormat = new TimeFormat("ddd, dd.MM.");
				break;
			case TimeInterval.HOUR:
				timeFormat = new TimeFormat("dd.MM. HH'h'");
				break;
			case TimeInterval.MINUTE:
				timeFormat = new TimeFormat("dd.MM. HH:mm");
				break;
		}

		rowHeaders = [];
		rowHeaderWidth = 0;
		for (let r = 0; r < rowCount; r++) {
			let rowStartTime = stepRowTimeInterval.getOffset(maxTime, (r - rowCount) * stepRowFactor);
			let text = timeFormat(rowStartTime);
			rowHeaders.push([rowStartTime, text]);
			let textWidth = Math.ceil(GraphicTools.getTextWidth(text, fontSize, fontFamily));
			if (textWidth > rowHeaderWidth)
				rowHeaderWidth = textWidth;
		}
		if (aggregateRow) {
			let textWidth = Math.ceil(GraphicTools.getTextWidth(aggregateLabels[aggregateRow], fontSize, fontFamily, "bold"));
			if (textWidth > rowHeaderWidth)
				rowHeaderWidth = textWidth;
		}
		rowHeaderWidth += innerPadding;
	}

	function updateColumnHeaders() {
		columnHeaders = [];
		let maxTextWidth = 0;
		let visibleTextCount = 0;
		if (seriesList.length > 1) {
			seriesList.forEach(series => {
				columnHeaders.push(series.label || "");
			});
		}
		else {
			for (let c = 0; c < columnCount; c++) {
				let mod = 100000, modNext = 100000;
				let offset = 0;
				switch (columnTimeInterval.getType()) {
					case TimeInterval.MONTH:
						mod = 12;
						offset = 1;
						break;
					case TimeInterval.WEEK:
						offset = 1;
						break;
					case TimeInterval.DAY:
						modNext = 12;
						offset = 1;
						break;
					case TimeInterval.HOUR:
						mod = 24;
						break;
					case TimeInterval.MINUTE:
						mod = 60;
						modNext = 24;
						break;
					case TimeInterval.SECOND:
						mod = 60;
						modNext = 60;
						break;
				}
				let text, suffix = "";
				if (rowTimeInterval.getType() === TimeInterval.MONTH)
					suffix = ".";
				else if (rowTimeInterval.getType() === TimeInterval.DAY && columnInterval < 86400)
					suffix = "h";
				// Let column header texts loop up to 3 times, then limit to parent level's start times
				if ((columnCount * columnTimeInterval.getCount()) / mod <= 3) {
					// A column spans up to 3 full intervals
					if (rowTimeInterval.getType() === TimeInterval.WEEK && columnInterval === 86400)
						text = TimeFormat.getShortWeekDays()[(c + 1) % 7];
					else
						text = (((c * columnTimeInterval.getCount()) % mod) + offset) + suffix;
				}
				else if ((c * columnTimeInterval.getCount()) % mod === 0) {
					// A column spans more than 3 full intervals and this is at an "even" stop
					let val = (c * columnTimeInterval.getCount()) / mod % modNext;
					if (rowTimeInterval.getType() === TimeInterval.WEEK)
						text = TimeFormat.getShortWeekDays()[(val + 1) % 7];
					else
						text = val;
				}
				else {
					text = "";
				}
				if (text !== "") {
					visibleTextCount++;
					let textWidth = Math.ceil(GraphicTools.getTextWidth(text, fontSize, fontFamily));
					if (textWidth > maxTextWidth)
						maxTextWidth = textWidth;
				}
				columnHeaders.push(text);
			}
		}
		if (verticalHeaders) {
			columnHeaderHeight = Math.max(...columnHeaders.map(t => Math.ceil(GraphicTools.getTextWidth(t, fontSize, fontFamily))));
			if (aggregateColumn) {
				let aggColWidth = Math.ceil(GraphicTools.getTextWidth(aggregateLabels[aggregateColumn], fontSize, fontFamily));
				if (aggColWidth > columnHeaderHeight)
					columnHeaderHeight = aggColWidth;
			}
			if (seriesList.length <= 1)
				maxTextWidth = fontSize;
		}
		else {
			columnHeaderHeight = fontSize;
		}
		columnHeaderHeight += innerPadding;

		keyHeight = showKey ? Math.ceil(fontSize * 1.2) + innerPadding : 0;   // add space for font descender
		dataWidth = width - 2 * padding - rowHeaderWidth - (showGrid ? 2 * gap : 0);
		dataHeight = height - 2 * padding - columnHeaderHeight - (showGrid ? 2 * gap : 0) - keyHeight;

		let realRowCount = rowCount + (aggregateRow ? 1 : 0);
		let realColumnCount = columnCount + (aggregateColumn ? 1 : 0);

		hGap = gap;
		while (hGap > 0 && dataWidth / realColumnCount - hGap < 4) {
			hGap--;
		}

		let columnWeights = [];
		for (let c = 0; c < realColumnCount; c++) {
			if (seriesList.length > 1) {
				if (c === columnCount)
					columnWeights[c] = aggregateColumnWeight;   // Ignore invalid values (NaN)
				else
					columnWeights[c] = +seriesList[c].weight || 1;   // Ignore invalid values (NaN)
			}
			else {
				columnWeights[c] = 1;
			}
		}
		xGridArray.length = 0;
		let columnWeightAcc = 0;
		let columnWeightSum = columnWeights.reduce((prev, curr) => prev + curr, 0);
		for (let c = 0; c <= realColumnCount; c++) {
			// Calculate column widths equally by index position
			//xGridArray[c] = dpRound(c / realColumnCount * (dataWidth + hGap));
			// Calculate column widths by weights
			xGridArray[c] = dpRound(columnWeightAcc / columnWeightSum * (dataWidth + hGap));
			columnWeightAcc += columnWeights[c];
		}
		yGridArray.length = 0;
		for (let r = 0; r <= realRowCount; r++) {
			yGridArray[r] = dpRound(r / realRowCount * (dataHeight + gap));
		}

		if (seriesList.length <= 1) {
			let widthFactor = maxTextWidth * 1.1 * visibleTextCount / dataWidth;
			let keepEvery = Math.ceil(widthFactor);
			while (!Number.isInteger(visibleTextCount / keepEvery) && keepEvery < visibleTextCount) {
				keepEvery++;
			}
			if (keepEvery >= visibleTextCount)
				keepEvery = Math.ceil(widthFactor);   // Can't find an even factor, use raw calculated value
			if (keepEvery > 1) {
				// Remove every nth label text
				let phase = 0;
				for (let i = 0; i < columnHeaders.length; i++) {
					if (columnHeaders[i] !== "") {
						if (phase > 0)
							columnHeaders[i] = "";
						phase = (phase + 1) % keepEvery;
					}
				}
			}
		}
	}

	function drawRowHeaders() {
		svg.rowHeaders = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + padding + " " + (padding + columnHeaderHeight + (showGrid ? gap : 0)) + ")"
		});

		let realRowCount = rowCount + (aggregateRow ? 1 : 0);
		let x = rowHeaderWidth - innerPadding;
		for (let r = 0; r < realRowCount; r++) {
			let y = Math.ceil((r + 0.5) / realRowCount * (dataHeight + gap) - gap / 2);   // ceil: Prefer position further down
			let text = SVG.create("text", svg.rowHeaders, null, {
				"x": x,
				"y": y,
				"dominant-baseline": "middle",
				"text-anchor": "end",
				"fill": axisColor,
				"font-family": fontFamily,
				"font-size": fontSize + "px"
			});
			if (r < rowCount) {
				text.textContent = rowHeaders[r][1];
			}
			else if (r === rowCount) {
				text.textContent = aggregateLabels[aggregateRow];
				text.setAttribute("font-weight", "bold");
			}
		}
	}

	function drawColumnHeaders() {
		svg.columnHeaders = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + (padding + rowHeaderWidth + (showGrid ? gap : 0)) + " " + padding + ")"
		});

		let realColumnCount = columnCount + (aggregateColumn ? 1 : 0);
		for (let c = 0; c < realColumnCount; c++) {
			let text;
			let x = (xGridArray[c] + xGridArray[c + 1] - hGap) / 2;
			if (verticalHeaders) {
				let g = SVG.create("g", svg.columnHeaders, null, {
					"transform": "translate(" + x + ", " + (columnHeaderHeight - innerPadding) + ")"
				});
				text = SVG.create("text", g, null, {
					"dominant-baseline": "middle",
					"fill": axisColor,
					"font-family": fontFamily,
					"font-size": fontSize + "px",
					"transform": "rotate(-90)"
				});
			}
			else {
				text = SVG.create("text", svg.columnHeaders, null, {
					"x": x,
					"y": 0,
					"dominant-baseline": "hanging",
					"text-anchor": "middle",
					"fill": axisColor,
					"font-family": fontFamily,
					"font-size": fontSize + "px"
				});
			}
			if (c < columnCount) {
				text.textContent = columnHeaders[c];
			}
			else if (c === columnCount) {
				text.textContent = aggregateLabels[aggregateColumn];
				text.setAttribute("font-weight", "bold");
			}
		}
	}

	function drawKey() {
		svg.key = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + (padding + rowHeaderWidth) + " " + (padding + columnHeaderHeight + dataHeight) + ")"
		});

		let valueDecimals = seriesList[0]?.valueDecimals ?? 0;
		let minText = GraphicTools.formatNumber(minValue, valueDecimals);
		let maxText = GraphicTools.formatNumber(maxValue, valueDecimals) + (unit ? " " + unit : "");
		let minTextWidth = Math.ceil(GraphicTools.getTextWidth(minText, fontSize, fontFamily));
		let maxTextWidth = Math.ceil(GraphicTools.getTextWidth(maxText, fontSize, fontFamily));

		let yOffset = Math.ceil(fontSize * 0.2);
		let height = dpRound(fontSize * 0.75);
		let rectWidth = Math.max(40, Math.min(Math.min(dataWidth * 0.5, 150), dataWidth - 2 * innerPadding - minTextWidth - maxTextWidth));

		let gradId = "heatmap-" + heatMapNum + "-key-grad";
		let keyGrad = SVG.create("linearGradient", svg.defs, null, {
			"id": gradId
		});
		// SVG doesn't support color gradients by hue, so we calculate the gradient stop every 5%
		// and let the rest blend as usual. It's not perfect but nearly indistinguishable.
		for (let offset = 0; offset <= 100; offset += 5) {
			SVG.create("stop", keyGrad, null, {
				"offset": offset + "%",
				"stop-color": getColor(Math.pow(offset / 100, powExp))
			});
		}

		let x = dataWidth;
		let maxTextEl = SVG.create("text", svg.key, null, {
			"x": x,
			"y": keyHeight - yOffset - height * 0.35,
			"dominant-baseline": "middle",
			"text-anchor": "end",
			"fill": keyColor,
			"font-family": fontFamily,
			"font-size": fontSize + "px"
		});
		maxTextEl.textContent = maxText;

		x -= maxTextWidth + innerPadding + rectWidth;
		SVG.create("rect", svg.key, null, {
			"x": x,
			"y": keyHeight - yOffset - height,
			"width": rectWidth,
			"height": height,
			"stroke": "none",
			"fill": "url(#" + gradId + ")"
		});

		x -= innerPadding;
		let minTextEl = SVG.create("text", svg.key, null, {
			"x": x,
			"y": keyHeight - yOffset - height * 0.35,
			"dominant-baseline": "middle",
			"text-anchor": "end",
			"fill": keyColor,
			"font-family": fontFamily,
			"font-size": fontSize + "px"
		});
		minTextEl.textContent = minText;
	}

	function drawData() {
		svg.data = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + (padding + rowHeaderWidth + (showGrid ? gap : 0)) + " " + (padding + columnHeaderHeight + (showGrid ? gap : 0)) + ")"
		});

		svg.dataBackground = SVG.create("rect", svg.data, null, {
			"x": 0,
			"y": 0,
			"width": dataWidth,
			"height": dataHeight,
			"fill": dataBackground
		});

		let realRowCount = rowCount + (aggregateRow ? 1 : 0);
		let cellValues = [];

		for (let seriesIndex = 0; seriesIndex < seriesList.length; seriesIndex++) {
			let series = seriesList[seriesIndex];
			if (series._values) {
				let paintedTimes = new Set();
				for (let value of series._values) {
					// Align arbitrary times with the column grid
					let valueTime;
					if (seriesList.length > 1)
						valueTime = rowTimeInterval.getOffset(value.time);
					else
						valueTime = columnTimeInterval.getOffset(value.time);

					if (valueTime < minTime || valueTime >= maxTime)
						continue;   // Out of the visible range
					if (paintedTimes.has(valueTime.getTime()))
						continue;   // Already painted that cell (happens with unaligned/high-res source data)
					paintedTimes.add(valueTime.getTime());

					let rowIndex, rowStartTime, columnIndex;
					for (let r = rowCount - 1; r >= 0; r--) {
						if (rowHeaders[r][0] <= valueTime) {
							rowIndex = r;
							rowStartTime = rowHeaders[r][0];
							break;
						}
					}
					if (seriesList.length > 1)
						columnIndex = seriesIndex;
					else
						columnIndex = columnTimeInterval.getDifference(rowStartTime, valueTime, false);
					// TODO: Above 3rd argument inUtc=false should fix DST transition display, but it's off by 1 hour (1h late for CET->CEST), so maybe it's not the best solution. Needs further analysis during next transitions.

					let format;
					if (typeof formatter === "function") {
						format = formatter(series, value, rowIndex, columnIndex);
					}

					let valueValue = value[series.valueKey ?? "value"];
					let cellIndex = rowIndex * columnCount + columnIndex;
					cellValues[cellIndex] = valueValue;
					if (!showGrid) {
						let cell = addColorCell(rowIndex, columnIndex, valueValue, format);
						if (!showValues) {
							// TODO: Poor man's cursor text, has to be replaced with something better
							let title = SVG.create("title", cell);
							title.textContent = valueTime.toLocaleString() + "\n" + GraphicTools.formatNumber(valueValue, -6, 4);
						}
					}
					if (showValues)
						addValueText(rowIndex, columnIndex, valueValue, series.valueDecimals ?? 0, series.Color, "", format);
				}
			}
		}

		if (aggregateColumn) {
			let decimals = Math.max(...seriesList.map(s => Math.abs(s.valueDecimals ?? 0)));
			if (seriesList.every(s => !(s.valueDecimals > 0)))
				decimals = -decimals;

			for (let r = 0; r < rowCount; r++) {
				let rowValues = [];
				for (let c = 0; c < columnCount; c++) {
					let cellIndex = r * columnCount + c;
					let value = cellValues[cellIndex];
					if (value !== undefined)
						rowValues.push(value);
				}
				if (rowValues.length === 0)
					continue;   // No values in this row

				let aggregateValue = aggregateValues(aggregateColumn, rowValues);
				if (!showGrid && aggregateColumn !== "sum")
					addColorCell(r, columnCount, aggregateValue);
				addValueText(r, columnCount, aggregateValue, decimals, axisColor, "bold");
			}
		}
		if (aggregateRow) {
			for (let c = 0; c < columnCount; c++) {
				let columnValues = [];
				for (let r = 0; r < rowCount; r++) {
					let cellIndex = r * columnCount + c;
					let value = cellValues[cellIndex];
					if (value !== undefined)
						columnValues.push(value);
				}
				if (columnValues.length === 0)
					continue;   // No values in this column

				let aggregateValue = aggregateValues(aggregateRow, columnValues);
				if (!showGrid && aggregateRow !== "sum")
					addColorCell(rowCount, c, aggregateValue);
				let decimals;
				if (seriesList.length > 1)
					decimals = seriesList[c].valueDecimals ?? 0;
				else
					decimals = seriesList[0].valueDecimals ?? 0;
				addValueText(rowCount, c, aggregateValue, decimals, axisColor, "bold");
			}
		}

		function addColorCell(rowIndex, columnIndex, value, format) {
			let x0 = xGridArray[columnIndex];
			let x1 = xGridArray[columnIndex + 1] - hGap;
			let y0 = yGridArray[rowIndex];
			let y1 = yGridArray[rowIndex + 1] - gap;
			let rect = SVG.create("rect", svg.data, null, {
				"x": x0,
				"y": y0,
				"width": x1 - x0,
				"height": y1 - y0,
				"stroke": "none",
				"fill": isSet(value) ? getColor(getRelValue(value)) : "none"
			});
			return rect;
		}

		function addValueText(rowIndex, columnIndex, value, decimals, color, fontWeight, format) {
			let rect;
			if (format) {
				let x0 = xGridArray[columnIndex];
				let x1 = xGridArray[columnIndex + 1] - hGap;
				let y0 = yGridArray[rowIndex];
				let y1 = yGridArray[rowIndex + 1] - gap;
				rect = SVG.create("rect", svg.data, null, {
					"x": x0,
					"y": y0,
					"width": x1 - x0,
					"height": y1 - y0,
					"stroke": "none",
					"fill": format.background ?? "none",
					"opacity": format.backgroundOpacity ?? "1"
				});

				if (format.color)
					color = format.color;
			}

			let valueText = GraphicTools.formatNumber(value, decimals);
			let x = (xGridArray[columnIndex] + xGridArray[columnIndex + 1] - hGap) / 2;
			let y = Math.ceil((rowIndex + 0.5) / realRowCount * (dataHeight + gap) - gap / 2);   // ceil: Prefer position further down
			let text = SVG.create("text", svg.data, null, {
				"x": x,
				"y": y,
				"dominant-baseline": "middle",
				"text-anchor": "middle",
				"fill": color || selectColor("black;white"),
				"font-family": fontFamily,
				"font-size": fontSize + "px",
				"font-weight": fontWeight
			});
			text.textContent = valueText;

			if (rect && text) {
				let group = SVG.create("g", svg.data);
				group.appendChild(rect);
				group.appendChild(text);
				return group;
			}
			return rect ?? text;
		}
	}

	function drawGrid() {
		svg.grid = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + (padding + rowHeaderWidth) + " " + (padding + columnHeaderHeight) + ")"
		});
		if (aggregateRow || aggregateColumn) {
			svg.grid2 = SVG.create("g", svg.svg, null, {
				"transform": "translate(" + (padding + rowHeaderWidth) + " " + (padding + columnHeaderHeight) + ")"
			});
		}

		for (let r = 0; r < yGridArray.length; r++) {
			let y = yGridArray[r] + gap / 2;
			let parent = svg.grid;
			let color = gridColor;
			if (aggregateRow && r === rowCount) {
				color = aggregateGridColor;
				parent = svg.grid2;
			}
			SVG.create("line", parent, null, {
				"x1": 0,
				"y1": y,
				"x2": dataWidth + 2 * gap,   // dataWidth/Height are excluding outer border, we also need it here
				"y2": y,
				"stroke": color
			});
		}
		for (let c = 0; c < xGridArray.length; c++) {
			let x = xGridArray[c] + hGap / 2;
			let parent = svg.grid;
			let color = gridColor;
			if (aggregateColumn && c === columnCount) {
				color = aggregateGridColor;
				parent = svg.grid2;
			}
			SVG.create("line", parent, null, {
				"x1": x,
				"y1": 0,
				"x2": x,
				"y2": dataHeight + 2 * gap,
				"stroke": color
			});
		}
	}

	function getRelValue(value) {
		return Math.pow((value - minValue) / (maxValue - minValue), powExp);
	}

	function getColor(relValue) {
		if (window.Color) {
			// Use advanced color support if available
			return Color(minColor).blendByHueWith(maxColor, relValue, true, largeColorArc).toCSS();
		}
		// Fall back to built-in simple RGB blending
		return GraphicTools.blendColor(minColor, maxColor, relValue);
	}

	function dpRound(v) {
		return Math.round(v * devicePixelRatio) / devicePixelRatio;
	}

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

	function aggregateValues(fn, values) {
		switch (fn) {
			case "avg":
				return values.reduce((prev, curr) => prev + curr, 0) / values.length;
			case "max":
				return Math.max(...values);
			case "median":
				return median(values);
			case "min":
				return Math.min(...values);
			case "sum":
				return values.reduce((prev, curr) => prev + curr, 0);
		}
	}

	// Returns the median value of the array. Also sorts the array.
	function median(values) {
		values.sort();
		if (values.length % 2 === 1) {
			// Odd count, use the center value
			return values[(values.length - 1) / 2];
		}
		else {
			// Even count, use average of two values around center
			let a = values[(values.length - 2) / 2];
			let b = values[values.length / 2];
			return (a + b) / 2;
		}
	}
}
