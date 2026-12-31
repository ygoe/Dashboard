// Publish functions
window.Gauge = Gauge;

// Creates a new gauge element inside the container.
//
// container: The HTML element.
// options: Object with the following keys:
// - width: The width of the gauge element in pixels.
// - height: The height of the gauge element in pixels.
// - padding: The padding around the outside borders in pixels. Default: 0.
// - fontFamily: The font family. Default: Body font family.
// - fontSize: The font size relative to the body font. Default: 1.
// - unit: The unit label of the value axis.
// - fixUnit: Indicates whether no adaptive unit scaling should be used.
// - minValue: The lower end of the scale.
// - maxValue: The upper end of the scale.
// - logBase: The base of the logarithmic scale. A linear scale is used if unset.
// - arcDegrees: The size of the scale in degrees. Default: 225.
// - arcCenter: The center angle of the scale in degrees. 0 is top, clockwise. Default: 0.
// - reverse: Indicates whether the scale is reversed. Useful for top-down pointers. Default: false.
// - hideLabels: Indicates that no scale labels are displayed.
// - background: The background of the scale area. Default: none.
// - pointerColor: The color of the pointer. Default: red.
// - markers: Array with all markers to draw. Each marker is an object with the following keys:
//   - type: The type of marker. Supported values: "point", "range", "triangle".
//   - min: The value position of point markers and the lower value of range markers, if set.
//   - max: The upper value of range markers, if set.
//   - color: The color of the marker.
//   - opacity: The opacity of the marker. Default: 0.4 (range), 1 (others).
// - _addMarkers: Array with additional application-provided markers to draw. Same structure as markers, but these are not persisted and invisible to the editor.
// value: The current value to display.
function Gauge(container, options, value) {
	// Allow calling without "new" keyword
	if (!(this instanceof Gauge))
		return new Gauge(container, options, value);


	// ==================== Private fields ====================

	let svg = {};
	let width, height;
	let padding = 0;
	let fontFamily, fontSize, fontSizeFactor;
	let unit, displayUnit, fixUnit;
	let minValue, maxValue;
	let logBase;
	let powExp = 1;
	let arcDegrees, arcCenter;
	let stops = [];
	let innerWidth, innerHeight;
	let centerX, centerY, radius;
	let reverse;
	let hideLabels;
	let markers, addMarkers;
	let background, pointerColor;
	let pointer, movePointerAnimation;
	let darkTheme;
	let currentValue;


	// ==================== Object methods ====================

	// Sets new options.
	this.setOptions = newOptions => {
		applyOptions(newOptions);
	};

	// Sets the current value and updates the drawing.
	this.setValue = newValue => {
		value = isNumber(newValue) ? newValue : null;
		updateAccessibleName();
		movePointer();
	};

	// Redraws the gauge with the current options and value.
	this.redraw = redraw;

	// Completely removes the gauge from the container.
	this.remove = () => {
		movePointerAnimation && movePointerAnimation.cancel();
		while (container.firstChild) {
			container.removeChild(container.lastChild);
		}
	};


	// ==================== Initialization ====================

	if (!isNumber(value))
		value = null;
	applyOptions(options);
	redraw();


	// ==================== Private functions ====================

	function applyOptions(options) {
		darkTheme = !!options.dark;   // Set before selecting any color
		width = checkPositiveNumber(options.width, 200);
		height = checkPositiveNumber(options.height, 200);
		padding = checkPositiveNumber(options.padding, 0);
		fontFamily = options.fontFamily || "";   // Use default page style
		fontSize = checkPositiveNumber(options.fontSize, 0);   // Use default page style
		fontSizeFactor = fontSize || 1;
		if (!fontFamily)
			fontFamily = getComputedStyle(document.body)["font-family"];
		fontSize = fontSizeFactor * +getComputedStyle(document.body)["font-size"].replace("px", "");
		unit = options.unit;
		fixUnit = !!options.fixUnit;
		minValue = checkNumber(options.minValue);
		maxValue = checkNumber(options.maxValue);
		logBase = checkPositiveNumber(options.logBase);
		if (minValue <= 0 || maxValue <= 0)
			logBase = 0;
		powExp = checkPositiveNumber(options.powExp, 1);
		arcDegrees = checkPositiveNumber(options.arcDegrees, 225);
		arcCenter = checkNumber(options.arcCenter, 0);
		reverse = !!options.reverse;
		hideLabels = !!options.hideLabels;
		markers = options.markers;
		addMarkers = options._addMarkers;
		background = selectBackgroundColor(options.background);
		pointerColor = selectColor(options.pointerColor) || "red";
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
			"width": width,
			"height": height,
			"style": "display: block; -webkit-user-select: none; user-select: none;"
		});
		svg.svg.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");

		updateStops();
		drawScale();
		drawPointer();
		updateAccessibleName();
	}

	function updateAccessibleName() {
		SVG.setAccessibleName(svg.svg, GraphicTools.getValueLabel(value, unit));
	}

	function updateStops() {
		innerWidth = width - 2 * padding;
		innerHeight = height - 2 * padding;
		radius = Math.min(innerWidth, innerHeight) / 2;
		centerX = innerWidth / 2;
		centerY = innerHeight / 2;

		if (minValue >= maxValue) {
			stops.length = 0;
			return;
		}

		// Measure the used area, scale the drawing to fill the container and move it to its center
		let measure = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + padding + " " + padding + ")"
		});
		let largeArc = arcDegrees > 180 ? 1 : 0;
		let startValue = minValue;
		let endValue = maxValue;
		if (reverse) {
			startValue = maxValue;
			endValue = minValue;
		}
		if (arcDegrees >= 360) {
			SVG.create("circle", measure, null, {
				"cx": centerX,
				"cy": centerY,
				"r": radius,
				"stroke": selectColor("black;white"),
				"fill": "none"
			});
		}
		else {
			SVG.create("path", measure, null, {
				"d": "M" + pointToData(getArcPoint(startValue, radius)) +
					" A " + radius + " " + radius + " 0 " + largeArc + " 1 " + pointToData(getArcPoint(endValue, radius)),
				"stroke": selectColor("black;white"),
				"fill": "none"
			});
		}
		SVG.create("circle", measure, null, {
			"cx": centerX,
			"cy": centerY,
			"r": radius * 0.15,   // Pointer back length
			"stroke": "none",
			"fill": "red"
		});
		let bbox = measure.getBBox();
		measure.remove();
		let scaleX = innerWidth / bbox.width;
		let scaleY = innerHeight / bbox.height;
		let scale = bbox.width > 0 && bbox.height > 0 ? Math.min(scaleX, scaleY) : 1;
		radius *= scale;
		radius -= 1;   // consider scale stroke width
		centerX = ((centerX - (bbox.x + bbox.width / 2)) * scale + centerX);
		centerY = ((centerY - (bbox.y + bbox.height / 2)) * scale + centerY);

		let base1024 = unit === "B" || unit === "KiB" || unit === "MiB" || unit === "GiB" || unit === "TiB";
		let arcLength = 2 * radius * Math.PI / 360 * arcDegrees;
		let availSpace = arcLength;

		let data = { stops, minValue, maxValue, availSpace, fontSize, unit, base1024, fixUnit, circleMode: arcDegrees >= 360, logBase };
		if (logBase >= 2) {
			GraphicTools.setLogGridStops(data);
			displayUnit = unit;
		}
		else {
			GraphicTools.setGridStops(data);
			displayUnit = data.displayUnit;
		}
	}

	function drawScale() {
		svg.scale = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + padding + " " + padding + ")"
		});

		let largeArc = arcDegrees > 180 ? 1 : 0;
		let startValue = minValue;
		let endValue = maxValue;
		if (reverse) {
			startValue = maxValue;
			endValue = minValue;
		}

		if (background) {
			if (arcDegrees >= 360) {
				SVG.create("circle", svg.scale, null, {
					"cx": centerX,
					"cy": centerY,
					"r": radius,
					"stroke": "none",
					"fill": selectBackgroundColor(background)
				});
			}
			else {
				SVG.create("path", svg.scale, null, {
					"d": "M " + centerX + "," + centerY +
						" L " + pointToData(getArcPoint(startValue, radius)) +
						" A " + radius + " " + radius + " 0 " + largeArc + " 1 " + pointToData(getArcPoint(endValue, radius)) +
						" Z",
					"stroke": "none",
					"fill": selectBackgroundColor(background)
				});
			}
		}

		if (minValue >= maxValue)
			return;

		// Always keep the unit text at the top for full-circle views which can be rotated freely
		// without any further consequences
		let arcCenterBackup = arcCenter;
		if (arcDegrees >= 360)
			arcCenter = 0;
		let unitPoint = getArcPoint(0.5, radius * 0.3, true)
		let unitFontSize = Math.min(radius / (hideLabels ? 2.5 : 3), fontSize);
		arcCenter = arcCenterBackup;
		let unitText = SVG.create("text", svg.scale, null, {
			"x": unitPoint[0],
			"y": unitPoint[1],
			"dominant-baseline": "middle",
			"text-anchor": "middle",
			"fill": selectColor("black;white"),
			"font-family": fontFamily,
			"font-size": unitFontSize + "px"
		});
		unitText.textContent = displayUnit;

		// Draw markers below scale
		let allMarkers = markers || addMarkers;
		if (markers && addMarkers)
			allMarkers = markers.concat(addMarkers);
		if (allMarkers) {
			for (let marker of allMarkers) {
				switch (marker.type) {
					case "range":
						let rangeMin = isNumber(marker.min) ? Math.max(marker.min, minValue) : minValue;
						let rangeMax = isNumber(marker.max) ? Math.min(marker.max, maxValue) : maxValue;
						if (rangeMin <= rangeMax &&
							rangeMin < maxValue && rangeMax > minValue) {
							// For logarithmic view: process rangeMax and rangeMin like in getValueRad()
							let rmax = pow(logBase >= 2 ? (log(rangeMax) - log(minValue)) : rangeMax - minValue);
							let rmin = pow(logBase >= 2 ? (log(rangeMin) - log(minValue)) : rangeMin - minValue);
							let total = pow(logBase >= 2 ? log(maxValue) - log(minValue) : maxValue - minValue);
							let rangeArcDegrees = (rmax - rmin) / total * arcDegrees;
							let rangeLargeArc = rangeArcDegrees > 180 ? 1 : 0;
							// If the marker spans 360°, its start and end point are identical and
							// the arc line will take the shortcut and draw nothing at all.
							// To prevent that, make the range unnoticeably shorter.
							if (rangeArcDegrees === 360)
								rangeMax -= (rangeMax - rangeMin) * 0.001;
							let sweep = reverse ? 1 : 0;
							let rangeInnerRadius = radius * 0.85;
							if (hideLabels)
								rangeInnerRadius -= radius * 0.1;
							SVG.create("path", svg.scale, null, {
								"d": "M " + pointToData(getArcPoint(rangeMin, radius)) +
									" A " + radius + " " + radius + " 0 " + rangeLargeArc + " " + (1 - sweep) + " " + pointToData(getArcPoint(rangeMax, radius)) +
									" L " + pointToData(getArcPoint(rangeMax, rangeInnerRadius)) +
									" A " + rangeInnerRadius + " " + rangeInnerRadius + " 0 " + rangeLargeArc + " " + sweep + " " + pointToData(getArcPoint(rangeMin, rangeInnerRadius)) +
									" Z",
								"stroke": "none",
								"fill": selectColor(marker.color) || "gray",
								"opacity": marker.opacity || 0.4
							});
						}
						break;
				}
			}
		}

		// Outer border
		if (arcDegrees >= 360) {
			SVG.create("circle", svg.scale, null, {
				"cx": centerX,
				"cy": centerY,
				"r": radius,
				"stroke": selectColor("black;white"),
				"fill": "none",
				"stroke-width": 1.2
			});
		}
		else {
			SVG.create("path", svg.scale, null, {
				"d": "M " + pointToData(getArcPoint(startValue, radius)) +
					" A " + radius + " " + radius + " 0 " + largeArc + " 1 " + pointToData(getArcPoint(endValue, radius)),
				"stroke": selectColor("black;white"),
				"fill": "none",
				"stroke-width": 1.2
			});
		}

		// Stop lines with labels
		let stopStrokeColor = selectColor("black;white");
		for (let i = 0; i < stops.length; i++) {
			let stop = stops[i];
			let stopValue = stop[0];
			let hasLabel = stop.length >= 2 && stop[1];

			let currentRangeMarker = allMarkers?.find(m => m.type === "point" && m.min <= stopValue && m.max >= stopValue);
			let currentStopColor = currentRangeMarker ? selectColor(currentRangeMarker.color) : stopStrokeColor;

			if (!allMarkers || allMarkers.filter(m => m.type === "point" && m.min === stopValue && m.max === undefined).length === 0) {
				let outerPoint = getArcPoint(stopValue, radius + 0.55);   // Add a bit less than half the scale arc stroke width
				let innerRadius = (hasLabel ? 0.85 : 0.9);
				if (hideLabels)
					innerRadius -= 0.1;
				let innerPoint = getArcPoint(stopValue, radius * innerRadius);
				SVG.create("line", svg.scale, null, {
					"x1": outerPoint[0],
					"y1": outerPoint[1],
					"x2": innerPoint[0],
					"y2": innerPoint[1],
					"stroke": currentStopColor,
					"stroke-width": (hasLabel ? 1.2 : 0.5) * fontSizeFactor
				});
			}

			if (hasLabel && !hideLabels) {
				let scaleFontSize = fontSize * 0.8;
				let textWidth = GraphicTools.getTextWidth(stop[1], scaleFontSize, fontFamily);
				let labelPoint = getArcPoint(stopValue, radius * 0.78 - scaleFontSize * 0.5);
				let dx = -Math.cos(getValueRad(stopValue)) * (textWidth / 2 - scaleFontSize / 2);
				let dy = scaleFontSize / 10;   // fixed compensation based on dominant-baseline=middle
				let labelText = SVG.create("text", svg.scale, null, {
					"x": labelPoint[0],
					"y": labelPoint[1],
					"dx": dx,
					"dy": dy,
					"dominant-baseline": "middle",
					"text-anchor": "middle",
					"fill": currentStopColor,
					"font-family": fontFamily,
					"font-size": scaleFontSize + "px"
				});
				labelText.textContent = stop[1];
			}
		}

		// Draw markers above scale
		if (allMarkers) {
			for (let marker of allMarkers) {
				switch (marker.type) {
					case "point":
						if (marker.max === undefined &&   // Only single-point markers (no additional stop lines for spans)
							marker.min >= minValue && marker.min <= maxValue) {
							let outerPoint = getArcPoint(marker.min, radius - 0.55);   // Subtract a bit less than half the scale arc stroke width
							let innerRadius = 0.85;
							if (hideLabels)
								innerRadius -= 0.1;
							let innerPoint = getArcPoint(marker.min, radius * innerRadius);
							SVG.create("line", svg.scale, null, {
								"x1": outerPoint[0],
								"y1": outerPoint[1],
								"x2": innerPoint[0],
								"y2": innerPoint[1],
								"stroke": selectColor(marker.color) || selectColor("black;white"),
								"stroke-width": 2 * fontSizeFactor,
								"opacity": marker.opacity || 1
							});
						}
						break;
					case "triangle":
						if (marker.min >= minValue && marker.min <= maxValue) {
							let outerPoint = getArcPoint(marker.min, radius * 1.08);
							let innerPoint = getArcPoint(marker.min, radius * 0.9);
							let outerCorner1 = moveLine(outerPoint, innerPoint, -90, radius * 0.09);
							let outerCorner2 = moveLine(outerPoint, innerPoint, 90, radius * 0.09);
							SVG.create("path", svg.scale, null, {
								"d": "M " + pointToData(outerCorner1) +
									" L " + pointToData(outerCorner2) +
									" L " + pointToData(innerPoint) +
									" Z",
								"stroke": "none",
								"fill": selectColor(marker.color) || selectColor("black;white"),
								"opacity": marker.opacity || 1
							});
						}
						break;
				}
			}
		}
	}

	function drawPointer() {
		svg.pointer = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + padding + " " + padding + ")",
			"filter": "drop-shadow(0px 1px 1px rgb(0, 0, 0, 0.2))"
		});

		SVG.create("circle", svg.pointer, null, {
			"cx": centerX,
			"cy": centerY,
			"r": 4 * fontSizeFactor,
			"stroke": "none",
			"fill": selectColor(pointerColor)
		});

		pointer = SVG.create("path", svg.pointer, null, {
			"stroke": selectColor(pointerColor),
			"stroke-width": 2.5 * fontSizeFactor,
			"fill": "none"
		});
		movePointerAnimation && movePointerAnimation.cancel();
		currentValue = value;
		updatePointer(value);
	}

	function movePointer() {
		movePointerAnimation && movePointerAnimation.cancel();

		if (!isNumber(value)) {
			currentValue = null;
			updatePointer();
			return;
		}

		if (currentValue === null)
			currentValue = value;

		if (value === currentValue) {
			updatePointer();
			return;
		}

		let range = maxValue - minValue;
		if (arcDegrees >= 360 && value - currentValue > range / 2) {
			// Take the shortcut from low end across border to high end
			movePointerAnimation = GraphicTools.animate(currentValue, value - range, v => { currentValue = v >= minValue ? v : v + range; updatePointer(); });
		}
		else if (arcDegrees >= 360 && currentValue - value > range / 2) {
			// Take the shortcut from high end across border to low end
			movePointerAnimation = GraphicTools.animate(currentValue, value + range, v => { currentValue = v <= maxValue ? v : v - range; updatePointer(); });
		}
		else {
			movePointerAnimation = GraphicTools.animate(currentValue, value, v => { currentValue = v; updatePointer(); });
		}
	}

	function updatePointer() {
		if (minValue >= maxValue) {
			SVG.setAttribute(pointer, "opacity", 0);
			return;
		}
		if (currentValue === null) {
			SVG.setAttribute(pointer, "opacity", 0.2);
			return;
		}
		SVG.setAttribute(pointer, "opacity", 1);

		const pointerLength = 0.91;   // Fraction of radius
		const pointerExtension = 0.12;   // Fraction of radius
		const maxBendDegrees = 25;
		const maxExceed = maxBendDegrees / arcDegrees;
		const maxBendShortening = 500;   // Empiric value

		if (currentValue < minValue) {
			let relExceed = 0;
			// Cannot exceed below minimum in a pow scale because at the minimum, the distance
			// between values is mathematically squeezed into a single point.
			if (powExp === 1) {
				let valueScale = getValueScale(currentValue);
				let minScale = 0;
				let minExceedScale = -maxExceed;
				relExceed = (minScale - valueScale) / (minScale - minExceedScale);
				// Bending starts linear but gets slower towards its maximum allowed value, never reaching it
				relExceed = relExceed / (1 + relExceed);
			}

			let bend = relExceed * maxBendDegrees * (reverse ? -1 : 1);
			let bentPointerLength = pointerLength - Math.abs(bend) / maxBendShortening;
			let innerPoint = [centerX, centerY];
			let outerPoint = getArcPoint(minValue, bentPointerLength * radius);
			let c1 = moveLine(innerPoint, outerPoint, bend, 0.25 * radius);
			let c2 = moveLine(outerPoint, innerPoint, -bend, 0.25 * radius);
			let ext = moveLine(innerPoint, outerPoint, bend, -pointerExtension * radius);
			SVG.setAttribute(pointer, "d",
				"M " + pointToData(ext) +
				" L " + pointToData(innerPoint) +
				" C " + pointToData(c1) + " " + pointToData(c2) + " " + pointToData(outerPoint));
			//SVG.setAttribute(pointer, "opacity", 1 - relExceed * 0.7);
		}
		else if (currentValue > maxValue) {
			let valueScale = getValueScale(currentValue);
			let maxScale = 1;
			let maxExceedScale = 1 + maxExceed;
			let relExceed = (valueScale - maxScale) / (maxExceedScale - maxScale);
			// Bending starts linear but gets slower towards its maximum allowed value, never reaching it
			relExceed = relExceed / (1 + relExceed);

			let bend = relExceed * maxBendDegrees * (reverse ? -1 : 1);
			let bentPointerLength = pointerLength - Math.abs(bend) / maxBendShortening;
			let innerPoint = [centerX, centerY];
			let outerPoint = getArcPoint(maxValue, bentPointerLength * radius);
			let c1 = moveLine(innerPoint, outerPoint, -bend, 0.25 * radius);
			let c2 = moveLine(outerPoint, innerPoint, bend, 0.25 * radius);
			let ext = moveLine(innerPoint, outerPoint, -bend, -pointerExtension * radius);
			SVG.setAttribute(pointer, "d",
				"M " + pointToData(ext) +
				" L " + pointToData(innerPoint) +
				" C " + pointToData(c1) + " " + pointToData(c2) + " " + pointToData(outerPoint));
			//SVG.setAttribute(pointer, "opacity", 1 - relExceed * 0.7);
		}
		else {
			let innerPoint = getArcPoint(currentValue, -pointerExtension * radius);
			let outerPoint = getArcPoint(currentValue, pointerLength * radius);
			SVG.setAttribute(pointer, "d",
				"M " + pointToData(innerPoint) +
				" L " + pointToData(outerPoint));
			//SVG.setAttribute(pointer, "opacity", 1);
		}
	}

	function getValueScale(value) {
		let r;
		if (logBase >= 2) {
			let v = log(value);
			let min = log(minValue);
			let max = log(maxValue);
			r = (v - min) / (max - min);
		}
		else {
			r = (value - minValue) / (maxValue - minValue);
		}
		r = pow(r);
		return r;
	}

	// Converts the value to an angle in degrees along the scale.
	//
	// inScaleRatio (boolean): If true, take value as ratio on the scale directly (from 0 to 1).
	//   Used for unit position in the middle of the scale or bending pointer.
	function getValueRad(value, inScaleRatio) {
		let r = value;
		if (!inScaleRatio)
			r = getValueScale(r);
		if (reverse)
			r = 1 - r;
		let degrees = r * arcDegrees;
		// Map from value range to 0° at top
		degrees -= arcDegrees / 2;
		// Offset by center
		degrees += arcCenter;
		while (degrees > 360) degrees -= 360;
		while (degrees < 0) degrees += 360;
		// Convert from clock angles to function angles (for sine/cosine)
		degrees = -degrees + 90;
		// Convert degrees to radians
		let rad = degrees / 180 * Math.PI;
		return rad;
	}

	function getArcPoint(value, radius, inScaleRatio) {
		let rad = getValueRad(value, inScaleRatio);
		return [
			Math.round((centerX + Math.cos(rad) * radius) * 1000) / 1000,
			Math.round((centerY - Math.sin(rad) * radius) * 1000) / 1000
		];
	}

	function moveLine(start, end, angle, length) {
		// Compute angle of line (from start to end), in rad
		let dx = end[0] - start[0];
		let dy = end[1] - start[1];
		let lineAngle = -Math.atan2(dy, dx);

		// Compute another point from start in the specified direction and length
		let rad = lineAngle + angle / 180 * Math.PI;
		return [
			start[0] + Math.cos(rad) * length,
			start[1] - Math.sin(rad) * length
		];
	}

	function pointToData(point) {
		return point[0] + "," + point[1];
	}

	function isNumber(x) {
		return typeof x === "number" && !isNaN(x);
	}

	function checkNumber(x, defaultValue) {
		return isNumber(x) ? x : defaultValue;
	}

	function checkPositiveNumber(x, defaultValue) {
		return isNumber(x) && x > 0 ? x : defaultValue;
	}

	function log(value) {
		return Math.log(value) / Math.log(logBase);
	}

	function unlog(value) {
		return Math.pow(logBase, value);
	}

	function pow(value) {
		return Math.pow(value, powExp);
	}

	function unpow(value) {
		return Math.pow(value, 1 / powExp);
	}
}
