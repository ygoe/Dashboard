describe("FakeRmpClient", () => {
	// Creates a client for a test and ends its observations afterwards, also if the test fails.
	async function runWithClient(topics, callback) {
		let client = new FakeRmp2Client(topics);
		try {
			await callback(client);
		}
		finally {
			client.close();
		}
	}

	// Observes a topic and returns its history.
	async function getHistory(client, topic, options) {
		let history;
		client.onPost = (_, items) => history = items;
		await client.observe(topic, options);
		await waitUntil(() => history);
		return history;
	}

	test("generates one item per interval", async () => {
		await runWithClient({ a: { interval: 1800 } }, async client => {
			let history = await getHistory(client, "a", {
				startTime: new Date("2024-07-10T10:00:00Z"),
				endTime: new Date("2024-07-10T11:00:00Z")
			});

			assert.deepEqual(
				history.map(item => item.time.toISOString().substring(11, 16)),
				["10:00", "10:30", "11:00"]);
		});
	});

	test("generates values within the defined range", async () => {
		await runWithClient({ a: { interval: 60, min: -10, max: 10 } }, async client => {
			let history = await getHistory(client, "a", { startCount: 100 });

			let values = history.map(item => item.data);
			assert.equal(values.length, 100, "number of values");
			assert.deepEqual(values.filter(value => value < -10 || value > 10), [], "values out of range");
		});
	});

	test("generates the same history for each request", async () => {
		await runWithClient({ a: { interval: 60 } }, async client => {
			let options = {
				startTime: new Date("2024-07-10T10:00:00Z"),
				endTime: new Date("2024-07-10T11:00:00Z")
			};

			let first = await getHistory(client, "a", options);
			let second = await getHistory(client, "a", options);

			assert.deepEqual(second, first);
		});
	});

	test("posts generated items while a topic is observed", async () => {
		await runWithClient({ a: { interval: 0.05, values: [1, 2] } }, async client => {
			let items = [];
			client.onPost = (_, item) => items.push(item);

			await client.observe("a");
			await waitUntil(() => items.length >= 3);

			let times = items.map(item => item.time.getTime());
			assert.deepEqual([times[1] - times[0], times[2] - times[1]], [50, 50], "time difference");
			assert.equal(items[2].data, items[0].data, "repeated value");
			assert.notEqual(items[1].data, items[0].data, "alternating values");
		});
	});

	test("adds the requested number of items around the time range", async () => {
		let getTime = hour => new Date(Date.UTC(2024, 6, 10, hour));
		let items = [1, 2, 3, 4, 5, 6].map(hour => ({ time: getTime(hour), data: hour }));

		await runWithClient({ a: { items } }, async client => {
			let history = await getHistory(client, "a", {
				startTime: getTime(3),
				endTime: getTime(4),
				startCount: 1,
				endCount: 1
			});

			assert.deepEqual(history.map(item => item.data), [2, 3, 4, 5]);
		});
	});
});
