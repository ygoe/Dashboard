// The names and dashboard options of layouts that put the items into additional elements.
let wrappedLayouts = [
	["the print preview", { printPreview: true }],
	["a scaled layout", { dashboardWidth: 1600, autoScale: true }]
];

// Returns those of the expected texts that an item does not display in its SVG drawing.
function getMissingSvgTexts(item, expectedTexts) {
	let texts = [...item._node.querySelectorAll("svg text")].map(element => element.textContent);
	return expectedTexts.filter(text => !texts.includes(text));
}

// ==================== Item types ====================

describe("gauge item", () => {
	test("renders the scale with its unit", async ({ container }) => {
		let options = { unit: "km/h", minValue: 0, maxValue: 100 };
		let item = { type: "gauge", options, _value: 50 };

		await runWithDashboard(container, [item], {}, () => {
			assert.deepEqual(getMissingSvgTexts(item, ["0", "100", "km/h"]), []);
		});
	});
});

describe("horizontal layout", () => {
	test("wraps its items by their minimum width", async ({ container }) => {
		let items = ["a", "b", "c"].map(content =>
			({ type: "text", content, "horizontal:minWidth": 300 }));
		let layout = { type: "horizontal", items };

		await runWithDashboard(container, [layout], { betweenItemSpacing: 8 }, () => {
			let [first, second, third] = items.map(item => item._node.getBoundingClientRect());
			assert.equal(second.top, first.top, "vertical position of the second item");
			assert.equal(second.left - first.right, 8, "space between the first and second item");
			assert.equal(third.left, first.left, "horizontal position of the third item");
			assert.equal(third.top - first.bottom, 8, "space between the rows");
		});
	});
});

describe("image item", () => {
	test("renders the image that the value is mapped to", async ({ container }) => {
		let map = [{ max: 0, src: "data:,0" }, { min: 1, src: "data:,1" }];
		let item = { type: "image", map, _value: 1 };

		await runWithDashboard(container, [item], {}, () => {
			let imageElement = item._node.querySelector(".image-content > span");
			assert.equal(imageElement.style.backgroundImage, 'url("data:,1")');
		});
	});
});

describe("plot item", () => {
	test("renders the series label and value axis", async ({ container }) => {
		let values = [
			{ time: new Date("2024-07-10 11:30"), value: 0 },
			{ time: new Date("2024-07-10 11:40"), value: 100 }
		];
		let seriesList = [{ label: "Power", color: "red", _values: values }];
		let item = { type: "plot", options: { timeSpanSeconds: 3600, seriesList } };
		let options = { currentTimeOverride: new Date("2024-07-10 12:00") };

		await runWithDashboard(container, [item], options, () => {
			assert.deepEqual(getMissingSvgTexts(item, ["Power", "0", "100"]), []);
		});
	});
});

describe("text item", () => {
	test("renders its content with markup", async ({ container }) => {
		let item = { type: "text", content: "a <b>b</b>" };

		await runWithDashboard(container, [item], {}, () => {
			assert.equal(item._node.querySelector(".text-content").innerHTML, "a <strong>b</strong>");
		});
	});
});

describe("item of an unknown type", () => {
	test("renders its title and a placeholder", async ({ container }) => {
		let item = { type: "unknown", title: "Title" };
		let originalError = console.error;
		console.error = () => { };
		try {
			await runWithDashboard(container, [item], {}, () => {
				assert.equal(item._node.textContent, "Title?");
			});
		}
		finally {
			console.error = originalError;
		}
	});
});

describe("value item", () => {
	test("renders its title and the value with unit and description", async ({ container }) => {
		let item = {
			type: "value",
			title: "Title",
			values: [{ unit: "km", decimals: 1, description: "today", _value: 1.5 }]
		};

		await runWithDashboard(container, [item], {}, () => {
			assert.equal(item._node.textContent, "Title1.5kmtoday");
		});
	});

	test("multiplies the value with the factor", async ({ container }) => {
		let item = { type: "value", values: [{ factor: 0.001, decimals: 1, _value: 1500 }] };

		await runWithDashboard(container, [item], {}, () => {
			assert.equal(item._node.querySelector(".value-content").textContent, "1.5");
		});
	});

	test("renders the text that the value is mapped to", async ({ container }) => {
		let map = [{ max: 0, text: "off" }, { min: 1, text: "on" }];
		let item = { type: "value", values: [{ map, _value: 1 }] };

		await runWithDashboard(container, [item], {}, () => {
			assert.equal(item._node.querySelector(".value-content").textContent, "on");
		});
	});
});

describe("vertical layout", () => {
	test("stacks its items in full width", async ({ container }) => {
		let items = [{ type: "text", content: "a" }, { type: "text", content: "b" }];

		await runWithDashboard(container, items, { betweenItemSpacing: 8 }, () => {
			let [first, second] = items.map(item => item._node.getBoundingClientRect());
			assert.equal(first.width, container.offsetWidth, "width of the first item");
			assert.equal(second.width, container.offsetWidth, "width of the second item");
			assert.equal(second.top - first.bottom, 8, "space between the items");
		});
	});
});

// ==================== Accessible names ====================

// Returns the accessibility attributes of the drawing or image of an item.
function getImageName(item) {
	let element = item._node.querySelector("svg:not(.link-icon), .image-content > span");
	return {
		role: element.getAttribute("role"),
		label: element.getAttribute("aria-label"),
		hidden: element.getAttribute("aria-hidden")
	};
}

describe("accessible name", () => {
	let currentTimeOverride = new Date("2024-07-10 12:00");
	let createValues = (...values) =>
		values.map((value, i) => ({ time: new Date(2024, 6, 10, 11, 10 * (i + 1)), value }));

	let imageRows = [
		["the value and unit of a gauge",
			{ type: "gauge", options: { unit: "km/h", minValue: 0, maxValue: 100 }, _value: 48.5 },
			"48.5 km/h"],
		["a dash for a gauge without a value",
			{ type: "gauge", options: { unit: "km/h", minValue: 0, maxValue: 100 } },
			"–"],
		["the value of a mapped symbol",
			{ type: "symbol", options: { map: [{ min: 1, symbolName: "check" }] }, _value: 1 },
			"1"],
		["the value of a mapped image",
			{ type: "image", map: [{ min: 1, src: "data:,1" }], _value: 1 },
			"1"],
		["the title of a fixed image",
			{ type: "image", title: "Floor plan", src: "data:,1" },
			"Floor plan"],
		["each visible value of a pie chart with its share",
			{
				type: "piechart",
				options: {
					values: [
						{ label: "Gas", _value: 30 },
						{ label: "Coal", _value: 10, hidden: true },
						{ label: "Solar", _value: 90 },
						{ label: "Wind" }
					]
				}
			},
			"Gas: 30 (25 %), Solar: 90 (75 %), Wind: –"],
		["the last value of each visible series of a plot with the unit of its axis",
			{
				type: "plot",
				options: {
					timeSpanSeconds: 3600,
					unit: "W",
					unit2: "V",
					seriesList: [
						{ label: "Power", _values: createValues(100, 250) },
						{ label: "Voltage", secondary: true, _values: createValues(230, 231, null) },
						{ label: "Hidden", hidden: true, _values: createValues(1) },
						{ label: "Empty" }
					]
				}
			},
			"Power: 250 W, Voltage: 231 V, Empty: –"],
		["the last value of a heatmap",
			{
				type: "heatmap",
				options: {
					rowCount: 1,
					rowInterval: 86400,
					columnInterval: 3600,
					unit: "°C",
					seriesList: [{ _values: createValues(20, 21.5) }]
				}
			},
			"21.5 °C"]
	];
	for (let [description, item, expected] of imageRows) {
		test(`is ${description}`, async ({ container }) => {
			await runWithDashboard(container, [item], { currentTimeOverride }, () => {
				assert.deepEqual(getImageName(item), { role: "img", label: expected, hidden: null });
			});
		});
	}

	for (let [description, item] of [
		["a fixed symbol", { type: "symbol", options: { symbolName: "check" } }],
		["a fixed image without a title", { type: "image", src: "data:,1" }]
	]) {
		test(`is missing for ${description}, which is hidden`, async ({ container }) => {
			await runWithDashboard(container, [item], {}, () => {
				assert.deepEqual(getImageName(item), { role: null, label: null, hidden: "true" });
			});
		});
	}

	test("keeps the cells of a heatmap with displayed values accessible", async ({ container }) => {
		let options = {
			rowCount: 1,
			rowInterval: 86400,
			columnInterval: 3600,
			showValues: true,
			seriesList: [{ _values: createValues(20) }]
		};
		let item = { type: "heatmap", options };

		await runWithDashboard(container, [item], { currentTimeOverride }, () => {
			assert.deepEqual(getImageName(item), { role: "group", label: "20", hidden: null });
		});
	});

	test("follows a new value of a gauge and a plot", async ({ container }) => {
		let gauge = { type: "gauge", options: { minValue: 0, maxValue: 100 }, _value: 1 };
		let series = { label: "a", _values: createValues(1) };
		let plot = { type: "plot", options: { timeSpanSeconds: 3600, seriesList: [series] } };

		await runWithDashboard(container, [gauge, plot], { currentTimeOverride }, async () => {
			gauge._value = 2;
			gauge._update();
			series._values = createValues(1, 2);
			plot._update(series);

			assert.equal(getImageName(gauge).label, "2", "gauge");
			await waitUntil(() => getImageName(plot).label === "a: 2");
		});
	});

	for (let type of ["value", "horizontal", "vertical"]) {
		test(`of a ${type} item is its title`, async ({ container }) => {
			let item = { type, title: "Living\nroom", items: [] };

			await runWithDashboard(container, [item], {}, () => {
				assert.equal(item._node.getAttribute("role"), "group", "role");
				assert.equal(item._node.getAttribute("aria-label"), "Living room", "label");
			});
		});
	}

	test("of an item follows a changed title and disappears with it", async ({ container }) => {
		let item = { type: "value", title: "a" };

		await runWithDashboard(container, [item], {}, () => {
			item.title = "b";
			item._redraw();
			assert.equal(item._node.getAttribute("aria-label"), "b", "after changing the title");

			item.title = " ";
			item._redraw();
			assert.equal(item._node.hasAttribute("role"), false, "role with a placeholder title");
			assert.equal(item._node.hasAttribute("aria-label"), false, "label with a placeholder title");
		});
	});
});

// ==================== Object methods ====================

describe("addRelayoutHandler", () => {
	test("calls the handler until it is removed", async ({ container }) => {
		await runWithDashboard(container, [], {}, dashboard => {
			let count = 0;
			let handler = () => count++;

			dashboard.addRelayoutHandler(handler);
			dashboard.relayout();
			assert.equal(count, 1, "after adding the handler");

			dashboard.removeRelayoutHandler(handler);
			dashboard.relayout();
			assert.equal(count, 1, "after removing the handler");
		});
	});
});

describe("getBaseOptions", () => {
	test("returns the options without the overrides of the root layout", async ({ container }) => {
		await runWithDashboard(container, [], { itemSpacing: 5 }, dashboard => {
			dashboard.getRootLayout().overrideOptions = { itemSpacing: 20 };
			dashboard.setOptions();

			let options = dashboard.getBaseOptions();

			assert.equal(options.itemSpacing, 5, "set option");
			assert.equal(options.betweenItemSpacing, 12, "default value of an unset option");
		});
	});
});

describe("getItemUrl", () => {
	for (let [title, item, expected] of [
		["returns the link of an item", { href: "page.html" }, "page.html"],
		["returns the URL of a linked dashboard", { hrefDashboard: "7" }, "dashboards/7"],
		["ignores a link with a script URL", { href: "javascript:alert(1)" }, undefined],
		["returns undefined for an item without a link", {}, undefined]
	]) {
		test(title, async ({ container }) => {
			let options = { dashboardUrlProvider: id => "dashboards/" + id };

			await runWithDashboard(container, [], options, dashboard => {
				assert.equal(dashboard.getItemUrl(item), expected);
			});
		});
	}
});

describe("getVisibleContentItems", () => {
	test("returns the content items of all visible layouts", async ({ container }) => {
		let createItem = content => ({ type: "text", content });
		let items = [
			createItem("a"),
			{ ...createItem("b"), hidden: true },
			{ type: "horizontal", items: [createItem("c"), createItem("d")] },
			{ type: "vertical", hidden: true, items: [createItem("e")] }
		];

		await runWithDashboard(container, items, {}, dashboard => {
			let itemInfos = dashboard.getVisibleContentItems();

			assert.deepEqual(itemInfos.map(info => info.item.content), ["a", "c", "d"]);
		});
	});

	test("returns an empty array for a dashboard without items", async ({ container }) => {
		await runWithDashboard(container, [], {}, dashboard => {
			assert.deepEqual(dashboard.getVisibleContentItems(), []);
		});
	});
});

describe("relayout", () => {
	test("redraws the items with changed options", async ({ container }) => {
		let item = { type: "text", content: "a", color: "red;blue" };

		await runWithDashboard(container, [item], { dark: false }, dashboard => {
			dashboard.setOptions({ dark: true });
			dashboard.relayout(true);

			let textElement = item._node.querySelector(".text-content");
			assert.equal(getComputedStyle(textElement).color, "rgb(0, 0, 255)");
		});
	});

	for (let [title, layoutOptions] of wrappedLayouts) {
		test(`redraws the items with changed options in ${title}`, async ({ container }) => {
			let item = { type: "image", title: "a" };
			let options = { ...layoutOptions, defaultItemBackground: "white;black" };

			await runWithDashboard(container, [item], options, dashboard => {
				dashboard.setOptions({ ...options, dark: true });
				dashboard.relayout(true);

				assert.equal(getComputedStyle(item._node).backgroundColor, "rgb(0, 0, 0)");
			});
		});
	}
});

describe("remove", () => {
	for (let [title, layoutOptions] of [["a regular layout", {}], ...wrappedLayouts]) {
		test(`calls the _remove function of each item in ${title}`, async ({ container }) => {
			let removedItems = [];
			let type = "remove test in " + title;
			Dashboard.addPlugin({
				type,
				addItem: (_, item) => item._remove = () => removedItems.push(item.name)
			});
			let items = [
				{ type, name: "a" },
				{ type: "horizontal", items: [{ type, name: "b" }] }
			];

			await runWithDashboard(container, items, layoutOptions, () => { });

			assert.deepEqual(removedItems, ["a", "b"]);
		});
	}
});

describe("setOptions", () => {
	test("applies the last options again when called without options", async ({ container }) => {
		await runWithDashboard(container, [], { dark: false }, dashboard => {
			dashboard.setOptions({ dark: true });
			dashboard.setOptions();

			assert.equal(dashboard.isDark(), true);
		});
	});
});

describe("setRootLayout", () => {
	test("replaces the items", async ({ container }) => {
		await runWithDashboard(container, [{ type: "text", content: "a" }], {}, dashboard => {
			dashboard.setRootLayout({ items: [{ type: "text", content: "b" }] });

			assert.equal(container.textContent, "b");
		});
	});
});

// ==================== Static methods ====================

describe("Dashboard.cleanJSON", () => {
	test("throws an error without the editor", () => {
		assert.throws(
			() => Dashboard.cleanJSON({ type: "text", content: "a" }),
			/requires the dashboard variant with the editor/);
	});
});

describe("Dashboard.defaultPropertyGetter", () => {
	test("returns the value at the path", () => {
		let getter = Dashboard.defaultPropertyGetter("options", "unit");

		assert.equal(getter({ options: { unit: "W" } }), "W", "existing value");
		assert.equal(getter({ options: {} }), undefined, "missing value");
		assert.equal(getter({}), undefined, "missing parent");
	});
});

describe("Dashboard.defaultPropertySetter", () => {
	test("creates missing parents of the value", () => {
		let setter = Dashboard.defaultPropertySetter("options", "unit");
		let item = {};

		setter(item, "W");

		assert.deepEqual(item, { options: { unit: "W" } });
	});

	test("removes the key when setting undefined", () => {
		let setter = Dashboard.defaultPropertySetter("options", "unit");
		let item = { options: { unit: "W", minValue: 1 } };

		setter(item, undefined);

		assert.deepEqual(item, { options: { minValue: 1 } });
	});
});
