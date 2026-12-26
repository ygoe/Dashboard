// Fake RMP clients for tests and demos that need no router and no network connection.
//
// FakeRmp1Client and FakeRmp2Client have the interface of the real clients for RMPv1 and RMPv2, as
// far as the data managers use it. They keep track of the observed topics and answer like a router
// that serves the topics passed to the constructor.
//
// A topic can hold a fixed list of items or generate its data. Generated values are calculated from
// their time only, so a topic always has the same history, no matter when and how often it is
// requested.

// The longest supported timeout. Longer ones would elapse immediately.
const maxTimeoutMs = 0x7fffffff;

// Provides the topics and observations that both protocol versions have in common.
class FakeRmpClient {
	#topics = new Map();
	#observations = new Map();
	#lastHandle = 0;
	#timeDifferenceMs;

	// Contains all observe and unobserve requests in the order they were received, as objects with
	// the keys "action" and "topic". Observe requests also have the keys "startTime", "endTime",
	// "startCount" and "endCount".
	requests = [];

	// The topics for which an observe request fails.
	failingTopics = new Set();

	// Creates a client that serves the specified topics. Other topics can be observed as well, they
	// have no data until something is sent to them.
	//
	// topics: (object) The topic definitions by topic name. Each one is an object with these keys:
	// - items: Array with the initial items, sorted by time. Each item is an object with the keys
	//     "time" (Date) and "data" (single value or object).
	// - interval: The interval of generated items in seconds. Data is only generated if this is set.
	// - min: The lowest generated value. Default: 0.
	// - max: The highest generated value. Default: 100.
	// - period: The duration of a wave of the generated values in seconds. Default: 50 intervals.
	// - noise: The random part of the generated values, from 0 to 1. Default: 0.1.
	// - withMinMax: Generates objects with the keys "value", "min" and "max". Default: false.
	// - values: Array of values that are repeated in this order instead of generating a wave.
	// - getData: A function that returns the data for the time (Date) passed to it. It replaces all
	//     other ways to generate values.
	// options: (object) An object with these optional keys:
	// - timeDifferenceMs: The time that the local clock is ahead of the router. Default: 0.
	constructor(topics, options) {
		this.#timeDifferenceMs = options?.timeDifferenceMs ?? 0;
		for (let [topic, definition] of Object.entries(topics ?? {})) {
			this.#topics.set(topic, { ...definition, items: [...definition.items ?? []] });
		}
	}

	// Gets the names of the currently observed topics.
	get observedTopics() {
		return [...this.#observations.keys()];
	}

	// Gets the names of all topics that have a definition or received an item.
	get topics() {
		return [...this.#topics.keys()];
	}

	// Ends all observations without informing the user of the client, like a closed connection.
	close() {
		for (let observation of this.#observations.values()) {
			clearTimeout(observation.timeout);
		}
		this.#observations.clear();
	}

	// Delivers an item as if another client had posted it. It is stored in the history of the topic,
	// except for topics that generate their data.
	//
	// data: (any) A single value or an object with multiple values.
	// time: (Date) The time of the item. Default: The current time of the router.
	send(topic, data, time) {
		let item = { time: time ?? this._getRouterTime(), data };
		if (!this.#topics.has(topic)) {
			this.#topics.set(topic, { items: [] });
		}
		let definition = this.#topics.get(topic);
		if (!definition.interval) {
			let index = definition.items.findIndex(i => i.time >= item.time);
			if (index === -1) {
				definition.items.push(item);
			}
			else {
				let isSameTime = definition.items[index].time.getTime() === item.time.getTime();
				definition.items.splice(index, isSameTime ? 1 : 0, item);
			}
		}

		if (this.#observations.has(topic)) {
			this._deliverItem(topic, structuredClone(item));
		}
	}

	// Gets the current time of the simulated router.
	_getRouterTime() {
		return new Date(Date.now() - this.#timeDifferenceMs);
	}

	// Returns the response values for a ping request. Unlike the real clients, this does not take a
	// second for each repetition.
	_ping() {
		return { time: this._getRouterTime(), rtt: 0, diff: this.#timeDifferenceMs };
	}

	// Adds an observation and sends the requested history. The history is also sent if the topic is
	// already observed, which is how the data managers extend their time range.
	async _observe(topic, range) {
		let { startTime, endTime, startCount = 0, endCount = 0 } = range;
		this.requests.push({ action: "observe", topic, startTime, endTime, startCount, endCount });
		await waitForResponse();
		if (this.failingTopics.has(topic)) {
			throw new Error(`Topic "${topic}" cannot be observed.`);
		}

		let observation = this.#observations.get(topic);
		let isAdded = !observation;
		if (isAdded) {
			observation = { handle: ++this.#lastHandle };
			this.#observations.set(topic, observation);
			this.#scheduleNextItem(topic, observation);
		}
		if (startTime || endTime || startCount > 0 || endCount > 0) {
			let items = this.#getItems(topic, startTime, endTime, startCount, endCount);
			setTimeout(() => {
				// The observation may have been ended in the meantime
				if (this.#observations.get(topic) === observation) {
					this._deliverHistory(topic, structuredClone(items));
				}
			});
		}
		return { handle: observation.handle, added: isAdded };
	}

	// Removes an observation. Returns the topic, or undefined if there is no such observation.
	async _unobserve(topicOrHandle) {
		let topic = topicOrHandle;
		if (typeof topicOrHandle === "number") {
			topic = this.observedTopics.find(t => this.#observations.get(t).handle === topicOrHandle);
		}
		this.requests.push({ action: "unobserve", topic });
		await waitForResponse();

		let observation = this.#observations.get(topic);
		if (!observation) return undefined;
		clearTimeout(observation.timeout);
		this.#observations.delete(topic);
		return topic;
	}

	// Selects items like the topic buffer of the router: the counts add items before the start time
	// and after the end time. Without a start time, they reach back from the end time or from now.
	#getItems(topic, startTime, endTime, startCount, endCount) {
		let definition = this.#topics.get(topic);
		if (!definition) return [];

		let now = this._getRouterTime();
		if (definition.interval) {
			let intervalMs = definition.interval * 1000;
			let lastSlot = Math.floor(now.getTime() / intervalMs);
			let endSlot = endTime ?
				Math.min(Math.floor(endTime.getTime() / intervalMs), lastSlot) :
				lastSlot;
			let startSlot = startTime ?
				Math.min(Math.ceil(startTime.getTime() / intervalMs), endSlot + 1) :
				endSlot + 1;
			endSlot = Math.min(endSlot + endCount, lastSlot);
			let items = [];
			for (let slot = startSlot - startCount; slot <= endSlot; slot++) {
				items.push(generateItem(topic, definition, slot));
			}
			return items;
		}

		let findIndex = predicate => {
			let index = definition.items.findIndex(predicate);
			return index === -1 ? definition.items.length : index;
		};
		let endIndex = endTime ? findIndex(i => i.time > endTime) : definition.items.length;
		let startIndex = startTime ? findIndex(i => i.time >= startTime) : endIndex;
		startIndex = Math.min(startIndex, endIndex);
		return definition.items.slice(Math.max(0, startIndex - startCount), endIndex + endCount);
	}

	// Starts the timer that delivers the next generated item of an observed topic.
	#scheduleNextItem(topic, observation) {
		let definition = this.#topics.get(topic);
		if (!definition?.interval) return;

		let intervalMs = definition.interval * 1000;
		let nowMs = this._getRouterTime().getTime();
		let nextSlot = Math.floor(nowMs / intervalMs) + 1;
		// A timer may elapse slightly too early, the same item must not be delivered again then
		if (nextSlot === observation.deliveredSlot) {
			nextSlot++;
		}
		let delayMs = nextSlot * intervalMs - nowMs;
		observation.timeout = setTimeout(() => {
			if (delayMs <= maxTimeoutMs) {
				observation.deliveredSlot = nextSlot;
				this._deliverItem(topic, generateItem(topic, definition, nextSlot));
			}
			this.#scheduleNextItem(topic, observation);
		}, Math.min(delayMs, maxTimeoutMs));
	}
}

// Replaces the client for RMPv1. The connection is always available.
class FakeRmp1Client extends FakeRmpClient {
	#eventTarget = new EventTarget();

	addEventListener(name, handler) {
		this.#eventTarget.addEventListener(name, handler);
	}

	removeEventListener(name, handler) {
		this.#eventTarget.removeEventListener(name, handler);
	}

	async ping() {
		return { data: { status: 0, ...this._ping() } };
	}

	// Simulates a lost and restored connection. The router has forgotten all subscriptions then.
	reconnect() {
		this.close();
		this.#triggerEvent(
			"connect",
			{ reconnected: true, authenticated: true, reconnectComplete: true });
	}

	// Subscribes to a topic. Only the variant with an object for the requested history is supported.
	async subscribe(topic, initData) {
		try {
			let { handle, added } = await this._observe(topic, {
				startTime: initData?.startTime,
				endTime: initData?.endTime,
				startCount: initData?.additionalCount,
				endCount: initData?.additionalCountEnd
			});
			return { data: { status: 0, subscriptionId: handle, added } };
		}
		catch (error) {
			// The real client rejects with the response message
			throw { data: { status: 201, statusErrorMessage: "201 Not allowed, " + error.message } };
		}
	}

	async unsubscribe(topic) {
		return { data: { status: 0, removed: await this._unobserve(topic) !== undefined } };
	}

	async unsubscribeId(subscriptionId) {
		return this.unsubscribe(subscriptionId);
	}

	_deliverHistory(topic, items) {
		this.#triggerEvent(
			"publish",
			{ initTopic: topic, items: items.map(item => this.#createPublishItem(topic, item)) });
	}

	_deliverItem(topic, item) {
		this.#triggerEvent("publish", { items: [this.#createPublishItem(topic, item)] });
	}

	// RMPv1 has no separate object for the data, all values are part of the item itself.
	#createPublishItem(topic, item) {
		let data = item.data !== null && typeof item.data === "object" ?
			item.data :
			{ value: item.data };
		return { ...data, topic, time: item.time };
	}

	#triggerEvent(name, data) {
		this.#eventTarget.dispatchEvent(Object.assign(new Event(name), data));
	}
}

// Replaces the client for RMPv2.
class FakeRmp2Client extends FakeRmpClient {
	// Called when the connection is available, like in the real client.
	onConnect = null;

	// Called when an item or the history of a topic is received, like in the real client.
	onPost = null;

	async connect() {
		await waitForResponse();
		this.onConnect?.({ reconnected: false });
	}

	// Observes a topic. The options for priority, authorization, restoring and handler functions
	// are ignored.
	async observe(topic, options) {
		return this._observe(topic, {
			startTime: options?.startTime,
			endTime: options?.endTime,
			startCount: options?.startCount,
			endCount: options?.endCount
		});
	}

	async ping() {
		return this._ping();
	}

	// Simulates a lost and restored connection. The router has forgotten all observations then.
	reconnect() {
		this.close();
		this.onConnect?.({ reconnected: true, restored: true });
	}

	async unobserve(topicOrHandle) {
		let topic = await this._unobserve(topicOrHandle);
		return { topic, removed: topic !== undefined };
	}

	_deliverHistory(topic, items) {
		this.onPost?.(topic, items.map(item => ({ topic, data: item.data, time: item.time })));
	}

	_deliverItem(topic, item) {
		this.onPost?.(
			topic,
			{ topic, data: item.data, time: item.time, self: false, confirm: false });
	}
}

// Returns the generated item of a topic.
//
// slot: (number) The number of intervals since 1970-01-01 UTC.
function generateItem(topic, definition, slot) {
	let time = new Date(slot * definition.interval * 1000);
	return { time, data: generateData(topic, definition, slot, time) };
}

function generateData(topic, definition, slot, time) {
	if (definition.getData) return definition.getData(time);
	if (definition.values) return definition.values[slot % definition.values.length];

	let { min = 0, max = 100, noise = 0.1 } = definition;
	let period = definition.period ?? definition.interval * 50;
	// Different topics must not run in parallel
	let seed = getHash(topic);
	let angle = (time.getTime() / 1000 / period + seed % 1000 / 1000) * 2 * Math.PI;
	// A second wave makes the periods look different. Both together stay within 0 and 1.
	let wave = 0.5 + 0.35 * Math.sin(angle) + 0.15 * Math.sin(angle * 3.7);
	let level = wave * (1 - noise) + getRandom(seed, slot) * noise;
	let value = min + level * (max - min);
	if (!definition.withMinMax) return value;

	let maxDeviation = (max - min) * 0.1;
	return {
		value,
		min: value - getRandom(seed + 1, slot) * maxDeviation,
		max: value + getRandom(seed + 2, slot) * maxDeviation
	};
}

// Returns a 32-bit hash of a string (FNV-1a).
function getHash(text) {
	let hash = 0x811c9dc5;   // FNV offset basis
	for (let char of text) {
		hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193);   // FNV prime
	}
	return hash >>> 0;
}

// Returns a number from 0 to 1 that looks random but is always the same for the same arguments.
function getRandom(seed, index) {
	let hash = getHash(seed + ":" + index);
	// The hashes of similar texts are close together, this spreads them (from MurmurHash3)
	hash = Math.imul(hash ^ hash >>> 16, 0x85ebca6b);
	hash = Math.imul(hash ^ hash >>> 13, 0xc2b2ae35);
	return ((hash ^ hash >>> 16) >>> 0) / 0xffffffff;
}

// Lets the caller continue first, as with a response that needs to be transferred.
function waitForResponse() {
	return new Promise(resolve => setTimeout(resolve));
}
