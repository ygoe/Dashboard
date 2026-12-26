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
	async function runWithEditor(container, items, callback) {
		let dashboardElement = document.createElement("div");
		let editPanel = document.createElement("div");
		container.append(dashboardElement, editPanel);
		await runWithDashboard(dashboardElement, items, {}, async dashboard => {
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
});
