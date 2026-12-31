// Publish functions
window.PieChart = PieChart;

// Creates a new pie chart element inside the container.
//
// container: The HTML element.
// options: Object with the following keys:
// - width: The width of the plot element in pixels.
// - height: The height of the plot element in pixels.
// - padding: The padding around the outside borders in pixels. Default: 0.
// - fontFamily: The font family. Default: Body font family.
// - fontSize: The font size relative to the body font. Default: 1.
// - dark: Indicates whether the dark theme is used.
// - values: Array with all values to draw. Each value is an object with the following keys:
//   - label: The value label.
//   - color: The fill color of the value.
//   - hidden: Indicates whether the value is initially hidden.
//   - _value: The value.
// - toggleValueCallback: A function that is called when the user toggles a value visibility.
function PieChart(container, options) {
	// Allow calling without "new" keyword
	if (!(this instanceof PieChart))
		return new PieChart(container, options);


	// ==================== Private fields ====================

	let svg = {};
	let width, height;
	let padding = 0;
	let innerPadding = 6;   // space between labels and the pie chart
	let fontFamily, fontSize;
	let darkTheme;
	let values;
	let toggleValueCallback;
	let headerHeight, dataWidth, dataHeight;
	let centerX, centerY, holeRadius, radius;
	let redrawLock = false, redrawPending = false;
	const labelHPadding = 2;


	// ==================== Object methods ====================

	// Sets new options.
	this.setOptions = newOptions => {
		applyOptions(newOptions);
	};

	// Redraws the pie chart with the current options and data.
	this.redraw = redraw;

	// Completely removes the pie chart from the container.
	this.remove = () => {
		while (container.firstChild) {
			container.removeChild(container.lastChild);
		}
	};


	// ==================== Initialization ====================

	applyOptions(options);
	redraw();


	// ==================== Private functions ====================

	function applyOptions(options) {
		darkTheme = !!options.dark;   // Set before selecting any color
		width = checkPositiveNumber(options.width, 400);
		height = checkPositiveNumber(options.height, 400);
		padding = checkPositiveNumberOrZero(options.padding, 0);
		fontFamily = options.fontFamily || "";   // Use default page style
		fontSize = checkPositiveNumber(options.fontSize, 0);   // Use default page style
		if (!fontFamily)
			fontFamily = getComputedStyle(document.body)["font-family"];
		fontSize = (fontSize || 1) * +getComputedStyle(document.body)["font-size"].replace("px", "");
		values = options.values || [];

		toggleValueCallback = options.toggleValueCallback;
	}

	function selectColor(colorSpec) {
		return GraphicTools.selectColor(colorSpec, "f", darkTheme);
	}

	function redraw() {
		if (redrawLock) {
			redrawPending = true;
			return;
		}
		redrawPending = false;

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

		updateLabels();
		drawLabels();
		drawData();
		updateAccessibleName();
	}

	function updateAccessibleName() {
		let visibleValues = values.filter(value => !value.hidden);
		let sum = visibleValues.reduce((sum, value) => sum + (value._value > 0 ? value._value : 0), 0);
		let name = visibleValues
			.map(value => {
				let text = GraphicTools.getValueLabel(value._value);
				if (value._value > 0)
					text += ` (${Math.round(value._value / sum * 100)} %)`;
				return value.label ? value.label + ": " + text : text;
			})
			.join(", ");
		SVG.setAccessibleName(svg.svg, name);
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

	function updateLabels() {
		headerHeight = fontSize + innerPadding;
		dataWidth = width - 2 * padding;

		let x = 0;
		for (let value of values) {
			let labelWidth = 16 + Math.ceil(GraphicTools.getTextWidth(value.label, fontSize, fontFamily));
			if (x > 0 && x + labelWidth > dataWidth - 2 * labelHPadding) {
				// Does not fit in the same line, move to next line
				headerHeight += Math.round(fontSize * 1.3);
				x = 0;
			}
			x += labelWidth + 10;
		}

		dataHeight = height - 2 * padding - headerHeight;

		radius = Math.min(dataWidth, dataHeight) / 2;
		radius -= 1;   // consider arc stroke width
		holeRadius = radius * 0.5;
		centerX = dpRound(dataWidth / 2);
		centerY = dpRound(dataHeight / 2);
	}

	function drawLabels() {
		svg.labels = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + (padding + labelHPadding) + " " + padding + ")"
		});

		let x = 0, y = 0;
		for (let value of values) {
			let textWidth = Math.ceil(GraphicTools.getTextWidth(value.label, fontSize, fontFamily));
			let labelWidth = 16 + textWidth;
			if (x > 0 && x + labelWidth > dataWidth - 2 * labelHPadding) {
				// Does not fit in the same line, move to next line
				y += Math.round(fontSize * 1.3);
				x = 0;
			}

			SVG.create("circle", svg.labels, null, {
				"cx": x + 4,
				"cy": y + Math.round(fontSize * 0.5),
				"r": 4,
				"stroke": value.hidden ? selectColor(value.color) || selectColor("black;white") : "none",
				"fill": value.hidden ? "none" : selectColor(value.color) || selectColor("black;white")
			});
			let circleRect = SVG.create("rect", svg.labels, null, {
				"x": x - 3,
				"y": y - 4,
				"width": 3 + 13,
				"height": fontSize + 6,
				"stroke": "none",
				"fill": "transparent",
				"style": "cursor: pointer;"
			});
			// click events are cancelled if the chart is redrawn while the mouse button is pressed
			circleRect.addEventListener("mousedown", e => {
				if (e.button === 0)
					setRedrawLock(true);
			});
			circleRect.addEventListener("mouseleave", e => {
				setRedrawLock(false);
			});
			circleRect.addEventListener("click", e => {
				e.stopPropagation();
				setRedrawLock(false);
				value.hidden = !value.hidden;
				toggleValueCallback && toggleValueCallback(value);
				redraw();
			});
			x += 14;

			let labelText = SVG.create("text", svg.labels, null, {
				"x": x,
				"y": y,
				"dominant-baseline": "hanging",
				"text-anchor": "start",
				"fill": selectColor("black;white"),
				"font-family": fontFamily,
				"font-size": fontSize + "px"
			});
			labelText.textContent = value.label;

			x += textWidth + 10;
		}
	}

	function drawData() {
		svg.data = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + padding + " " + (padding + headerHeight) + ")"
		});
		svg.values = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + padding + " " + (padding + headerHeight) + ")"
		});

		let sum = 0;
		for (let value of values) {
			if (!value.hidden && value._value > 0) {
				sum += value._value;
			}
		}

		if (sum > 0) {
			let startDegrees = 0;
			let endDegrees = 0;
			for (let value of values) {
				if (!value.hidden && value._value > 0) {
					let rel = value._value / sum;
					startDegrees = endDegrees;
					endDegrees = startDegrees + rel * 360;
					if (startDegrees === 0 && endDegrees === 360) {
						let pie = SVG.create("path", svg.data, null, {
							"d": "M " + pointToData(getArcPoint(0, radius)) +
								" A " + radius + " " + radius + " 0 0 1 " + pointToData(getArcPoint(180, radius)) +
								" A " + radius + " " + radius + " 0 0 1 " + pointToData(getArcPoint(360, radius)) +
								" M " + pointToData(getArcPoint(360, holeRadius)) +
								" A " + holeRadius + " " + holeRadius + " 0 0 0 " + pointToData(getArcPoint(180, holeRadius)) +
								" A " + holeRadius + " " + holeRadius + " 0 0 0 " + pointToData(getArcPoint(0, holeRadius)) +
								" Z",
							"stroke": selectColor("white;#202020"),   // TODO: introduce option for this, like plot's dataBackground
							"stroke-width": "1px",
							"fill": selectColor(value.color) || selectColor("black;white"),
						});
					}
					else {
						let largeArc = rel > 0.5 ? 1 : 0;
						let pie = SVG.create("path", svg.data, null, {
							"d": "M " + pointToData(getArcPoint(startDegrees, holeRadius)) +
								" L " + pointToData(getArcPoint(startDegrees, radius)) +
								" A " + radius + " " + radius + " 0 " + largeArc + " 1 " + pointToData(getArcPoint(endDegrees, radius)) +
								" L " + pointToData(getArcPoint(endDegrees, holeRadius)) +
								" A " + holeRadius + " " + holeRadius + " 0 " + largeArc + " 0 " + pointToData(getArcPoint(startDegrees, holeRadius)) + " Z",
							"stroke": selectColor("white;#202020"),   // TODO: introduce option for this, like plot's dataBackground
							"stroke-width": "1px",
							"fill": selectColor(value.color) || selectColor("black;white"),
						});
					}

					let arcLength = 2 * radius * Math.PI * rel;
					let valueFontSize = fontSize * 0.8;
					if (arcLength >= valueFontSize * 3) {
						let valueText = Math.round(rel * 100) + " %";
						let textWidth = GraphicTools.getTextWidth(valueText, valueFontSize, fontFamily);
						let labelDegrees = (startDegrees + endDegrees) / 2;
						let labelXOffset = -Math.abs(Math.cos(getRad(labelDegrees))) * (textWidth / 2 - valueFontSize / 2);
						let labelRadius = Math.max(radius * 0.75, (holeRadius + radius) / 2) +
							Math.max(0, 1 - 2 * holeRadius / radius) * (radius * 0.1 - valueFontSize / 2 + labelXOffset * 0.25);
						let labelPoint = getArcPoint(labelDegrees, labelRadius);
						let labelText = SVG.create("text", svg.values, null, {
							"x": labelPoint[0],
							"y": labelPoint[1],
							"dy": valueFontSize / 10,   // fixed compensation based on dominant-baseline=middle
							"dominant-baseline": "middle",
							"text-anchor": "middle",
							"fill": GraphicTools.getTextColor(selectColor(value.color) || selectColor("black;white")),
							"font-family": fontFamily,
							"font-size": valueFontSize + "px"
						});
						labelText.textContent = valueText;
					}
				}
			}
		}
		else {
			// sum <= 0, no data available, draw hollow pie
			let pie = SVG.create("path", svg.data, null, {
				"d": "M " + pointToData(getArcPoint(0, radius)) +
					" A " + radius + " " + radius + " 0 0 1 " + pointToData(getArcPoint(180, radius)) +
					" A " + radius + " " + radius + " 0 0 1 " + pointToData(getArcPoint(360, radius)) +
					" M " + pointToData(getArcPoint(360, holeRadius)) +
					" A " + holeRadius + " " + holeRadius + " 0 0 0 " + pointToData(getArcPoint(180, holeRadius)) +
					" A " + holeRadius + " " + holeRadius + " 0 0 0 " + pointToData(getArcPoint(0, holeRadius)) +
					" Z",
				"stroke": "gray",
				"stroke-width": "1px",
				"fill": "none",
			});
		}
	}

	function getRad(degrees) {
		// Convert from clock angles to function angles (for sine/cosine)
		degrees = -degrees + 90;
		// Convert degrees to radians
		return degrees / 180 * Math.PI;
	}

	function getArcPoint(degrees, radius) {
		let rad = getRad(degrees);
		return [
			Math.round((centerX + Math.cos(rad) * radius) * 1000) / 1000,
			Math.round((centerY - Math.sin(rad) * radius) * 1000) / 1000
		];
	}

	function pointToData(point) {
		return point[0] + "," + point[1];
	}

	function dpRound(v) {
		return Math.round(v * devicePixelRatio) / devicePixelRatio;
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
}
