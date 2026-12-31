// Publish functions
window.SVG = SVG;
window.GraphicTools = GraphicTools;

function SVG() {
}

const svgNS = "http://www.w3.org/2000/svg";

// Creates an SVG element and inserts it in the DOM.
//
// name: The local name of the SVG element.
// parent: The parent node to append the new element to.
// replacedChild: An existing child of the parent to replace, to maintain a previous order.
// attributes: An object that defines the element's attributes and their values.
SVG.create = (name, parent, replacedChild, attributes) => {
	let element = document.createElementNS(svgNS, name);
	if (parent) {
		if (replacedChild)
			parent.replaceChild(element, replacedChild);
		else
			parent.appendChild(element);
	}
	if (attributes) {
		for (let name in attributes) {
			if (attributes[name] !== undefined)
				element.setAttributeNS(null, name, attributes[name]);
		}
	}
	return element;
};

// Sets an attribute of an SVG element.
//
// element: The element whose attribute to set.
// name: The attribute name.
// value: The new attribute value to set.
SVG.setAttribute = (element, name, value) => {
	element.setAttributeNS(null, name, value);
};

// Sets the accessible name of an SVG drawing or another element that shows an image. The contents of
// an image, such as axis labels, are not accessible separately.
//
// name: (string) The accessible name. If unset, the element is hidden from assistive technology.
// role: (string) The role of the element. Default: "img".
SVG.setAccessibleName = (element, name, role = "img") => {
	if (name) {
		element.setAttribute("role", role);
		element.setAttribute("aria-label", name);
		element.removeAttribute("aria-hidden");
	}
	else {
		element.removeAttribute("role");
		element.removeAttribute("aria-label");
		element.setAttribute("aria-hidden", "true");
	}
};

function GraphicTools() {
}

GraphicTools.getTextWidth = getTextWidth;

let textWidthCanvas, textWidthContext;

// Measures the width of a string in a certain font.
//
// text: The text to measure.
// fontSize: The font size in pixels.
// fontFamily: The font family. Alternatives are supported in regular CSS syntax.
// fontWeight: The font weight in regular CSS syntax (optional).
// fontStyle: The font style in regular CSS syntax (optional).
function getTextWidth(text, fontSize, fontFamily, fontWeight, fontStyle) {
	if (text === undefined || text === null || text === "")
		return 0;
	if (!textWidthCanvas)
		textWidthCanvas = document.createElement("canvas");
	if (!textWidthContext)
		textWidthContext = textWidthCanvas.getContext("2d");
	let font = fontSize + "px " + fontFamily;
	if (fontWeight)
		font = fontWeight + " " + font;
	if (fontStyle)
		font = fontStyle + " " + font;
	textWidthContext.font = font;
	return textWidthContext.measureText(text).width;
}

// Calls a function when a font has been loaded.
//
// TODO: Use CSS font loading API? https://developer.mozilla.org/en-US/docs/Web/API/CSS_Font_Loading_API
//
// fontFamily: The name of the font to wait for.
// callback: The function to call.
GraphicTools.awaitFontLoaded = (fontFamily, callback) => {
	let container = document.createElement("div");
	container.style.position = "fixed";
	container.style.left = "0";
	container.style.top = "0";
	container.style.width = "50%";
	container.style.height = "50%";
	container.style.visibility = "hidden";
	container.style.overflow = "hidden";
	document.body.appendChild(container);

	let allLoaded = true;
	let fontStyles = ["normal", "italic"];
	for (let fontWeight = 100; fontWeight <= 900; fontWeight += 100) {
		for (let fontStyle of fontStyles) {
			let font = fontWeight + " 1rem \"" + fontFamily + "\"";
			if (fontStyle)
				font = fontStyle + " " + font;
			if (!document.fonts.check(font)) {
				allLoaded = false;
				let span = document.createElement("span");
				span.style.font = font;
				span.textContent = "Sample";
				container.appendChild(span);
			}
		}
	}

	if (allLoaded) {
		container.remove();
		//console.log(fontFamily + " fonts already loaded");
		callback();
	}
	else {
		document.fonts.ready.then(() => {
			container.remove();
			//console.log(fontFamily + " fonts loaded");
			callback();
		});
	}
};

// Returns a blended color with the specified ratio from 0 (color1) to 1 (color2).
// All R/G/B channels are blended separately.
// If ratio is not specified, the second color's alpha value is used.
GraphicTools.blendColor = (color1, color2, ratio) => {
	color1 = GraphicTools.parseColor(color1);
	color2 = GraphicTools.parseColor(color2);
	if (ratio === undefined)
		ratio = color2.length > 3 ? color2[3] : 1;
	let color = [];
	for (let i = 0; i < 3; i++) {
		let x1 = color1[i] === 0xff ? 256 : color1[i];
		let x2 = color2[i] === 0xff ? 256 : color2[i];
		color[i] = Math.max(0, Math.min(Math.round(x1 + (x2 - x1) * ratio), 255));
	}
	return "#" + color.map(x => x.toString(16).toLowerCase().padStart(2, "0")).join("");
};

// Returns white or black as suitable for the text color over the background color.
GraphicTools.getTextColor = background => {
	let isDark = GraphicTools.isDarkColor(background);
	return isDark ? "white" : "black";
};

// Determines whether a color is perceived dark or light.
GraphicTools.isDarkColor = color => {
	let [r, g, b] = GraphicTools.parseColor(color);
	let gray = Math.round(r * 0.3 + g * 0.59 + b * 0.11);
	let isDark = gray < 144;
	return isDark;
};

// Returns the effective background color of an element, considering all parents for non-opaque colors.
GraphicTools.getElementBackgroundColor = element => {
	let color = getComputedStyle(element).backgroundColor;
	let c = GraphicTools.parseColor(color);
	if (c[3] < 1) {
		let parent = element.parentElement;
		if (parent) {
			let parentColor = GraphicTools.getElementBackgroundColor(parent);
			// parentColor is opaque because it recurses until then
			color = GraphicTools.blendColor(parentColor, color);
		}
		else {
			// Root element, use default white
			color = "#ffffff";
		}
	}
	return color;
};

// Returns the inverse color with the specified intensity (0: no change ... 1: full inverse, black or white).
GraphicTools.getInverseColor = (color, intensity) => {
	let rgb = GraphicTools.parseColor(color);
	let target = GraphicTools.isDarkColor(rgb) ?
		[255, 255, 255] :   // Lighten
		[0, 0, 0];   // Darken
	return GraphicTools.blendColor(rgb, target, intensity);
};

// Returns the light or dark color, or DataColor if available, based on the specified theme.
//
// colorSpec: Specifies the colors by scheme:
//   - A single color that is always returned.
//   - A light and dark theme color, separated by semicolon.
//   Each color can be any specification accepted by CSS or a DataColor address, consisting of
//   colorId("red", "orange"...) and type level("0", "1", "2"), separated by a hyphen.
// fbType: For DataColor: "f" for foreground colors, "b" for background colors.
// isDark: Specifies whether the dark theme is active.
GraphicTools.selectColor = (colorSpec, fbType, isDark) => {
	// Pass through unset values
	if (colorSpec === undefined || colorSpec === null || typeof colorSpec === "string" && colorSpec.trim() === "")
		return colorSpec;

	let [lightColor, darkColor] = colorSpec.split(";").map(c => c.trim().toLowerCase());
	let color = isDark && darkColor !== undefined ? darkColor : lightColor;

	if (window.DataColor) {
		let dc = DataColor.parseGetColor(color, fbType, isDark);
		if (dc) {
			color = dc;
		}
	}
	return color;
};

// Describes the colour. Accepts the same parameters as selectColor.
GraphicTools.describeColor = (colorSpec, fbType, isDark) => {
	if (colorSpec === undefined || colorSpec === null || typeof colorSpec === "string" && colorSpec.trim() === "")
		return "Keine Farbe";

	let [lightColor, darkColor] = colorSpec.split(";").map(c => c.trim().toLowerCase());
	let color = isDark && darkColor !== undefined ? darkColor : lightColor;

	if (window.DataColor) {
		let dc = DataColor.parse(color, fbType, isDark);
		if (dc) {
			let types = {
				f0: "normal",   // normal
				f1: "hell",   // light
				f2: "heller",   // lighter
				b0: "hell",   // light
				b1: "medium",   // medium
				b2: "intensiv",   // intense
			};
			return DataColor.getName(dc[0]) + " " + types[dc[1]];
		}
	}
	if (window.Color) {
		return new Color(color).description();
	}
	return "Farbe";
};

let parseColorCanvasContext;

GraphicTools.parseColor = color => {
	if (Array.isArray(color))
		return color;

	// Let the browser do the work
	let div = document.createElement("div");
	div.style.display = "none";
	document.body.appendChild(div);   // required for getComputedStyle
	div.style.color = color;
	let computedColor = getComputedStyle(div).color;
	div.remove();
	let match = computedColor.match(/rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)\s*(?:,\s*([0-9.]+)\s*)?\)/);
	if (match) {
		let r = +match[1];
		let g = +match[2];
		let b = +match[3];
		let a = match[4] !== undefined ? +match[4] : 1;
		return [r, g, b, a];
	}

	// Browser wasn't in the mood (probably Chrome with a named color), try harder
	if (!parseColorCanvasContext) {
		let canvas = document.createElement("canvas");
		canvas.setAttribute("width", "1");
		canvas.setAttribute("height", "1");
		parseColorCanvasContext = canvas.getContext("2d");
		parseColorCanvasContext.globalCompositeOperation = "copy";   // required for alpha channel
	}
	parseColorCanvasContext.fillStyle = color;
	parseColorCanvasContext.fillRect(0, 0, 1, 1);
	let data = parseColorCanvasContext.getImageData(0, 0, 1, 1).data;
	let r = data[0];
	let g = data[1];
	let b = data[2];
	let a = data[3];
	return [r, g, b, a / 255];
	// If this is wrong, the named color probably doesn't exist, but we can't detect it
};

GraphicTools.animate = (startValue, endValue, setter, duration) => {
	if (typeof duration !== "number" || isNaN(duration))
		duration = 200;

	if (document.hidden) {
		setter(endValue);
		return;
	}

	const animationDelay = 10;   // 100 fps
	let animationCount = Math.round(duration / animationDelay);
	let animationPosition = 0;
	let timeout;
	animationStep();

	return {
		// Cancels the running animation.
		cancel: () => {
			clearTimeout(timeout);
		}
	};

	function animationStep() {
		if (++animationPosition <= animationCount) {
			let r = Math.sin(animationPosition / animationCount * Math.PI / 2);
			setter(startValue + (endValue - startValue) * r);
			timeout = setTimeout(animationStep, animationDelay);
		}
	}
};

let decimalSeparator = ".";
let groupSeparator = ",";
let groupLength = 3;
let minGroupLength = 0;

GraphicTools.setNumberFormat = format => {
	if (format === undefined) {
		// Set from <html lang> attribute
		format = document.documentElement.getAttribute("lang");
		if (!format)
			format = document.body.getAttribute("lang");
		if (!format)
			format = "";
	}
	if (typeof format === "string") {
		// Set by language code
		switch (format) {
			case "de":
				decimalSeparator = ",";
				groupSeparator = "\u202F";   // NNBSP
				groupLength = 3;
				minGroupLength = 5;
				break;
			case "en":
			default:
				// Reset to defaults
				decimalSeparator = ".";
				groupSeparator = ",";
				groupLength = 3;
				minGroupLength = 0;
				break;
		}
	}
	else {
		decimalSeparator = format.decimalSeparator;
		groupSeparator = format.groupSeparator;
		groupLength = format.groupLength;
		minGroupLength = format.minGroupLength;
	}
};

// Set default format from page language
GraphicTools.setNumberFormat();

GraphicTools.formatNumber = formatNumber;

function formatNumber(number, decimalDigits, significantDigits) {
	decimalDigits = decimalDigits || 0;
	if (significantDigits)
		number = roundToSignificantDigits(number, significantDigits);

	if (number === undefined || number === null)
		return "";
	if (typeof number !== "number" || isNaN(number))
		return String(number);

	let int, intStr, decStr = "";
	if (decimalDigits === 0) {
		int = Math.round(number);
		intStr = int + "";
		// If the number is so big it's converted to exponential format, we can't deal with it anymore
		if (intStr.includes("e") || intStr.includes("E"))
			return intStr;
	}
	else {
		int = Math.trunc(number);
		intStr = number.toFixed(Math.abs(decimalDigits));
		intStr = intStr.substring(0, intStr.indexOf("."));
	}
	// Separate the sign so that it's not counted as a digit when grouping
	let sign = "";
	if (intStr.startsWith("-")) {
		sign = "−";   // MINUS character
		intStr = intStr.substring(1);
	}
	// Insert group separators in the integer part
	if (groupLength > 0 && intStr.length > groupLength && intStr.length >= minGroupLength) {
		let groups = [];
		for (let i = intStr.length - groupLength; i > -groupLength; i -= groupLength) {
			groups.unshift(intStr.substring(i, i + groupLength));
		}
		intStr = groups.join(groupSeparator);
	}

	if (decimalDigits > 0) {
		// Fixed decimals (with trailing zeros)
		number = Math.abs(number) - Math.abs(int);
		decStr = number.toFixed(decimalDigits).substring(2);
	}
	else if (decimalDigits < 0) {
		// Automatic decimals (no trailing zeros)
		number = Math.abs(number) - Math.abs(int);
		decStr = number.toFixed(-decimalDigits).substring(2).replace(/0+$/, "");
	}
	// Insert group separators in the decimal part (only spaces, others are not used there)
	if (groupSeparator.trim() === "" &&
		groupLength > 0 && decStr.length > groupLength && decStr.length >= minGroupLength) {
		let groups = [];
		for (let i = 0; i < decStr.length; i += groupLength) {
			groups.push(decStr.substring(i, i + groupLength));
		}
		decStr = groups.join(groupSeparator);
	}
	// Add decimal separator after grouping
	if (decStr.length > 0)
		decStr = decimalSeparator + decStr;

	return sign + intStr + decStr;
}

// Returns a value as text for an accessible name, or a dash if there is none.
//
// value: (any) The value. Numbers are rounded to 4 significant digits, like in the plot cursor.
// unit: (string) The unit of the value. Optional.
GraphicTools.getValueLabel = (value, unit) => {
	if (value === undefined || value === null || value === "")
		return "–";
	let text = typeof value === "number" ? formatNumber(value, -6, 4) : String(value);
	return unit ? text + " " + unit : text;
};

GraphicTools.parseNumber = str => {
	if (typeof str !== "string" || str === "")
		return null;

	str = str.replace(/^−/, "-")   // MINUS character
		.replaceAll(groupSeparator, "")
		.replaceAll(decimalSeparator, ".");
	return parseFloat(str);
};

GraphicTools.roundToSignificantDigits = roundToSignificantDigits;

function roundToSignificantDigits(value, digits) {
	if (value === 0 || isNaN(value))
		return value;
	let integerDigits = Math.floor(Math.log10(Math.abs(value))) + 1;
	let decimalDigits = digits - integerDigits;
	if (decimalDigits < 0)
		decimalDigits = 0;
	let roundFactor = Math.pow(10, decimalDigits);
	return Math.round(value * roundFactor) / roundFactor;
}

GraphicTools.setLogGridStops = data => {
	// In parameters:
	let stops = data.stops;
	let minValue = data.minValue;
	let maxValue = data.maxValue;
	let availSpace = data.availSpace;
	let fontSize = data.fontSize;
	let unit = data.unit;
	let base1024 = data.base1024;
	let logBase = data.logBase;

	// Out parameters:
	// formatValueForAxis
	// formatValueForCursor

	if (isNaN(minValue) || isNaN(maxValue) || isNaN(logBase))
		return;   // Can't work with that
	if (minValue <= 0 || maxValue <= 0 || logBase < 2)
		return;   // Can't work with that

	data.formatValueForAxis = valueToString;
	data.formatValueForCursor = valueToString;
	stops.length = 0;

	// Fix rounding errors, the logarithm of a power of the base must be an integer
	let log = value => +(Math.log(value) / Math.log(logBase)).toFixed(12);

	let minLogValue = log(minValue);
	let maxLogValue = log(maxValue);
	let optStops = availSpace / (fontSize * 2);
	let meanStep = (maxLogValue - minLogValue) / optStops;
	let step = Math.max(1, Math.round(meanStep));

	for (let logValue = Math.ceil(minLogValue); logValue <= Math.floor(maxLogValue); logValue += step) {
		let value = Math.pow(logBase, logValue);
		stops.push([value, valueToString(value)]);
	}

	if (meanStep <= 1) {
		for (let logValue = Math.floor(minLogValue); logValue <= Math.ceil(maxLogValue); logValue++) {
			let maxDiv = logBase - 1;
			if (meanStep > 0.3) maxDiv = logBase / 2;
			if (meanStep > 0.8) maxDiv = logBase / 3;
			for (let div = 2; div <= maxDiv; div++) {
				let value = Math.pow(logBase, logValue) * div;
				if (value >= minValue && value <= maxValue) {
					stops.push([value]);
				}
			}
		}
	}
	// TODO: If there's enough space for division labels, add some and make all log base stops major stops (append a true to the array)
	// - but then division stops with a label have a different colour from those without a label, should really be the same!
	// This is especially important for plot axes with autoscale where the values don't vary much and only a small part of the value range is visible.

	function valueToString(value) {
		// TODO: Use 1000s suffixes for each value individually, based on the overall unit's prefix; also consider base1024
		let precision = 0;
		return formatNumber(value, precision);
	}
};

GraphicTools.setGridStops = data => {
	// In parameters:
	let stops = data.stops;
	let minValue = data.minValue;
	let maxValue = data.maxValue;
	let availSpace = data.availSpace;
	let fontSize = data.fontSize;
	let unit = data.unit;
	let base1024 = data.base1024;
	let decimals = data.decimals;
	let fixUnit = data.fixUnit;
	let circleMode = data.circleMode;

	// Out parameters:
	// displayUnit
	// formatValueForAxis
	// formatValueForCursor

	if (isNaN(minValue) || isNaN(maxValue))
		return;   // Can't work with that

	let step;
	let withSubGrid;
	let moreStops = -1;

	do {
		stops.length = 0;
		moreStops++;
		if (moreStops > 10)
			break;   // Give up

		// Failsafe defaults
		let minStop = minValue;
		step = 1;
		withSubGrid = true;
		data.displayUnit = unit;

		if (minValue >= maxValue) {
			return;
		}

		if (circleMode) {
			let optStops = Math.floor(availSpace / (fontSize * 2.5)) + moreStops;
			// Only consider stop counts that include 90° values (divisible by 4),
			// then separate further into 2 or 3 parts; i.e. the counts must include the factors
			// 4, an additional 2 or 3, and optionally additional 2's.
			let counts = [4, 8, 12, 16, 24, 32, 48];
			for (let count of counts) {
				if (count > optStops) break;
				step = (maxValue - minValue) / count;
			}
		}
		else {
			// Determine the optimal number of stops
			let optStops = Math.floor(availSpace / (fontSize * 2)) + moreStops;
			if (optStops < 1) {
				optStops = 1;
				//stops.push([minValue, minValue + ""]);
				//return;
			}

			// Determine the mean step at the optimal number of stops
			let meanStep = (maxValue - minValue) / optStops;
			if (meanStep <= 0) {
				stops.push([minValue, minValue + ""]);
				return;
			}

			// Split the step into significand and exponent
			step = meanStep;
			let exp = 0;
			if (base1024)
				while (step >= 1024) { step /= 1024; exp += 3; }
			while (step >= 10) { step /= 10; exp++; }
			while (step < 1) { step *= 10; exp--; }

			// Round the step to an "even" number
			if (step <= 1) step = 1;
			else if (step <= 2) step = 2;
			else if (step <= 5) step = 5;
			else step = 10;

			// Recombine significand and exponent into the "even" step
			if (base1024)
				while (exp > 1) { step *= 1024; exp -= 3; }
			while (exp > 0) { step *= 10; exp--; }
			while (exp < 0) { step /= 10; exp++; }
		}

		// Prepare data for value to string conversions
		let precision = -Math.floor(Math.log(step) / Math.log(10));
		if (precision <= 0)
			precision = 0;
		if (typeof decimals === "number" && decimals > precision)
			precision = decimals;

		// Determine source unit's prefix factor
		if (unit && unit.match(/[²³\/]/))
			fixUnit = true;   // No automatic unit scaling for suspicious units (square, cubic, fractions)
		let sourceFactor = 1;
		let baseUnit = unit || "";
		if (unit && !fixUnit) {
			if (base1024) {
				if (unit.match(/^Ki./)) { sourceFactor = 1024; baseUnit = unit.substring(2); }
				else if (unit.match(/^Mi./)) { sourceFactor = 1048576; baseUnit = unit.substring(2); }
				else if (unit.match(/^Gi./)) { sourceFactor = 1073741824; baseUnit = unit.substring(2); }
				else if (unit.match(/^Ti./)) { sourceFactor = 1099511627776; baseUnit = unit.substring(2); }
			}
			else if (unit.match(/^k./)) { sourceFactor = 1000; baseUnit = unit.substring(1); }
			else if (unit.match(/^M./)) { sourceFactor = 1000000; baseUnit = unit.substring(1); }
			else if (unit.match(/^G./)) { sourceFactor = 1000000000; baseUnit = unit.substring(1); }
			else if (unit.match(/^T./)) { sourceFactor = 1000000000000; baseUnit = unit.substring(1); }
		}

		// Consider all prefixes above the unit's prefix
		let prefixes = [];
		if (!fixUnit) {
			let factor = (base1024 ? 1099511627776 : 1000000000000) / sourceFactor;
			if (factor > 1)
				prefixes.push([factor, base1024 ? "Ti" : "T"]);
			factor = (base1024 ? 1073741824 : 1000000000) / sourceFactor;
			if (factor > 1)
				prefixes.push([factor, base1024 ? "Gi" : "G"]);
			factor = (base1024 ? 1048576 : 1000000) / sourceFactor;
			if (factor > 1)
				prefixes.push([factor, base1024 ? "Mi" : "M"]);
			factor = (base1024 ? 1024 : 1000) / sourceFactor;
			if (factor > 1)
				prefixes.push([factor, base1024 ? "Ki" : "k"]);
		}

		// Find the minimum stop aligned to the step grid
		minStop = Math.ceil(minValue / step) * step;

		for (let stop = minStop; circleMode ? stop < maxValue : stop <= maxValue; stop += step) {
			stop = +stop.toFixed(13);   // Fix JavaScript number rounding errors
			let gridItem = [stop, valueToString(stop, step, prefixes, baseUnit, fixUnit, precision)];
			if (isMainGridLine(step, stop, minValue, maxValue, base1024))
				gridItem.push(true);
			stops.push(gridItem);
			// TODO: Move out of loop?
			//if (values.length === 2) {
			//	if (values[0] === values[1]) {
			//		values[1] = maxValue;
			//		withSubGrid = false;
			//		break;
			//	}
			//}
		}

		// Set out parameters
		if (!data.formatValueForAxis)
			data.formatValueForAxis = value => valueToString(value, step, prefixes, baseUnit, fixUnit, precision);
		if (!data.formatValueForCursor)
			data.formatValueForCursor = value => valueToString(value, step, prefixes, baseUnit, fixUnit, -6, -6, 4);
	}
	while (stops.length <= 1);   // Try to generate more stops if there's only one

	if (withSubGrid) {
		// Subgrid (without labels)
		let div;
		let step_ = step;
		while (step_ >= 10) step_ /= 10;
		while (step_ < 1) step_ *= 10;

		if (step_ === 1) div = 5;
		else if (step_ === 5) div = 5;
		else div = 4;

		let subStep = step / div;

		// Find the minimum stop aligned to the step grid
		let minStop = Math.ceil(minValue / subStep) * subStep;

		for (let stop = minStop; stop <= maxValue; stop += subStep) {
			stop = +stop.toFixed(13);   // Fix JavaScript number rounding errors
			if (!stops.some(g => g[0] === stop))
				stops.push([stop]);
		}
	}

	function isMainGridLine(step, value, minValue, maxValue, base1024) {
		let valueRange = maxValue - minValue;

		// Normalise all values
		if (base1024) {
			while (valueRange > 512) {
				valueRange /= 1024;
				step /= 1024;
				value /= 1024;
			}
		}
		while (valueRange > 50) {
			valueRange /= 10;
			step /= 10;
			value /= 10;
		}
		while (valueRange <= 5) {
			valueRange *= 10;
			step *= 10;
			value *= 10;
		}

		// Don't let every second grid line be a main grid line.
		// So the required value must be significantly greater than twice the step.

		if (valueRange <= 10 && step <= 0.5)
			return (value % 2) === 0;
		if (valueRange <= 10 && step <= 1)
			return (value % 5) === 0;
		if (valueRange <= 10 && step <= 2)
			return (value % 10) === 0;
		if (valueRange <= 10)
			return (value % 20) === 0;

		if (valueRange <= 30 && step <= 1)
			return (value % 5) === 0;
		if (valueRange <= 30 && step <= 2)
			return (value % 10) === 0;
		if (valueRange <= 30 && step <= 5)
			return (value % 20) === 0;
		if (valueRange <= 30)
			return (value % 50) === 0;

		if (valueRange <= 50 && step <= 2)
			return (value % 10) === 0;
		if (valueRange <= 50 && step <= 5)
			return (value % 20) === 0;
		if (valueRange <= 50 && step <= 10)
			return (value % 50) === 0;
		if (valueRange <= 50)
			return (value % 100) === 0;

		return false;
	}

	function valueToString(value, step, prefixes, baseUnit, fixUnit, precision, overridePrecision, significantDigits) {
		for (let prefix of prefixes) {
			if (Number.isInteger(step / prefix[0])) {
				data.displayUnit = prefix[1] + baseUnit;
				return formatNumber(value / prefix[0], overridePrecision ?? 0, significantDigits);
			}
			if (Number.isInteger(step / prefix[0] * 10)) {
				data.displayUnit = prefix[1] + baseUnit;
				return formatNumber(value / prefix[0], overridePrecision ?? 1, significantDigits);
			}
		}
		if (Number.isInteger(step) && Number.isInteger(value)) {
			return formatNumber(value, overridePrecision ?? precision, significantDigits);
		}

		// Use milli/micro for seconds only, no other units
		if (!fixUnit && step < 0.1 && baseUnit === "s") {
			if (Number.isInteger(step * 1000)) {
				data.displayUnit = "m" + baseUnit;
				return formatNumber(value * 1000, overridePrecision ?? 0, significantDigits);
			}
			if (Number.isInteger(step * 10000)) {
				data.displayUnit = "m" + baseUnit;
				return formatNumber(value * 1000, overridePrecision ?? 1, significantDigits);
			}
			if (Number.isInteger(step * 100000)) {
				data.displayUnit = "m" + baseUnit;
				return formatNumber(value * 1000, overridePrecision ?? 2, significantDigits);
			}
			if (Number.isInteger(step * 1000000)) {
				data.displayUnit = "µ" + baseUnit;
				return formatNumber(value * 1000000, overridePrecision ?? 0, significantDigits);
			}
		}

		// No prefix: Show highest required precision for all grid labels
		return formatNumber(value, overridePrecision ?? precision, significantDigits);
	}
};

// Determines whether a URL would execute script code when opened as a link.
GraphicTools.isScriptURL = url => {
	// Let the browser parse the URL because it ignores whitespace and control characters in the scheme
	try {
		return new URL(url, document.baseURI).protocol === "javascript:";
	}
	catch {
		return false;   // Invalid URLs cannot be opened
	}
};

// Formats the plain text with simple inline markup to safe HTML.
//
// text: The text with markup.
// plain: Indicates whether the unformated plain text is returned instead of formated HTML text.
// isDark: Specifies whether the dark theme is used. Required for use of DataColor specifications.
//
// Supported markup tags:
// - <b></b>: Bold font weight.
// - <i></i>: Italic font style.
// - <m></m>: Monospace font.
// - <sub></sub>: Subscript.
// - <sup></sup>: Superscript.
// - <c COLOR></c>: Text color.
// - <bg COLOR></bg>: Background color.
// - <s SIZE></s>: Font size (em).
// - <l URL></l>: Hyperlink.
GraphicTools.formatText = (text, plain, isDark) => {
	if (text === undefined || text === null)
		return "";

	let html = "";
	let pos = 0;
	let tagStart, tagEnd;

	let encodeHTML = text => plain ? text : text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

	let encodeAttribute = text => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

	let processTag = tag => {
		if (plain)
			return "";
		tag = tag.trim();
		let match;
		// Bold
		if (match = tag.match(/^(\/?)\s*b$/)) return '<' + match[1] + 'strong>';
		// Italic
		if (match = tag.match(/^(\/?)\s*i$/)) return '<' + match[1] + 'em>';
		// Monospace font
		if (match = tag.match(/^(\/?)\s*m$/)) return '<' + match[1] + 'samp>';
		// Subscript/superscript
		if (match = tag.match(/^(\/?)\s*(sub|sup)$/)) return '<' + match[1] + match[2] + '>';
		// Text color
		if (match = tag.match(/^c\s+([#0-9a-zA-Z]+)$/)) return '<span style="color: ' + match[1] + ';">';
		if (window.DataColor && (match = tag.match(/^c\s+([a-z]+-[0-2])$/))) return '<span style="color: ' + DataColor.parseGetColor(match[1], "f", isDark) + ';">';
		if (match = tag.match(/^\/\s*c$/)) return '</span>';
		// Background color
		if (match = tag.match(/^bg\s+([#0-9a-zA-Z]+)$/)) return '<span style="background-color: ' + match[1] + ';">';
		if (window.DataColor && (match = tag.match(/^bg\s+([a-z]+-[0-2])$/))) return '<span style="background-color: ' + DataColor.parseGetColor(match[1], "b", isDark) + ';">';
		if (match = tag.match(/^\/\s*bg$/)) return '</span>';
		// Font size (em)
		if (match = tag.match(/^s\s+([0-9]+\.?|[0-9]*\.[0-9]+)$/)) return '<span style="font-size: ' + Number(match[1]) + 'em;">';
		if (match = tag.match(/^\/\s*s$/)) return '</span>';
		// Hyperlink
		if (match = tag.match(/^l\s+(.+)$/)) {
			if (GraphicTools.isScriptURL(match[1])) {
				console.warn("Ignored script URL in markup tag: <" + tag + ">");
				return "<a>";
			}
			return '<a href="' + encodeAttribute(match[1]) + '">';
		}
		if (match = tag.match(/^\/\s*l$/)) return '</a>';
		console.warn("Ignored unknown markup tag: <" + tag + ">");
		return "";
	};

	while (true) {
		tagStart = text.indexOf("<", pos);
		if (tagStart === -1) {
			// No more tags: copy to end and quit
			html += encodeHTML(text.substring(pos));
			break;
		}
		if (tagStart < text.length - 1) {
			if (text.substring(tagStart + 1, tagStart + 2) !== "<") {
				// Found proper tag start: look for tag end
				tagEnd = text.indexOf(">", tagStart + 1);
				if (tagEnd !== -1) {
					// Found complete tag
					html += encodeHTML(text.substring(pos, tagStart));
					html += processTag(text.substring(tagStart + 1, tagEnd));
					pos = tagEnd + 1;
				}
				else {
					// No more tag ends: copy to end and quit
					html += encodeHTML(text.substring(pos));
					break;
				}
			}
			else {
				// Double tag start: insert literal
				html += encodeHTML(text.substring(pos, tagStart + 1));
				pos = tagStart + 2;
			}
		}
		else {
			// Tag start at text end: copy to end and quit
			html += encodeHTML(text.substring(pos));
			break;
		}
	}
	return html;
};

// Takes an array of boxes/rectangles and shifts each one so that they don't overlap anymore and
// stay completely within the allowed range.
//
// boxes: Each box is an object with these properties:
// - y: The position of the box.
// - height: The height of the box. The box is considered to span across height centered around y.
// min: The minimum allowed edge position (including a box height).
// max: The maximum allowed edge position (including a box height).
//
// The boxes array is sorted in-place in descending y order. The individual boxes' y property is
// adjusted in-place.
GraphicTools.avoidCollisions = (boxes, min, max) => {
	if (boxes.length === 0)
		return;

	// First sort the boxes by their original y value which corresponds to the data value
	boxes.sort((a, b) => {
		let diff = a.y - b.y;
		if (diff !== 0)
			return diff;
		// Then sort by original index (from bottom to top), if the position is the same
		return b.index - a.index;
	});
	// TODO: Later on, when moving boxes to the side, they may become unsorted to their actual value (original position). Fix that, they must always remain sorted by the original data.

	for (let box of boxes) {
		if (box.y < min + box.height / 2)
			box.y = min + box.height / 2;
		if (box.y > max - box.height / 2)
			box.y = max - box.height / 2;
	}

	// Find collisions between two boxes, put them into a new cluster
	// Find more boxes that overlap the cluster, then add them to the cluster
	let cluster = {
		boxes: [boxes[0]],
		height: boxes[0].height
	};
	let clusters = [cluster];
	for (let i = 1; i < boxes.length; i++) {
		if (boxes[i].y - boxes[i].height / 2 < boxes[i - 1].y + boxes[i - 1].height / 2) {
			// Overlap with previous box: add to current cluster
		}
		else {
			// No overlap, start new cluster
			cluster = {
				boxes: [],
				height: 0
			};
			clusters.push(cluster);
		}
		cluster.boxes.push(boxes[i]);
		cluster.height += boxes[i].height;
	}
	let clusterCollision;
	do {
		clusterCollision = false;
		// Arrange each cluster
		for (let cluster of clusters) {
			cluster.center = cluster.boxes.map(b => b.y).reduce((y0, y1) => y0 + y1) / cluster.boxes.length;
			let top = cluster.center - cluster.height / 2;
			let bottom = cluster.center + cluster.height / 2;
			if (cluster.height > max - min) {
				// Both limits are exceeded: let them exceed proportionally to the distance of the centre to each limit
				if (top > min) {
					// Free space at the top: align at top (bottom will still exceed)
					top = min;
					bottom = top + cluster.height;
				}
				else if (bottom < max) {
					// Free space at the bottom: align at bottom (top will still exceed)
					bottom = max;
					top = bottom - cluster.height;
				}
			}
			else if (top < min) {
				// Top limit exceeded: align at top (bottom will not exceed)
				top = min;
				bottom = top + cluster.height;
			}
			else if (bottom > max) {
				// Bottom limit exceeded: align at bottom (top will not exceed)
				bottom = max;
				top = bottom - cluster.height;
			}
			cluster.center = (top + bottom) / 2;
		}
		// Check for cluster collisions (if there's only a single cluster left, nothing happens)
		clusters.sort((a, b) => a.center - b.center);
		for (let i = 1; i < clusters.length; i++) {
			if (clusters[i].center - clusters[i].height / 2 < clusters[i - 1].center + clusters[i - 1].height / 2) {
				// Overlap with previous cluster: merge both clusters
				clusters[i - 1].boxes.push(...clusters[i].boxes);
				clusters[i - 1].height += clusters[i].height;
				clusters.splice(i, 1);
				// Reprocess the clusters
				clusterCollision = true;
				break;
			}
		}
	}
	while (clusterCollision);
	// Move each box from top to bottom into its cluster's space
	for (let cluster of clusters) {
		let top = cluster.center - cluster.height / 2;
		cluster.boxes.forEach(box => {
			box.y = top + box.height / 2;
			top += box.height;
		});
	}
};

// Returns the closest scrolling parent element of the first selected element. If the element
// itself can already scroll, it is returned.
// Source: https://htmldom.dev/get-the-first-scrollable-parent-of-an-element/
// Copied from Frontfire Core
GraphicTools.closestScrollable = (element) => {
	do {
		if (isScrollable(element))
			return element;
		element = element.parentElement;
	}
	while (element);
	return document.documentElement;
};

function isScrollable(element) {
	let hasScrollableContent = element.scrollHeight > element.clientHeight;
	let overflowY = getComputedStyle(element).overflowY;
	let isOverflowHidden = overflowY.indexOf("hidden") !== -1;
	let isOverflowVisible = overflowY === "visible";
	return hasScrollableContent && !isOverflowHidden && !isOverflowVisible;
}

// The last known position of the followed pointer in client coordinates, or undefined while no
// pointer is over the document.
let pointerPosition;
let pointerType;
let pointerId;
const pointerHandlers = new Set();

// Adds a function that is called whenever the pointer has moved or the page below it has scrolled.
//
// A drawing that shows a hover state must derive it from the pointer position instead of enter and
// leave events on its own elements, if it is redrawn while the pointer may rest on it. Those
// elements are replaced by the redraw, so an enter event can be delivered to an element that is
// gone before the pointer leaves it again. The leave event then goes nowhere and the hover state
// would never end. For the same reason the state must be re-evaluated after every redraw, not only
// when this handler is called.
GraphicTools.addPointerHandler = handler => {
	pointerHandlers.add(handler);
};

// Removes a function that is called whenever the pointer has moved. This must be called when the
// drawing is removed, the handler keeps it alive otherwise.
GraphicTools.removePointerHandler = handler => {
	pointerHandlers.delete(handler);
};

// Gets the last known pointer position as [x, y] in client coordinates, or undefined while no
// pointer is over the document.
GraphicTools.getPointerPosition = () => pointerPosition;

// Gets the type of the pointer at the last known position ("mouse", "pen" or "touch"), or undefined
// while no pointer is over the document.
GraphicTools.getPointerType = () => pointerType;

// Returns the last known pointer position as [x, y] relative to the top left corner of the element,
// in the element's own unscaled coordinates. Returns undefined if the pointer is not over the
// element or another element covers it there.
GraphicTools.getElementPointerPosition = element => {
	if (!pointerPosition || !element)
		return;
	let [clientX, clientY] = pointerPosition;
	let rect = element.getBoundingClientRect();
	if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom)
		return;   // Also covers an element that is not in the document or not displayed
	// The element can be scaled by a transform, the computed width is the unscaled one
	let scale = rect.width / parseFloat(getComputedStyle(element).width);
	if (!(scale > 0))
		return;
	// Another element may cover this one, e.g. a modal dialog or a dropdown menu
	let topElement = document.elementFromPoint(clientX, clientY);
	if (!topElement || !element.contains(topElement))
		return;
	return [(clientX - rect.left) / scale, (clientY - rect.top) / scale];
};

function setPointerPosition(event) {
	if (event) {
		pointerPosition = [event.clientX, event.clientY];
		pointerType = event.pointerType;
		pointerId = event.pointerId;
	}
	else {
		pointerPosition = pointerType = pointerId = undefined;
	}
	pointerHandlers.forEach(handler => handler());
}

// Forgets the position if the event ends the followed pointer. A pointer of another type may still
// be active, it reports its own position again with its next event.
function endPointer(event) {
	if (event.pointerId === pointerId)
		setPointerPosition();
}

// Only one pointer is followed at a time. Further touch contacts belong to a gesture and are not
// hovering anything; following them as well would make the position jump between the fingers.
function setPrimaryPointerPosition(event) {
	if (event.isPrimary)
		setPointerPosition(event);
}

document.addEventListener("pointermove", setPrimaryPointerPosition, { capture: true, passive: true });
document.addEventListener("pointerdown", setPrimaryPointerPosition, { capture: true, passive: true });
document.addEventListener("pointerup", event => {
	// A touch or pen contact leaves no pointer behind when it ends
	if (event.pointerType !== "mouse")
		endPointer(event);
}, { capture: true, passive: true });
document.addEventListener("pointercancel", endPointer, { capture: true, passive: true });
document.addEventListener("pointerout", event => {
	// relatedTarget is only unset when the pointer has left the window entirely
	if (!event.relatedTarget)
		endPointer(event);
}, { capture: true, passive: true });

// Scrolling moves an element below a resting pointer without any pointer event. The scrolling
// element is not known here, so all scroll events are captured.
window.addEventListener("scroll", () => {
	pointerHandlers.forEach(handler => handler());
}, { capture: true, passive: true });
