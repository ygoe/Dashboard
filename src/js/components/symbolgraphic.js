// Publish functions
window.SymbolGraphic = SymbolGraphic;

// Let all SymbolGraphic instances blink synchronously
let blinkInterval;
let globalBlinkState = 0;
let blinkingSymbols = [];

function registerBlinking(item) {
	if (!blinkInterval) {
		blinkInterval = setInterval(onBlinkInterval, 500);
		document.addEventListener("visibilitychange", onVisibilityChange);
	}
	let i = blinkingSymbols.indexOf(item);
	if (i === -1)
		blinkingSymbols.push(item);
}

function unregisterBlinking(item) {
	let i = blinkingSymbols.indexOf(item);
	if (i !== -1)
		blinkingSymbols.splice(i, 1);
	if (blinkInterval && blinkingSymbols.length === 0) {
		clearInterval(blinkInterval);
		blinkInterval = undefined;
		globalBlinkState = 0;
		document.removeEventListener("visibilitychange", onVisibilityChange);
	}
}

function onBlinkInterval() {
	globalBlinkState = 1 - globalBlinkState;
	blinkingSymbols.forEach(s => s.updateBlink(globalBlinkState));
}

function onVisibilityChange() {
	// Stop blinking if document.hidden, restart when the document becomes visible again
	if (document.hidden) {
		clearInterval(blinkInterval);
	}
	else {
		globalBlinkState = 0;
		blinkingSymbols.forEach(s => s.updateBlink(globalBlinkState));
		blinkInterval = setInterval(onBlinkInterval, 500);
	}
}

// Creates a new symbol graphic element inside the container.
//
// container: The HTML element.
// options: Object with the following keys:
// - width: The width of the symbol element in pixels.
// - height: The height of the symbol element in pixels.
// - padding: The padding around the outside borders in pixels. Default: 0.
// - symbolName: The name of the default symbol to display, including parameters.
// - blink: Indicates whether the symbol or a part of it is blinking. Default: false.
// - dark: Indicates whether the dark theme is used.
// - map: The value to symbol map. Array of objects with the following keys:
//   - min: The lowest value to map.
//   - max: The highest value to map.
//   - symbolName: The name of the symbol to display, including parameters.
//   - blink: Indicates whether the symbol or a part of it is blinking. Default: false.
// value: The current value to display.
function SymbolGraphic(container, options, value) {
	// Allow calling without "new" keyword
	if (!(this instanceof SymbolGraphic))
		return new SymbolGraphic(container, options, value);


	// ==================== Private fields ====================

	let instance = this;
	let svg = {};
	let width, height;
	let padding = 0;
	let innerWidth, innerHeight, minLength;
	let centerX, centerY;
	let map;
	let defaultSymbolName;
	let blink, blinkState;
	let anchorX, anchorY;
	let darkTheme;


	// ==================== Object methods ====================

	// Sets new options.
	this.setOptions = newOptions => {
		applyOptions(newOptions);
	};

	// Sets the current value.
	this.setValue = newValue => {
		value = newValue;
	};

	// Gets the symbol's anchor point relative to its center in pixels.
	this.getAnchor = () => [anchorX - centerX, anchorY - centerY];

	// Redraws the symbol with the current options and value.
	this.redraw = redraw;

	// Updates the symbol's blink state.
	this.updateBlink = updateBlink;

	// Completely removes the symbol from the container.
	this.remove = () => {
		unregisterBlinking(instance);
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
		width = options.width || 100;
		height = options.height || 100;
		padding = options.padding || 0;
		map = options.map;
		defaultSymbolName = options.symbolName;
		blink = !!options.blink;
		blinkState = 0;

		anchorX = width / 2;
		anchorY = height / 2;
	}

	function selectColor(colorSpec) {
		return GraphicTools.selectColor(colorSpec, "f", darkTheme);
	}

	function redraw() {
		if (svg.svg)
			svg.svg.parentNode?.removeChild(svg.svg);
		for (let key in svg) {
			delete svg[key];
		}

		svg.svg = SVG.create("svg", container, null, {
			"width": width + "px",
			"height": height + "px",
			"style": "display: block;"
		});
		svg.svg.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");

		innerWidth = width - 2 * padding;
		innerHeight = height - 2 * padding;
		minLength = Math.min(innerWidth, innerHeight);
		centerX = innerWidth / 2;
		centerY = innerHeight / 2;
		anchorX = centerX;
		anchorY = centerY;

		let symbolName = defaultSymbolName;
		let actualBlink = blink;
		let rangeBlink = undefined;
		if (map) {
			map.forEach(range => {
				if ((range.min === undefined || value >= range.min) &&
					(range.max === undefined || value <= range.max)) {
					symbolName = range.symbolName;
					rangeBlink = range.blink;
					// Let later ranges overwrite this
				}
			});
		}
		// Use the actually selected symbol's range blink setting to override the item's default
		// blink setting (can only enable, not disable)
		if (rangeBlink)
			actualBlink = true;

		drawSymbol(symbolName);
		// A symbol that no value is mapped to is only a decoration
		SVG.setAccessibleName(svg.svg, map?.length > 0 ? GraphicTools.getValueLabel(value) : "");

		if (actualBlink)
			registerBlinking(instance);
		else
			unregisterBlinking(instance);
	}

	function updateBlink(state) {
		blinkState = state;
		redraw();
	}

	function drawSymbol(symbolName) {
		if (typeof symbolName !== "string")
			return;

		svg.symbol = SVG.create("g", svg.svg, null, {
			"transform": "translate(" + padding + " " + padding + ")"
		});

		switch (symbolName) {
			case "traffic-lights-off":
				drawTrafficLights(0);
				break;
			case "traffic-lights-red":
				drawTrafficLights(1);
				break;
			case "traffic-lights-yellow":
				drawTrafficLights(2);
				break;
			case "traffic-lights-green":
				drawTrafficLights(4);
				break;
			case "signal-tower-off":
				drawSignalTower(0);
				break;
			case "signal-tower-red":
				drawSignalTower(1);
				break;
			case "signal-tower-yellow":
				drawSignalTower(2);
				break;
			case "signal-tower-green":
				drawSignalTower(4);
				break;
		}

		if (symbolName.match(/^map-marker-/))   // append color (name, hex or rgb)
			drawMapMarker(selectColor(symbolName.substring(11)));
		if (symbolName.match(/^map-pin-/))   // append color (name, hex or rgb)
			drawMapPin(selectColor(symbolName.substring(8)));
		if (symbolName.match(/^flag-right-/))   // append color (name, hex or rgb)
			drawFlagRight(selectColor(symbolName.substring(11)));
		if (symbolName.match(/^flag-left-/))   // append color (name, hex or rgb)
			drawFlagLeft(selectColor(symbolName.substring(10)));
		if (symbolName.match(/^flag3-right-/))   // append color (name, hex or rgb)
			drawFlag3Right(selectColor(symbolName.substring(12)));
		if (symbolName.match(/^flag3-left-/))   // append color (name, hex or rgb)
			drawFlag3Left(selectColor(symbolName.substring(11)));
		if (symbolName.match(/^flagw-right-/))   // append color (name, hex or rgb)
			drawFlagWavyRight(selectColor(symbolName.substring(12)));
		if (symbolName.match(/^flagw-left-/))   // append color (name, hex or rgb)
			drawFlagWavyLeft(selectColor(symbolName.substring(11)));
		if (symbolName.match(/^house1-/))   // append color (name, hex or rgb)
			drawHouse(1, selectColor(symbolName.substring(7)));
		if (symbolName.match(/^house2-/))   // append color (name, hex or rgb)
			drawHouse(2, selectColor(symbolName.substring(7)));
		if (symbolName.match(/^house3-/))   // append color (name, hex or rgb)
			drawHouse(3, selectColor(symbolName.substring(7)));
		if (symbolName.match(/^house4-/))   // append color (name, hex or rgb)
			drawHouse(4, selectColor(symbolName.substring(7)));
		if (symbolName.match(/^house5-/))   // append color (name, hex or rgb)
			drawHouse(5, selectColor(symbolName.substring(7)));
		if (symbolName.match(/^check-/))   // append color (name, hex or rgb)
			drawCheck(selectColor(symbolName.substring(6)));
		if (symbolName.match(/^cross-/))   // append color (name, hex or rgb)
			drawCross(selectColor(symbolName.substring(6)));
		if (symbolName.match(/^triangle-/))   // append color (name, hex or rgb)
			drawTriangle(selectColor(symbolName.substring(9)));
		if (symbolName.match(/^square-/))   // append color (name, hex or rgb)
			drawSquare(selectColor(symbolName.substring(7)));
		if (symbolName.match(/^hexagon-/))   // append color (name, hex or rgb)
			drawHexagon(selectColor(symbolName.substring(8)));
		if (symbolName.match(/^octagon-/))   // append color (name, hex or rgb)
			drawOctagon(selectColor(symbolName.substring(8)));
		if (symbolName.match(/^sun-/))   // append color (name, hex or rgb)
			drawSun(selectColor(symbolName.substring(4)));
		if (symbolName.match(/^moon-/))   // append color (name, hex or rgb)
			drawMoon(selectColor(symbolName.substring(5)));
		if (symbolName.match(/^cloud-/))   // append color (name, hex or rgb)
			drawCloud(selectColor(symbolName.substring(6)));
		if (symbolName.match(/^waterdrops-/))   // append color (name, hex or rgb)
			drawWaterdrops(selectColor(symbolName.substring(11)));
		if (symbolName.match(/^snowflake-/))   // append color (name, hex or rgb)
			drawSnowflake(selectColor(symbolName.substring(10)));
		if (symbolName.match(/^thunderbolt-/))   // append color (name, hex or rgb)
			drawThunderbolt(selectColor(symbolName.substring(12)));
	}

	function drawTrafficLights(lights) {
		let boxWidth = innerHeight / 2.75;
		let boxHeight = innerHeight;
		if (boxWidth > innerWidth) {
			boxWidth = innerWidth;
			boxHeight = innerWidth * 2.75;
		}

		if (blinkState === 1)
			lights = 0;

		SVG.create("rect", svg.symbol, null, {
			"x": centerX - boxWidth / 2,
			"y": centerY - boxHeight / 2,
			"width": boxWidth,
			"height": boxHeight,
			"stroke": "none",
			"fill": "#222222"
		});
		SVG.create("circle", svg.symbol, null, {
			"cx": centerX,
			"cy": centerY - boxHeight / 2 + boxWidth / 2,
			"r": boxWidth * 0.38,
			"stroke": "none",
			"fill": "#ff0000",
			"opacity": lights & 1 ? 1 : 0.2,
			"filter": lights & 1 ? "drop-shadow(0 0 " + (boxWidth / 6) + "px rgb(255, 0, 0, 0.5))" : ""
		});
		SVG.create("circle", svg.symbol, null, {
			"cx": centerX,
			"cy": centerY,
			"r": boxWidth * 0.38,
			"stroke": "none",
			"fill": "#ffd700",
			"opacity": lights & 2 ? 1 : 0.1,
			"filter": lights & 2 ? "drop-shadow(0 0 " + (boxWidth / 6) + "px rgb(255, 215, 0, 0.5))" : ""
		});
		SVG.create("circle", svg.symbol, null, {
			"cx": centerX,
			"cy": centerY + boxHeight / 2 - boxWidth / 2,
			"r": boxWidth * 0.38,
			"stroke": "none",
			"fill": "#00dd00",
			"opacity": lights & 4 ? 1 : 0.15,
			"filter": lights & 4 ? "drop-shadow(0 0 " + (boxWidth / 6) + "px rgb(0, 221, 0, 0.5))" : ""
		});
	}

	function drawSignalTower(lights) {
		let boxWidth = innerHeight / 2.75;
		let boxHeight = innerHeight;
		if (boxWidth > innerWidth) {
			boxWidth = innerWidth;
			boxHeight = innerWidth * 2.75;
		}

		if (blinkState === 1)
			lights = 0;

		SVG.create("rect", svg.symbol, null, {
			"x": centerX - boxWidth / 2,
			"y": centerY - boxHeight / 2,
			"width": boxWidth,
			"height": boxHeight,
			"stroke": "none",
			"fill": "#222222"
		});
		SVG.create("rect", svg.symbol, null, {
			"x": centerX - boxWidth / 2,
			"y": centerY - boxHeight * 0.45,
			"width": boxWidth,
			"height": boxHeight * 0.3,
			"stroke": "none",
			"fill": "#ff0000",
			"opacity": lights & 1 ? 1 : 0.2,
			"filter": lights & 1 ? "drop-shadow(0 0 " + (boxWidth / 6) + "px rgb(255, 0, 0, 0.5))" : ""
		});
		SVG.create("rect", svg.symbol, null, {
			"x": centerX - boxWidth / 2,
			"y": centerY - boxHeight * 0.15,
			"width": boxWidth,
			"height": boxHeight * 0.3,
			"stroke": "none",
			"fill": "#ffd700",
			"opacity": lights & 2 ? 1 : 0.1,
			"filter": lights & 2 ? "drop-shadow(0 0 " + (boxWidth / 6) + "px rgb(255, 215, 0, 0.5))" : ""
		});
		SVG.create("rect", svg.symbol, null, {
			"x": centerX - boxWidth / 2,
			"y": centerY + boxHeight * 0.15,
			"width": boxWidth,
			"height": boxHeight * 0.3,
			"stroke": "none",
			"fill": "#00dd00",
			"opacity": lights & 4 ? 1 : 0.15,
			"filter": lights & 4 ? "drop-shadow(0 0 " + (boxWidth / 6) + "px rgb(0, 221, 0, 0.5))" : ""
		});
	}

	function drawMapMarker(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (90 + 2 * padding) + " " + (90 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M33.83,3.13C27.159,5.737 21.864,11.004 19.22,17.66C15.3,27.6 16.86,37.29 21.75,44.56C26.825,52.06 31.143,60.046 34.64,68.4C37.23,74.66 39.72,80.97 41.79,86.76C42.275,88.112 43.564,89.019 45,89.019C46.436,89.019 47.725,88.112 48.21,86.76C50.45,80.48 53.21,73.57 56.03,66.76C59.291,59.031 63.339,51.659 68.11,44.76C71.293,40.121 72.998,34.626 73,29C73,9.89 53.93,-4.72 33.83,3.13ZM45,18C51.071,18 56,22.929 56,29C56,35.071 51.071,40 45,40C38.929,40 34,35.071 34,29C34,22.929 38.929,18 45,18Z",
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * 88 / 90;
	}

	function drawMapPin(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("rect", svg.symbol, null, {
			"x": 47,
			"y": 52,
			"width": 6,
			"height": 46,
			"stroke": "none",
			"fill": "black"
		});
		SVG.create("circle", svg.symbol, null, {
			"cx": 50,
			"cy": 29,
			"r": 27,
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		SVG.create("path", svg.symbol, null, {
			"d": "M38.273,27.871l-5.423,-0.936c1.239,-7.239 6.662,-13.075 13.792,-14.837l1.321,5.34c-5.01,1.239 -8.837,5.341 -9.69,10.433Z",
			"stroke": "none",
			"fill": "white",
			"opacity": 0.8
		});
		anchorY = padding + innerHeight * 98 / 100;
	}

	function drawFlagBase(x) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("rect", svg.symbol, null, {
			"x": x - 3,
			"y": 4,
			"width": 6,
			"height": 94,
			"stroke": "none",
			"fill": "black"
		});
		anchorX = padding + innerHeight * x / 100;
	}

	function drawFlagRight(color) {
		drawFlagBase(21);
		SVG.create("rect", svg.symbol, null, {
			"x": 24,
			"y": 5,
			"width": 58,
			"height": 40,
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * 98 / 100;
	}

	function drawFlagLeft(color) {
		drawFlagBase(79);
		SVG.create("rect", svg.symbol, null, {
			"x": 18,
			"y": 5,
			"width": 58,
			"height": 40,
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * 98 / 100;
	}

	function drawFlag3Right(color) {
		drawFlagBase(21);
		SVG.create("path", svg.symbol, null, {
			"d": "M82,25l-58,-20l0,40l58,-20Z",
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * 98 / 100;
	}

	function drawFlag3Left(color) {
		drawFlagBase(79);
		SVG.create("path", svg.symbol, null, {
			"d": "M18,25l58,-20l-0,40l-58,-20Z",
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * 98 / 100;
	}

	function drawFlagWavyRight(color) {
		drawFlagBase(21);
		SVG.create("path", svg.symbol, null, {
			"d": "M82,5c-20,10 -38,-10 -58,0l0,40c20,-10 38,10 58,0l-0,-40Z",
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * 98 / 100;
	}

	function drawFlagWavyLeft(color) {
		drawFlagBase(79);
		SVG.create("path", svg.symbol, null, {
			"d": "M18,5c20,10 38,-10 58,0l-0,40c-20,-10 -38,10 -58,0l0,-40Z",
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * 98 / 100;
	}

	function drawHouse(type, color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		let d, bottom;
		switch (type) {
			case 1:
				d = "M90,50l5,-0l-45,-40l-45,40l5,-0l0,40l15,0l0,-35l20,-0l0,35l45,0l0,-40Zm-15,5l-20,0l0,20l20,0l0,-20Z";
				bottom = 90;
				break;
			case 2:
				d = "M90,50l5,-0l-45,-40l-45,40l5,-0l0,40l20,0l0,-25l15,-0l0,25l45,0l0,-40Zm-20,15l-15,0l0,15l15,0l0,-15Zm0,-28l-15,0l0,15l15,0l0,-15Zm-25,0l-15,0l0,15l15,0l0,-15Z";
				bottom = 90;
				break;
			case 3:
				d = "M80,35l5,0l-35,-30l-35,30l5,0l0,60l10,0l0,-20l10,-0l0,20l40,0l0,-60Zm-10,40l-10,0l0,10l10,0l0,-10Zm-15,0l-10,0l0,10l10,0l0,-10Zm0,-20l-10,0l0,10l10,0l0,-10Zm15,0l-10,0l0,10l10,0l0,-10Zm-30,0l-10,0l0,10l10,0l0,-10Zm15,-20l-10,0l0,10l10,0l0,-10Zm-15,0l-10,0l0,10l10,0l0,-10Zm30,0l-10,0l0,10l10,0l0,-10Z";
				bottom = 95;
				break;
			case 4:
				d = "M80,5l-60,0l0,90l10,0l0,-20l10,-0l0,20l40,0l0,-90Zm-10,70l-10,0l0,10l10,0l0,-10Zm-15,0l-10,0l0,10l10,0l0,-10Zm0,-20l-10,0l0,10l10,0l0,-10Zm15,0l-10,0l0,10l10,0l0,-10Zm-30,0l-10,0l0,10l10,0l0,-10Zm15,-20l-10,0l0,10l10,0l0,-10Zm-15,0l-10,0l0,10l10,0l0,-10Zm30,0l-10,0l0,10l10,0l0,-10Zm-30,-19l-10,0l0,10l10,0l0,-10Zm15,0l-10,0l0,10l10,0l0,-10Zm15,0l-10,0l0,10l10,0l0,-10Z";
				bottom = 95;
				break;
			case 5:
				d = "M95,45l-30,-15l0,15l-30,-15l0,15l-30,-15l0,50l10,0l0,-20l10,0l0,20l70,0l0,-35Zm-40,15l-10,0l0,10l10,0l0,-10Zm-15,0l-10,0l0,10l10,0l0,-10Zm45,0l-10,0l0,10l10,0l0,-10Zm-15,0l-10,0l0,10l10,0l0,-10Z";
				bottom = 80;
				break;
		}
		SVG.create("path", svg.symbol, null, {
			"d": d,
			"fill-rule": "evenodd",
			"stroke": "black",
			"stroke-width": "1.3px",
			"fill": color
		});
		anchorY = padding + innerHeight * bottom / 100;
	}

	function drawCheck(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M4.697,50.303L40,85.607L95.303,30.303L84.697,19.697L40,64.393C40,64.393 15.303,39.697 15.303,39.697L4.697,50.303Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawCross(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M50,39.393L20.303,9.697L9.697,20.303L39.393,50L9.697,79.697L20.303,90.303L50,60.607L79.697,90.303L90.303,79.697L60.607,50L90.303,20.303L79.697,9.697L50,39.393Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawTriangle(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M50,13.194L92.5,86.806L7.5,86.806L50,13.194Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawSquare(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M10,10L90,10L90,90L10,90Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawHexagon(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M92.5,50L71.25,86.806L28.75,86.806L7.5,50L28.75,13.194L71.25,13.194L92.5,50Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawOctagon(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M33.736,10.735L66.264,10.735L89.265,33.736L89.265,66.264L66.264,89.265L33.736,89.265L10.735,66.264L10.735,33.736L33.736,10.735Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawSun(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M50,5L54.296,16.09C55.526,19.263 58,21.794 61.144,23.097C64.288,24.399 67.827,24.358 70.94,22.984L81.82,18.18L77.016,29.06C75.642,32.173 75.601,35.712 76.903,38.856C78.206,42 80.737,44.474 83.91,45.704L95,50L83.91,54.296C80.737,55.526 78.206,58 76.903,61.144C75.601,64.288 75.642,67.827 77.016,70.94L81.82,81.82L70.94,77.016C67.827,75.642 64.288,75.601 61.144,76.903C58,78.206 55.526,80.737 54.296,83.91L50,95L45.704,83.91C44.474,80.737 42,78.206 38.856,76.903C35.712,75.601 32.173,75.642 29.06,77.016L18.18,81.82L22.984,70.94C24.358,67.827 24.399,64.288 23.097,61.144C21.794,58 19.263,55.526 16.09,54.296L5,50L16.09,45.704C19.263,44.474 21.794,42 23.097,38.856C24.399,35.712 24.358,32.173 22.984,29.06L18.18,18.18L29.06,22.984C32.173,24.358 35.712,24.399 38.856,23.097C42,21.794 44.474,19.263 45.704,16.09L50,5Z",
			"stroke": color,
			"fill": "none",
			"stroke-width": "4px",
			"stroke-linejoin": "round"
		});
		SVG.create("circle", svg.symbol, null, {
			"cx": "50",
			"cy": "50",
			"r": "22",
			"stroke": "none",
			"fill": color
		});
	}

	function drawMoon(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M88.797,81.014C80.599,89.627 69.024,95 56.203,95C31.367,95 11.203,74.836 11.203,50C11.203,25.164 31.367,5 56.203,5C57.517,5 58.818,5.056 60.105,5.167C52.419,13.243 47.699,24.165 47.699,36.181C47.699,59.703 65.786,79.035 88.797,81.014Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawCloud(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M19.663,42.389C20.601,32.002 29.341,23.851 39.97,23.851C47.777,23.851 54.565,28.248 57.99,34.697C59.803,33.871 61.817,33.41 63.939,33.41C71.809,33.41 78.209,39.751 78.306,47.599C79.063,47.476 79.84,47.412 80.631,47.412C88.562,47.412 95,53.85 95,61.78C95,69.71 88.562,76.149 80.631,76.149L21.957,76.149C12.598,76.149 5,68.55 5,59.192C5,50.611 11.388,43.51 19.663,42.389Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawWaterdrops(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M23.239,41.595C23.239,41.595 6.894,67.537 6.894,78.654C6.894,87.676 14.218,95 23.239,95C32.261,95 39.585,87.676 39.585,78.654C39.585,67.537 23.239,41.595 23.239,41.595ZM76.761,30.669C76.761,30.669 60.415,56.61 60.415,67.728C60.415,76.749 67.739,84.074 76.761,84.074C85.782,84.074 93.106,76.749 93.106,67.728C93.106,56.61 76.761,30.669 76.761,30.669ZM46.888,5C46.888,5 35.687,22.776 35.687,30.394C35.687,36.576 40.706,41.595 46.888,41.595C53.07,41.595 58.089,36.576 58.089,30.394C58.089,22.776 46.888,5 46.888,5Z",
			"stroke": "none",
			"fill": color
		});
	}

	function drawSnowflake(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M50,5L50,95 M81.82,18.18L18.18,81.82 M95,50L5,50 M81.82,81.82L18.18,18.18 M38.188,7.251L49.812,19L61.812,7 M71.875,11.419L71.787,27.947L88.758,27.947 M92.749,38.187L81,49.812L93,61.812 M88.581,71.875L72.053,71.787L72.053,88.758 M61.813,92.749L50.188,81L38.188,93 M28.125,88.581L28.213,72.053L11.242,72.053 M7.251,61.813L19,50.188L7,38.188 M11.419,28.125L27.947,28.213L27.947,11.242",
			"stroke": color,
			"fill": "none",
			"stroke-width": "6px",
			"stroke-linecap": "round"
		});
	}

	function drawThunderbolt(color) {
		SVG.setAttribute(svg.svg, "viewBox", "0 0 " + (100 + 2 * padding) + " " + (100 + 2 * padding));
		SVG.create("path", svg.symbol, null, {
			"d": "M38.978,5L70.984,5L52.383,34.786L77.12,27.647C57.85,53.431 39.934,76.394 24.109,95C29.896,79.172 36.061,63.723 42.709,48.757L22.88,54.426L38.978,5Z",
			"stroke": "none",
			"fill": color
		});
	}
}
