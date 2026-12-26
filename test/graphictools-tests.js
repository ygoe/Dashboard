describe("avoidCollisions", () => {
	test("moves overlapping boxes apart around their center", () => {
		let first = { y: 50, height: 10 };
		let second = { y: 52, height: 10 };

		GraphicTools.avoidCollisions([first, second], 0, 100);

		assert.deepEqual([first.y, second.y], [46, 56]);
	});

	test("keeps boxes within the range", () => {
		let first = { y: 0, height: 10 };
		let second = { y: 100, height: 10 };

		GraphicTools.avoidCollisions([first, second], 0, 100);

		assert.deepEqual([first.y, second.y], [5, 95]);
	});

	test("does not move boxes without a collision", () => {
		let first = { y: 20, height: 10 };
		let second = { y: 40, height: 10 };

		GraphicTools.avoidCollisions([first, second], 0, 100);

		assert.deepEqual([first.y, second.y], [20, 40]);
	});
});

describe("blendColor", () => {
	test("mixes the color channels", () => {
		let blend = GraphicTools.blendColor;

		assert.equal(blend("#ff0000", "#0000ff", 0), "#ff0000", "only first color");
		assert.equal(blend("#ff0000", "#0000ff", 1), "#0000ff", "only second color");
		assert.equal(blend("#000000", "#ffffff", 0.5), "#808080", "both colors");
		assert.equal(blend("#ffffff", "rgba(0, 0, 0, 0.5)"), "#808080", "alpha value as ratio");
	});
});

describe("formatNumber", () => {
	test("formats numbers in English by default", () => {
		let format = GraphicTools.formatNumber;

		assert.equal(format(12.5), "13", "rounded to integer");
		assert.equal(format(1234567), "1,234,567", "group separators");
		assert.equal(format(0.5, 2), "0.50", "fixed decimals");
		assert.equal(format(1.996, 2), "2.00", "rounded to the next integer");
		assert.equal(format(0.5, -3), "0.5", "automatic decimals");
		assert.equal(format(2, -3), "2", "automatic decimals of an integer");
		assert.equal(format(0.01234, 5), "0.01234", "no group separators in the decimal part");
		assert.equal(format(-1.5, 1), "\u22121.5", "minus sign");
		assert.equal(format(-123), "\u2212123", "3 negative digits");
		assert.equal(format(-123456), "\u2212123,456", "6 negative digits");
		assert.equal(format(12.3456, -3, 3), "12.3", "significant digits");
		assert.equal(format(undefined), "", "undefined");
		assert.equal(format(null), "", "null");
		assert.equal(format(NaN), "NaN", "not a number");
	});

	test("formats numbers in German", () => {
		let format = GraphicTools.formatNumber;
		try {
			GraphicTools.setNumberFormat("de");

			assert.equal(format(0.5, 1), "0,5", "decimal separator");
			assert.equal(format(1234), "1234", "no group separator for 4 digits");
			assert.equal(format(12345), "12\u202f345", "group separator for 5 digits");
			assert.equal(format(-1234), "\u22121234", "no group separator for 4 negative digits");
			assert.equal(format(-123456), "\u2212123\u202f456", "group separator for 6 negative digits");
			assert.equal(format(0.01234, 5), "0,012\u202f34", "group separator in the decimal part");
		}
		finally {
			GraphicTools.setNumberFormat();
		}
	});
});

describe("formatText", () => {
	test("converts markup to safe HTML or plain text", () => {
		let format = GraphicTools.formatText;

		assert.equal(format("<b>a</b> <i>b</i>"), "<strong>a</strong> <em>b</em>", "font style");
		assert.equal(format("m<sup>3</sup>"), "m<sup>3</sup>", "superscript");
		assert.equal(format("<c red>a</c>"), '<span style="color: red;">a</span>', "color");
		assert.equal(format("<s 1.5>a</s>"), '<span style="font-size: 1.5em;">a</span>', "size");
		assert.equal(format("<l a.html>a</l>"), '<a href="a.html">a</a>', "link");
		assert.equal(format("a & b > c"), "a &amp; b &gt; c", "special characters");
		assert.equal(format("1 << 2"), "1 &lt; 2", "escaped tag start");
		assert.equal(format("1 < 2"), "1 &lt; 2", "tag start without end");
		assert.equal(format(undefined), "", "undefined");
		assert.equal(format("a<img src=x onerror=alert(1)>b"), "ab", "other HTML tag");
		assert.equal(format("<l javascript:alert(1)>a</l>"), "<a>a</a>", "script URL");
		assert.equal(format('<l a" onclick="b>a</l>'), '<a href="a&quot; onclick=&quot;b">a</a>', "quotes in a URL");
		assert.equal(format("<b>a</b> & <c red>b</c>", true), "a & b", "plain text");
	});
});

describe("getTextColor", () => {
	test("returns a color that contrasts with the background", () => {
		assert.equal(GraphicTools.getTextColor("#000080"), "white", "dark background");
		assert.equal(GraphicTools.getTextColor("#ffff80"), "black", "light background");
	});
});

describe("isScriptURL", () => {
	test("detects script URLs like the browser", () => {
		let isScriptURL = GraphicTools.isScriptURL;

		assert.equal(isScriptURL("javascript:alert(1)"), true, "script");
		assert.equal(isScriptURL(" JavaScript:alert(1)"), true, "leading space and upper case");
		assert.equal(isScriptURL("java\nscript:alert(1)"), true, "line break");
		assert.equal(isScriptURL("https://example.com/javascript:"), false, "absolute URL");
		assert.equal(isScriptURL("page.html"), false, "relative URL");
	});
});

describe("parseColor", () => {
	test("returns the color channels and alpha value", () => {
		assert.deepEqual(GraphicTools.parseColor("#ff8000"), [255, 128, 0, 1], "hexadecimal");
		assert.deepEqual(GraphicTools.parseColor("rgba(1, 2, 3, 0.5)"), [1, 2, 3, 0.5], "with alpha");
		assert.deepEqual(GraphicTools.parseColor("lime"), [0, 255, 0, 1], "named color");
	});
});

describe("parseNumber", () => {
	test("reads formatted numbers", () => {
		assert.equal(GraphicTools.parseNumber("1,234,567.5"), 1234567.5, "separators");
		assert.equal(GraphicTools.parseNumber("\u22122"), -2, "minus sign");
		assert.equal(GraphicTools.parseNumber(""), null, "empty");
	});
});

describe("selectColor", () => {
	test("selects the color for the theme", () => {
		assert.equal(GraphicTools.selectColor("red;blue", "f", false), "red", "light theme");
		assert.equal(GraphicTools.selectColor("red;blue", "f", true), "blue", "dark theme");
		assert.equal(GraphicTools.selectColor("red", "f", true), "red", "single color");
		assert.equal(GraphicTools.selectColor(undefined, "f", false), undefined, "undefined");
	});
});

describe("setGridStops", () => {
	// Returns the data object after the stops were set, with only the labeled stops.
	function getLabeledStops(minValue, maxValue, unit) {
		let data = { stops: [], minValue, maxValue, unit, availSpace: 100, fontSize: 10 };
		GraphicTools.setGridStops(data);
		data.stops = data.stops.filter(stop => stop[1] !== undefined).map(stop => stop.slice(0, 2));
		return data;
	}

	test("places labels at even values", () => {
		assert.deepEqual(
			getLabeledStops(0, 100).stops,
			[[0, "0"], [20, "20"], [40, "40"], [60, "60"], [80, "80"], [100, "100"]]);
	});

	test("scales the unit to large values", () => {
		let data = getLabeledStops(0, 5000, "W");

		assert.equal(data.displayUnit, "kW", "unit");
		assert.deepEqual(data.stops.at(-1), [5000, "5"], "last stop");
	});

	test("does not scale a unit with an exponent", () => {
		let data = getLabeledStops(0, 5000, "m³");

		assert.equal(data.displayUnit, "m³", "unit");
		assert.deepEqual(data.stops.at(-1), [5000, "5,000"], "last stop");
	});
});

describe("setLogGridStops", () => {
	test("places labels at all powers of the base including the limits", () => {
		let data = {
			stops: [],
			minValue: 1,
			maxValue: 1000,
			logBase: 10,
			availSpace: 200,
			fontSize: 10
		};

		GraphicTools.setLogGridStops(data);

		assert.deepEqual(
			data.stops.filter(stop => stop[1] !== undefined),
			[[1, "1"], [10, "10"], [100, "100"], [1000, "1,000"]]);
	});
});
