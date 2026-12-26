// The two protocol versions whose data managers must behave the same.
let protocolVersions = [
	{
		managerName: "Rmp1DataManager",
		failureMessage: "Subscription of topic \"a\" failed:",
		createClient: (topics, options) => new FakeRmp1Client(topics, options),
		connect: (client, manager) => manager.setRmpClient(client)
	},
	{
		managerName: "Rmp2DataManager",
		failureMessage: "Observation of topic \"a\" failed:",
		createClient: (topics, options) => new FakeRmp2Client(topics, options),
		connect: (client, manager) => {
			client.onPost = (topic, itemOrItems) => manager.rmpOnPost(topic, itemOrItems);
			client.onConnect = event => manager.rmpConnected(client, event);
			client.connect();
		}
	}
];

for (let version of protocolVersions) {
	describe(version.managerName, () => {
		// Creates a dashboard that is connected to a fake client and removes everything afterwards.
		//
		// setup: (object) An object with these keys:
		// - items: Array with the items of the root layout.
		// - topics: The topic definitions for the fake client.
		// - options: The dashboard options. (Optional)
		// - clientOptions: The options for the fake client. (Optional)
		// - prepare: A function that is called with the data manager before connecting. (Optional)
		// callback: (function) The test code. It receives an object with the keys "client",
		//   "dashboard" and "manager".
		async function runWithManager(container, setup, callback) {
			await runWithDashboard(container, setup.items, setup.options ?? {}, async dashboard => {
				let client = version.createClient(setup.topics, setup.clientOptions);
				let manager = new window[version.managerName](dashboard);
				manager.setDebugLog(false);
				setup.prepare?.(manager);
				try {
					version.connect(client, manager);
					await callback({ client, dashboard, manager });
				}
				finally {
					manager.remove();
					client.close();
					localStorage.removeItem("systemTimeOffset");
				}
			});
		}

		// Collects the first argument of all calls of console.error instead of logging them.
		async function runWithErrorLog(callback) {
			let originalError = console.error;
			let messages = [];
			console.error = message => messages.push(message);
			try {
				await callback(messages);
			}
			finally {
				console.error = originalError;
			}
		}

		function createValueItem(sourceId, valueKey) {
			return { type: "value", values: [{ sourceId, valueKey, decimals: 1 }] };
		}

		function createPlotItem(sourceId) {
			return {
				type: "plot",
				options: { timeSpanSeconds: 3600, seriesList: [{ sourceId, color: "red" }] }
			};
		}

		function getValueText(item) {
			return item._node.querySelector(".value-content").textContent;
		}

		// Returns the times of the points in the only series of a plot as "HH:mm".
		function getPlotTimes(item) {
			let format = new TimeFormat("HH:mm");
			return item.options.seriesList[0]._values?.map(point => format(point.time)) ?? [];
		}

		function getTime(timeOfDay) {
			return new Date("2024-07-10 " + timeOfDay);
		}

		function createItems(timesOfDay) {
			return timesOfDay.map((timeOfDay, index) => ({ time: getTime(timeOfDay), data: index }));
		}

		test("shows the latest value from the history", async ({ container }) => {
			let item = createValueItem("a");
			let topics = {
				a: { items: [{ time: getTime("10:00"), data: 1 }, { time: getTime("11:00"), data: 2 }] }
			};

			await runWithManager(container, { items: [item], topics }, async () => {
				await waitUntil(() => getValueText(item) !== "–");

				assert.equal(getValueText(item), "2.0");
			});
		});

		test("shows a new value", async ({ container }) => {
			let item = createValueItem("a");

			await runWithManager(container, { items: [item] }, async ({ client }) => {
				await waitUntil(() => client.observedTopics.length === 1);

				client.send("a", 12.34);

				assert.equal(getValueText(item), "12.3");
			});
		});

		test("ignores a new item that is older than the displayed value", async ({ container }) => {
			let item = createValueItem("a");
			let topics = { a: { items: [{ time: getTime("10:00"), data: 1 }] } };

			await runWithManager(container, { items: [item], topics }, async ({ client }) => {
				await waitUntil(() => getValueText(item) === "1.0");

				client.send("a", 2, getTime("09:00"));

				assert.equal(getValueText(item), "1.0");
			});
		});

		test("shows the property selected by valueKey", async ({ container }) => {
			let item = createValueItem("a", "max");

			await runWithManager(container, { items: [item] }, async ({ client }) => {
				await waitUntil(() => client.observedTopics.length === 1);

				client.send("a", { value: 1, max: 5 });

				assert.equal(getValueText(item), "5.0");
			});
		});

		test("shows the last value before an overridden current time", async ({ container }) => {
			let item = createValueItem("a");
			let topics = {
				a: { items: [{ time: getTime("11:00"), data: 1 }, { time: getTime("13:00"), data: 2 }] }
			};
			let options = { currentTimeOverride: getTime("12:00") };

			await runWithManager(container, { items: [item], topics, options }, async () => {
				await waitUntil(() => getValueText(item) !== "–");

				assert.equal(getValueText(item), "1.0");
			});
		});

		test("observes only the topics of visible items", async ({ container }) => {
			let items = [
				createValueItem("a"),
				{ ...createValueItem("b"), hidden: true },
				{ type: "horizontal", hidden: true, items: [createValueItem("c")] },
				{ type: "horizontal", items: [createValueItem("d")] }
			];

			await runWithManager(container, { items }, async ({ client }) => {
				// The topics are observed in the order of the items
				await waitUntil(() => client.observedTopics.includes("d"));

				assert.deepEqual(client.observedTopics, ["a", "d"]);
			});
		});

		test("observes a topic once for multiple items", async ({ container }) => {
			let items = [createValueItem("a"), createValueItem("a")];
			let topics = { a: { items: [{ time: getTime("10:00"), data: 1 }] } };

			await runWithManager(container, { items, topics }, async ({ client }) => {
				await waitUntil(() => getValueText(items[0]) === "1.0");

				assert.equal(getValueText(items[1]), "1.0", "value of the second item");
				assert.deepEqual(client.requests.map(request => request.topic), ["a"], "requested topics");
			});
		});

		test("ends the observation of a hidden item", async ({ container }) => {
			let items = [createValueItem("a"), createValueItem("b")];

			await runWithManager(container, { items }, async ({ client, dashboard }) => {
				await waitUntil(() => client.observedTopics.length === 2);

				items[0].hidden = true;
				await dashboard.updateData();
				await waitUntil(() => client.observedTopics.length === 1);

				assert.deepEqual(client.observedTopics, ["b"]);
			});
		});

		test("ends all observations when removed", async ({ container }) => {
			let items = [createValueItem("a"), createValueItem("b")];
			let topics = {
				a: { items: [{ time: getTime("10:00"), data: 1 }] },
				b: { items: [{ time: getTime("10:00"), data: 2 }] }
			};

			await runWithManager(container, { items, topics }, async ({ client, manager }) => {
				await waitUntil(() => getValueText(items[1]) === "2.0");

				manager.remove();
				await waitUntil(() => client.requests.length === 4 && client.observedTopics.length < 2);

				assert.deepEqual(client.observedTopics, []);
			});
		});

		test("logs a failed observation and shows the other values", async ({ container }) => {
			let items = [createValueItem("a"), createValueItem("b")];
			let topics = {
				a: { items: [{ time: getTime("10:00"), data: 1 }] },
				b: { items: [{ time: getTime("10:00"), data: 2 }] }
			};

			await runWithErrorLog(async messages => {
				await runWithManager(container, { items, topics }, async ({ client }) => {
					client.failingTopics.add("a");
					await waitUntil(() => getValueText(items[1]) !== "–");

					assert.deepEqual(messages, [version.failureMessage], "logged messages");
					assert.equal(getValueText(items[0]), "–", "value of the failed topic");
					assert.equal(getValueText(items[1]), "2.0", "value of the other topic");
				});
			});
		});

		test("retries a failed observation with the next update", async ({ container }) => {
			let item = createValueItem("a");
			let topics = { a: { items: [{ time: getTime("10:00"), data: 1 }] } };

			await runWithErrorLog(async messages => {
				await runWithManager(container, { items: [item], topics }, async ({ client, dashboard }) => {
					client.failingTopics.add("a");
					await waitUntil(() => messages.length > 0);

					client.failingTopics.delete("a");
					await dashboard.updateData();
					await waitUntil(() => getValueText(item) !== "–");

					assert.equal(getValueText(item), "1.0");
				});
			});
		});

		test("observes all topics again after a reconnect", async ({ container }) => {
			let item = createValueItem("a");
			let topics = { a: { items: [{ time: getTime("10:00"), data: 1 }] } };

			await runWithManager(container, { items: [item], topics }, async ({ client }) => {
				await waitUntil(() => getValueText(item) === "1.0");

				client.reconnect();
				assert.deepEqual(client.observedTopics, [], "topics after the connection was lost");
				await waitUntil(() => client.observedTopics.length === 1);
				client.send("a", 2);

				assert.equal(getValueText(item), "2.0", "value after the reconnect");
			});
		});

		test("shows new values only after a pause", async ({ container }) => {
			let item = createValueItem("a");
			let topics = { a: { items: [{ time: getTime("10:00"), data: 1 }] } };

			await runWithManager(container, { items: [item], topics }, async ({ client, manager }) => {
				await waitUntil(() => getValueText(item) === "1.0");

				manager.paused = true;
				client.send("a", 2);
				assert.equal(getValueText(item), "1.0", "during the pause");

				manager.paused = false;
				assert.equal(getValueText(item), "2.0", "after the pause");
			});
		});

		test("calls the data ready handler after the history was received", async ({ container }) => {
			let items = [createValueItem("a"), createValueItem("b")];
			let topics = {
				a: { items: [{ time: getTime("10:00"), data: 1 }] },
				b: { items: [{ time: getTime("10:00"), data: 2 }] }
			};
			let texts;
			let prepare = manager => manager.setDataReadyHandler(() => texts ??= items.map(getValueText));

			await runWithManager(container, { items, topics, prepare }, async () => {
				await waitUntil(() => texts);

				assert.deepEqual(texts, ["1.0", "2.0"]);
			});
		});

		test("applies the time difference to the router", async ({ container }) => {
			let setup = { items: [], clientOptions: { timeDifferenceMs: 5000 } };

			await runWithManager(container, setup, async ({ dashboard }) => {
				await waitUntil(() => dashboard.getSystemTimeOffset() !== 0);

				assert.equal(dashboard.getSystemTimeOffset(), 5000);
			});
		});

		test("loads the time range of a plot with one more point on each side", async ({ container }) => {
			let item = createPlotItem("a");
			let topics = {
				a: { items: createItems(["10:00", "10:50", "11:10", "11:50", "12:10", "12:20"]) }
			};
			let options = { currentTimeOverride: getTime("12:00") };

			await runWithManager(container, { items: [item], topics, options }, async () => {
				await waitUntil(() => getPlotTimes(item).length > 0);

				assert.deepEqual(getPlotTimes(item), ["10:50", "11:10", "11:50", "12:10"]);
			});
		});

		test("loads earlier points when the current time is moved back", async ({ container }) => {
			let item = createPlotItem("a");
			let topics = {
				a: {
					items: createItems([
						"09:40", "10:20", "10:40", "11:20", "11:40", "12:20", "12:40"
					])
				}
			};
			let options = { currentTimeOverride: getTime("12:00") };

			await runWithManager(container, { items: [item], topics, options }, async ({ dashboard }) => {
				await waitUntil(() => getPlotTimes(item).length > 0);

				dashboard.setOptions({ currentTimeOverride: getTime("11:00") });
				dashboard.relayout(true);
				await waitUntil(() => getPlotTimes(item)[0] === "09:40");

				assert.deepEqual(getPlotTimes(item), ["09:40", "10:20", "10:40", "11:20"]);
			});
		});

		test("inserts a late point sorted by time", async ({ container }) => {
			let item = createPlotItem("a");
			let topics = { a: { items: createItems(["11:10", "11:30", "11:50"]) } };
			let options = { currentTimeOverride: getTime("12:00") };

			await runWithManager(container, { items: [item], topics, options }, async ({ client }) => {
				await waitUntil(() => getPlotTimes(item).length > 0);

				client.send("a", 5, getTime("11:20"));

				assert.deepEqual(getPlotTimes(item), ["11:10", "11:20", "11:30", "11:50"]);
			});
		});

		test("replaces a point at the same time", async ({ container }) => {
			let item = createPlotItem("a");
			let topics = { a: { items: createItems(["11:10", "11:30", "11:50"]) } };
			let options = { currentTimeOverride: getTime("12:00") };

			await runWithManager(container, { items: [item], topics, options }, async ({ client }) => {
				await waitUntil(() => getPlotTimes(item).length > 0);

				client.send("a", 5, getTime("11:30"));

				assert.deepEqual(item.options.seriesList[0]._values.map(point => point.value), [0, 5, 2]);
			});
		});

		test("converts numeric text to numbers", async ({ container }) => {
			let item = createPlotItem("a");
			let topics = { a: { items: [{ time: getTime("11:30"), data: "-12.5" }] } };
			let options = { currentTimeOverride: getTime("12:00") };

			await runWithManager(container, { items: [item], topics, options }, async () => {
				await waitUntil(() => getPlotTimes(item).length > 0);

				assert.equal(item.options.seriesList[0]._values[0].value, -12.5);
			});
		});

		test("keeps text that is not numeric", async ({ container }) => {
			let item = createValueItem("a");
			let topics = { a: { items: [{ time: getTime("11:30"), data: "1.2.3" }] } };

			await runWithManager(container, { items: [item], topics }, async () => {
				await waitUntil(() => getValueText(item) !== "–");

				assert.equal(getValueText(item), "1.2.3");
			});
		});

		if (version.managerName === "Rmp2DataManager") {
			test("shows a nested property selected by valueKey", async ({ container }) => {
				let item = createValueItem("a", "power.total");

				await runWithManager(container, { items: [item] }, async ({ client }) => {
					await waitUntil(() => client.observedTopics.length === 1);

					client.send("a", { power: { total: 7 } });

					assert.equal(getValueText(item), "7.0");
				});
			});

			test("observes the topic from the optimal source provider", async ({ container }) => {
				let item = createPlotItem("a");
				let topics = { "a.hourly": { items: createItems(["11:30"]) } };
				let options = { currentTimeOverride: getTime("12:00") };
				let prepare = manager => manager.setOptimalSourceProvider(topic => topic + ".hourly");

				let setup = { items: [item], topics, options, prepare };
				await runWithManager(container, setup, async ({ client }) => {
					await waitUntil(() => getPlotTimes(item).length > 0);

					assert.deepEqual(client.observedTopics, ["a.hourly"]);
				});
			});
		}
	});
}
