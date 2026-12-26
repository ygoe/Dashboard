describe("Dashboard.cleanJSON", () => {
	// Returns the saved layout of a dashboard with the specified items, as an object.
	async function saveItems(container, items) {
		let layout;
		await runWithDashboard(container, items, {}, dashboard => {
			layout = JSON.parse(Dashboard.cleanJSON(dashboard.getRootLayout()));
		});
		return layout;
	}

	test("keeps only the persistent properties of an item", async ({ container }) => {
		let layout = await saveItems(container, [
			{ type: "text", content: "a", fontSize: 2, unknownKey: 1, _runtimeKey: 2, run: () => { } }
		]);

		assert.deepEqual(layout, { items: [{ type: "text", content: "a", fontSize: 2 }] });
	});

	test("keeps only the properties for the parent layout type", async ({ container }) => {
		let text = {
			type: "text",
			"vertical:viewHeight": 30,
			"horizontal:weight": 2,
			"unknown:key": 1
		};

		let layout = await saveItems(container, [{ ...text }, { type: "horizontal", items: [{ ...text }] }]);

		assert.deepEqual(layout.items, [
			{ type: "text", "vertical:viewHeight": 30 },
			{ type: "horizontal", items: [{ type: "text", "horizontal:weight": 2 }] }
		]);
	});

	test("keeps the minimum width of items nested in a horizontal layout", async ({ container }) => {
		let text = { type: "text", "horizontal:minWidth": 200 };

		let layout = await saveItems(container, [
			{ type: "horizontal", items: [{ type: "vertical", items: [text] }] }
		]);

		assert.deepEqual(layout.items[0].items[0].items, [{ type: "text", "horizontal:minWidth": 200 }]);
	});

	test("keeps only the persistent properties of plot series", async ({ container }) => {
		let layout = await saveItems(container, [{
			type: "plot",
			options: {
				unit: "W",
				unknownKey: 1,
				seriesList: [{ label: "a", sourceId: "b", unknownKey: 1, _values: [] }]
			}
		}]);

		assert.deepEqual(layout.items, [
			{ type: "plot", options: { unit: "W", seriesList: [{ label: "a", sourceId: "b" }] } }
		]);
	});

	test("returns the same text for a different order of the properties", async ({ container }) => {
		let first = Dashboard.cleanJSON({ type: "text", content: "a", fontSize: 2 });
		let second = Dashboard.cleanJSON({ fontSize: 2, content: "a", type: "text" });

		assert.equal(second, first);
	});
});

describe("Dashboard.negatingPropertyGetter", () => {
	test("negates only defined values", () => {
		let getter = Dashboard.negatingPropertyGetter("hidden");

		assert.equal(getter({ hidden: true }), false, "true");
		assert.equal(getter({ hidden: false }), true, "false");
		assert.equal(getter({}), undefined, "undefined");
	});
});

describe("DashboardEditor", () => {
	// Starts the editor for a new dashboard and closes it after the test.
	async function runWithEditor(container, items, callback, options = {}) {
		let dashboardElement = document.createElement("div");
		let editPanel = document.createElement("div");
		container.append(dashboardElement, editPanel);
		await runWithDashboard(dashboardElement, items, options, async dashboard => {
			dashboard.setEditMode(true);
			let editor = new DashboardEditor(dashboard, editPanel);
			try {
				await callback({ dashboard, dashboardElement, editor, editPanel });
			}
			finally {
				editor.close();
				dashboard.setEditMode(false);
			}
		});
	}

	// Selects an item by its label in the tree, which shows its properties.
	function selectTreeItem(editPanel, label) {
		[...editPanel.querySelectorAll(".tree-item .content")]
			.find(element => element.textContent.trim() === label)
			.click();
	}

	// Returns the element that displays a property of the selected item.
	function getProperty(editPanel, name) {
		return [...editPanel.querySelectorAll(".property")]
			.find(element => element.querySelector(".label").textContent === name);
	}

	// Returns the element that displays the property of the selected item with a certain key path.
	function getPropertyByPath(editPanel, path) {
		return [...editPanel.querySelectorAll(".property")]
			.find(element => element.querySelector(".label").title.endsWith(`[${path}]`));
	}

	// Returns the displayed text of a number property.
	function getNumber(editPanel, name) {
		return getProperty(editPanel, name).querySelector("input").value;
	}

	// Shows the properties of the first series of a plot.
	function selectFirstSeries(editPanel, plotLabel) {
		selectTreeItem(editPanel, plotLabel);
		getPropertyByPath(editPanel, "options.seriesList").querySelector(".value > div").click();
		editPanel.querySelector(".sub-object .label").click();
	}

	function getSwitch(editPanel, name) {
		return getProperty(editPanel, name).querySelector(".ff-toggle-switch");
	}

	function enterValue(editPanel, name, value) {
		let input = getProperty(editPanel, name).querySelector("input");
		input.value = value;
		input.dispatchEvent(new Event("input", { bubbles: true }));
	}

	test("shows all items in the tree", async ({ container }) => {
		let items = [
			{ type: "text", content: "First text" },
			{ type: "horizontal", items: [{ type: "gauge", title: "Speed", options: {} }] }
		];

		await runWithEditor(container, items, ({ editPanel }) => {
			let labels = [...editPanel.querySelectorAll(".tree-item .content")]
				.map(element => element.textContent.trim());
			assert.deepEqual(labels, ["Dashboard", "First text", "(Horizontal)", "Speed"]);
		});
	});

	test("shows the properties of an item that is clicked in the dashboard", async ({ container }) => {
		let item = { type: "gauge", title: "Speed", options: { unit: "km/h" } };

		await runWithEditor(container, [item], async ({ editPanel }) => {
			// The unit is not displayed anywhere else in the editor
			let getUnits = () => [...editPanel.querySelectorAll("input")]
				.map(input => input.value)
				.filter(value => value === "km/h");
			assert.deepEqual(getUnits(), [], "before the click");

			item._node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
			await waitUntil(() => editPanel.querySelector("input"));
			assert.deepEqual(getUnits(), ["km/h"], "after the click");
		});
	});

	test("updates calculated defaults of switches without storing them", async ({ container }) => {
		let item = { type: "heatmap", title: "Usage", options: {} };

		await runWithEditor(container, [item], ({ editPanel }) => {
			selectTreeItem(editPanel, "Usage");

			getSwitch(editPanel, "Rahmenlinien anzeigen").click();

			let isActive = name => getSwitch(editPanel, name).classList.contains("active");
			assert.equal(isActive("Werte anzeigen"), true, "displayed values default");
			assert.equal(isActive("Legende anzeigen"), false, "displayed key default");
			assert.deepEqual(item.options, { showGrid: true }, "stored options");
		});
	});

	test("removes the value of a switch that is reset", async ({ container }) => {
		let item = { type: "gauge", title: "Speed", options: { reverse: true } };

		await runWithEditor(container, [item], ({ editPanel }) => {
			selectTreeItem(editPanel, "Speed");

			getPropertyByPath(editPanel, "options.reverse").querySelector(".set-toggle").click();

			assert.deepEqual(item.options, {});
		});
	});

	test("shows the space between items that is used if only itemSpacing is set", async ({ container }) => {
		let items = [{ type: "text", content: "a" }, { type: "text", content: "b" }];
		let innerLayout = { type: "vertical", title: "Inner", items };
		let outerLayout = {
			type: "vertical",
			title: "Outer",
			overrideOptions: { itemSpacing: 30 },
			items: [innerLayout]
		};

		await runWithEditor(container, [outerLayout], ({ editPanel }) => {
			selectTreeItem(editPanel, "Inner");

			let [first, second] = items.map(item => item._node.getBoundingClientRect());
			assert.equal(second.top - first.bottom, 12, "space in the dashboard");
			assert.equal(getNumber(editPanel, "Zwischenabstand"), "12", "editor");
		});
	});

	for (let label of ["Dashboard", "Inner"]) {
		test(`shows the dashboard options as defaults for ${label}`, async ({ container }) => {
			let items = [{ type: "vertical", title: "Inner", items: [{ type: "text", content: "a" }] }];
			let options = { itemSpacing: 5, betweenItemSpacing: 25, defaultItemBackground: "#123456" };

			await runWithEditor(container, items, ({ editPanel }) => {
				selectTreeItem(editPanel, label);

				let background = getProperty(editPanel, "Hintergrund-Vorgabe").querySelector("[data-color]");
				assert.equal(getNumber(editPanel, "Abstand"), "5", "itemSpacing");
				assert.equal(getNumber(editPanel, "Zwischenabstand"), "25", "betweenItemSpacing");
				assert.equal(background.dataset.color, "#123456", "defaultItemBackground");
			}, options);
		});
	}

	test("shows the default background from the dashboard options for an item", async ({ container }) => {
		let item = { type: "text", content: "First text" };
		let options = { defaultItemBackground: "#123456" };

		await runWithEditor(container, [item], ({ editPanel }) => {
			selectTreeItem(editPanel, "First text");

			let background = getProperty(editPanel, "Hintergrund").querySelector("[data-color]");
			assert.equal(background.dataset.color, "#123456");
		}, options);
	});

	for (let type of ["gauge", "heatmap", "piechart", "plot", "symbol"]) {
		test(`shows the default padding of a ${type} item with a background`, async ({ container }) => {
			let item = { type, title: "Item", background: "white", options: {} };

			await runWithEditor(container, [item], ({ editPanel }) => {
				selectTreeItem(editPanel, "Item");

				assert.equal(getNumber(editPanel, "Innenabstand"), "6");
			});
		});
	}

	for (let [title, properties, options, expected] of [
		["without a background", {}, {}, "0"],
		["with the default background", {}, { defaultItemBackground: "white" }, "6"],
		["with a disabled background", { background: "none" }, { defaultItemBackground: "white" }, "0"],
		["with a background only in the other theme", { background: ";black" }, {}, "0"]
	]) {
		test(`shows the default padding of an item ${title}`, async ({ container }) => {
			let item = { type: "gauge", title: "Item", options: {}, ...properties };

			await runWithEditor(container, [item], ({ editPanel }) => {
				selectTreeItem(editPanel, "Item");

				assert.equal(getNumber(editPanel, "Innenabstand"), expected);
			}, options);
		});
	}

	test("updates the default line width of a series that is changed to bars", async ({ container }) => {
		let item = { type: "plot", title: "Power", options: { seriesList: [{ color: "red" }] } };

		await runWithEditor(container, [item], ({ editPanel }) => {
			selectFirstSeries(editPanel, "Power");
			assert.equal(getNumber(editPanel, "Linienbreite"), "1.5", "line");

			getSwitch(editPanel, "Balken").click();
			assert.equal(getNumber(editPanel, "Linienbreite"), "0", "bar");
		});
	});

	for (let [title, stackSeries, seriesList, expected] of [
		["a single line", false, [{}], "0.3"],
		["a transparent line", false, [{ opacity: 0.5 }], "0.15"],
		["stacked lines", true, [{}, {}], "1"],
		["a line that is not stacked", true, [{ doNotStack: true }, {}], "0.3"],
		["the only stacked line beside a bar series", true, [{}, { bar: true }], "0.3"],
		["the only stacked line on its axis", true, [{}, { secondary: true }], "0.3"]
	]) {
		test(`shows the default fill opacity of ${title}`, async ({ container }) => {
			let item = { type: "plot", title: "Power", options: { stackSeries, seriesList } };

			await runWithEditor(container, [item], ({ editPanel }) => {
				selectFirstSeries(editPanel, "Power");

				assert.equal(getNumber(editPanel, "Füllung-Deckkraft"), expected);
			});
		});
	}

	for (let [title, stackSeries, seriesList, expected] of [
		["active for a filled line", false, [{ filled: true }], false],
		["active for stacked lines", true, [{}, {}], false],
		["inactive for a line without a filled area", false, [{}], true],
		["inactive for a bar series", false, [{ filled: true, bar: true }], true],
		["inactive for a series in the axis", false, [{ filled: true, inAxis: true }], true]
	]) {
		test(`shows the fill opacity as ${title}`, async ({ container }) => {
			let item = { type: "plot", title: "Power", options: { stackSeries, seriesList } };

			await runWithEditor(container, [item], ({ editPanel }) => {
				selectFirstSeries(editPanel, "Power");

				let property = getProperty(editPanel, "Füllung-Deckkraft");
				assert.equal(property.classList.contains("inactive"), expected);
			});
		});
	}

	test("keeps changed dashboard options when a layout option is edited", async ({ container }) => {
		await runWithEditor(container, [], ({ dashboard, editPanel }) => {
			dashboard.setOptions({ dark: true });
			selectTreeItem(editPanel, "Dashboard");

			enterValue(editPanel, "Abstand", "10");

			assert.equal(dashboard.isDark(), true);
		}, { dark: false });
	});
});
