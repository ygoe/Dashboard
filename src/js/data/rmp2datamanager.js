// Publish functions
window.Rmp2DataManager = Rmp2DataManager;

// Initializes a data manager instance for a dashboard using RMPv2.
function Rmp2DataManager(dashboard) {
	// Allow calling without "new" keyword
	if (!(this instanceof Rmp2DataManager))
		return new Rmp2DataManager(dashboard);


	// ==================== Private fields ====================

	// The RMP client that is used as data source.
	let rmpClient;
	// The currently active and confirmed observation handles by topic.
	let activeObservations = new Map();
	// The topics that failed to observe for some reason.
	let failedObservations = new Set();
	// The topics that should be unobserved while the observation was not completed yet.
	let cancelledObservations = new Set();
	// The observations that need to be requested later because of other ongoing (un)observe
	// operations. The map key is the topic, the value is the observation data.
	let pendingObservations = new Map();
	// The topics that are observed and have not yet sent initial data.
	let awaitedObsInitTopics = new Set();
	let pauseHandlers = [];
	let resumeHandlers = [];
	let isPaused = false;
	let arrayCopies = [];
	let pruneTimeout;
	let logTimeFormat;
	// The post item keys to convert to a number if the value is numeric.
	let convertNumericExtraKeys = [];
	// Data for each managed topic.
	// The topic is the key, each entry is an object with the following keys:
	// - values: The array of values that all dashboard items share.
	// - dataSources: An array of all item data sources using this topic.
	// - loadedTime: An array containing the start and end time of the currently loaded data.
	//   The loaded time is extended when observing and reduced when pruning data.
	//   If the end time is unset, the data is kept up to the current time.
	// - singleValue: true if only the latest value of this topic is needed and no older values
	//   shall be kept.
	let topicData = new Map();
	// A function that is called when all observed historic data has been received.
	let dataReadyHandler;
	let debugLog = true;
	let optimalSourceProvider;
	let updatingObservations = false;
	let pendingUpdateObservations = false;

	// Log events for a certain topic for debugging ("*" for all topics, null to disable)
	const logTopic = null;

	const storageKeySystemTimeOffset = "systemTimeOffset";


	// ==================== Object methods ====================

	// Sets the RMP client to use and initializes the observations from the dashboard, also when
	// the client was reconnected.
	this.rmpConnected = (rmpClient, event) => onConnect(rmpClient, event);

	// Calls the event handler for the RMP client's onPost event. This needs to be wired up
	// externally because the RMP client only supports a single assigned callback function.
	this.rmpOnPost = (topic, itemOrItems) => onPost(topic, itemOrItems);

	// Removes the data manager from the dashboard.
	this.remove = () => {
		dashboard.removeRelayoutHandler(onDashboardRelayout);

		// Unobserve managed observations, clear all stored data
		for (let topic of topicData.keys()) {
			unobserveTopic(topic);
		}
		topicData.clear();
		if (pruneTimeout)
			clearTimeout(pruneTimeout);
	};

	// Activates the pause mode.
	this.pause = pause;

	// Deactivates the pause mode.
	this.resume = resume;

	// Sets the post item keys to convert to a number if the value is numeric.
	this.setConvertNumericExtraKeys = keys => convertNumericExtraKeys = keys;

	// Sets a function that is called when all observed historic data has been received.
	this.setDataReadyHandler = handler => dataReadyHandler = handler;

	// Gets all topics for which the observation initial data is still awaited.
	this.getAwaitedTopics = () => [...awaitedObsInitTopics];

	// Enables or disables the console debug logging.
	this.setDebugLog = enable => debugLog = enable;

	// Sets a function that provides the optimal data source for the given topic, time range and
	// display interval or screen width.
	// It is called with the following parameters:
	// - topic: (String) The default topic of the source.
	// - timeRange: Array with start and end time (of type Date).
	// - interval: (Number) Fixed display interval, in seconds. Only used for bar charts, heatmap/table data, or similar.
	// - screenWidth: (Number) Used screen width, in pixels. Required if interval is not set. Ignored if interval is set.
	// The function should return a new topic to use. If it resolves to undefined or null, the
	// topic will not be changed and the default topic for the source is used.
	this.setOptimalSourceProvider = provider => optimalSourceProvider = provider;

	// Gets or sets a value indicating whether the pause mode is active.
	Object.defineProperty(this, "paused", {
		get: function () {
			return isPaused;
		},
		set: function (value) {
			if (value)
				pause();
			else
				resume();
		}
	});


	// ==================== Initialization ====================

	restoreSystemTimeOffset();
	dashboard.addRelayoutHandler(onDashboardRelayout);
	dashboard.setUpdateDataHandler(onDashboardUpdateData);


	// ==================== Private functions ====================

	async function onConnect(client, event) {
		if (!rmpClient || !event || !event.reconnected) {
			// Remember the client
			rmpClient = client;
			await updateObservations();
			synchronizeTime();
		}
		else if (event.reconnected && event.restored) {
			// Restore all topic observations with fresh start times
			activeObservations.clear();
			await updateObservations();
		}
	}

	async function onDashboardRelayout() {
		// Find new optimal sources for the current layout size
		await updateObservations();
	}

	async function onDashboardUpdateData() {
		await updateObservations();
	}

	// Gets the configured data sources from the dashboard and changes the RMP observations to
	// match. This function can be called at any time to apply a changed data source configuration.
	async function updateObservations() {
		if (!rmpClient) return;   // Not connected yet
		//console.log("updateObservations");

		// Prevent overlapping calls, rather repeat after this has finished
		if (updatingObservations) {
			pendingUpdateObservations = true;
			return;
		}
		updatingObservations = true;

		pauseHandlers.length = 0;
		resumeHandlers.length = 0;

		// Query data sources from all items
		const desiredObservations = new Map();
		const activeDataSources = new Set();
		const currentTimeOverride = dashboard.getCurrentTimeOverride();
		for (let itemInfo of dashboard.getVisibleContentItems()) {
			const plugin = dashboard.getPlugin(itemInfo.item.type);
			if (!plugin || typeof plugin.getDataSources !== "function")
				continue;
			const dataSources = plugin.getDataSources(itemInfo.item);
			if (dataSources) {
				if (debugLog) console.debug("data sources for item:", itemInfo);
				for (let source of dataSources) {
					source._itemInfo = itemInfo;
					activeDataSources.add(source);

					// Observation
					let topic = source.sourceId;
					let timeRange;
					if (source.getTimeRange)
						timeRange = source.getTimeRange();
					else if (currentTimeOverride)
						// Single-value items don't provide a time range but are still affected by time override
						timeRange = [undefined, currentTimeOverride];
					if (optimalSourceProvider && source.useValueArray && timeRange[0]) {
						if (source.interval) {
							topic = optimalSourceProvider(topic, timeRange, source.interval) ?? topic;
						}
						else {
							let screenWidth = source.getWidth?.();
							if (screenWidth) {
								if (+source.resolution)
									screenWidth *= Math.pow(2, +source.resolution);
								topic = optimalSourceProvider(topic, timeRange, undefined, screenWidth) ?? topic;
							}
						}
					}
					source._optimalTopic = topic;
					if (debugLog) console.debug("- topic:", topic, "timeRange:", timeRange ? logFormatTime(timeRange) : undefined);
					const startTime = timeRange ? timeRange[0] : undefined;
					const endTime = timeRange ? timeRange[1] : undefined;
					let observation = desiredObservations.get(topic);
					if (!observation) {
						// Add new topic observation
						//if (debugLog) console.debug("new observation:", topic);
						observation = {
							startTime: startTime,
							endTime: endTime,
							startCount: source.startCount,
							endCount: source.endCount
						};
						desiredObservations.set(topic, observation);
					}
					else {
						// Extend existing topic observation for new item, if necessary
						if (startTime && (observation.startTime === undefined || startTime < observation.startTime)) {
							//if (debugLog) console.debug("  observation.startTime =", logFormatTime(startTime));
							observation.startTime = startTime;
							if (observation.startTime > observation.endTime) {
								// (only matches if observation.endTime is also set)
								// This source sets a new start time that is after a previously set end time.
								// The end time would not be covered by the observation, so extend the
								// observed start time to still include the other source's end time.
								// This depends on the order of sources in the dashboard.
								//if (debugLog) console.debug("  observation.startTime =", logFormatTime(observation.endTime), "(reversed end time)");
								observation.startTime = observation.endTime;
							}
						}
						if (endTime && (observation.endTime === undefined || endTime > observation.endTime)) {
							//if (debugLog) console.debug("  observation.endTime =", logFormatTime(endTime));
							observation.endTime = endTime;
						}
						if (endTime && endTime < observation.startTime) {
							// (only matches if observation.startTime is also set)
							// This source sets a new end time that is before a previously set start time.
							// It would not be covered by the observation, so extend the observed
							// start time to include this source's end time as well.
							// This depends on the order of sources in the dashboard.
							//if (debugLog) console.debug("  observation.startTime =", logFormatTime(endTime));
							observation.startTime = endTime;
						}
						if (source.startCount > observation.startCount || observation.startCount === undefined)
							observation.startCount = source.startCount;
						if (source.endCount > observation.endCount || observation.endCount === undefined)
							observation.endCount = source.endCount;
					}
					//if (debugLog) console.debug("  observation:", logFormatTime([observation.startTime, observation.endTime]), "+", observation.startCount + "/" + observation.endCount);

					// Topic handler
					// One topic handler per topic will be set up at observe time that
					// distributes the new data to interested dashboard items. Items that only
					// want a single value are also fed from that array, selecting the latest
					// value.
					let topicDataEntry = topicData.get(topic);
					if (!topicDataEntry) {
						topicDataEntry = { dataSources: [] };
						topicData.set(topic, topicDataEntry);
					}
					if (!topicDataEntry.dataSources.includes(source))
						topicDataEntry.dataSources.push(source);

					// Pause and resume handlers
					if (source.useValueArray) {
						pauseHandlers.push(() => {
							const dataObject = source.getDataObject();
							dataObject._shadowValues = dataObject._values;
							dataObject._values = getArrayCopy(dataObject._values);
						});
						resumeHandlers.push(() => {
							const dataObject = source.getDataObject();
							if (dataObject._shadowValues) {
								dataObject._values = dataObject._shadowValues;
								delete dataObject._shadowValues;
								source.update && source.update();
							}
						});
					}
					else {
						pauseHandlers.push(() => {
							const dataObject = source.getDataObject();
							dataObject._shadowValue = dataObject._value;
							dataObject._shadowValueObject = dataObject._valueObject;
						});
						resumeHandlers.push(() => {
							const dataObject = source.getDataObject();
							dataObject._value = dataObject._shadowValue;
							dataObject._valueObject = dataObject._shadowValueObject;
							delete dataObject._shadowValue;
							delete dataObject._shadowValueObject;
							source.update && source.update();
						});
					}
				}
			}

			if (plugin.pauseUpdates)
				pauseHandlers.push(time => plugin.pauseUpdates(itemInfo.item, time));
			if (plugin.resumeUpdates)
				resumeHandlers.push(() => plugin.resumeUpdates(itemInfo.item));
		}

		// Apply observation changes
		// Find new observations
		const now = dashboard.getCurrentTime();
		let unchangedTopics = [];
		let observePromises = [];
		try {
			for (let topic of desiredObservations.keys()) {
				const observation = desiredObservations.get(topic);
				let topicEntry = topicData.get(topic);
				// Ignore the endTime if it's in the last minute or future, it'll probably stay
				// up-to-date and we don't want to have a gap in the fetched data if the local
				// system time is slightly off. Also, the loadedTime will extend in the future.
				let endTimeIfNotNow = observation.endTime;
				if (endTimeIfNotNow?.getTime() >= now.getTime() - 60000)
					endTimeIfNotNow = undefined;
				observation.endTime = endTimeIfNotNow;

				if (!activeObservations.has(topic)) {
					// New topic observation
					if (topicEntry) {
						topicEntry.loadedTime = [observation.startTime ? observation.startTime : now, endTimeIfNotNow];
						topicEntry.singleValue = topicEntry.dataSources.every(s => !s.useValueArray);
					}
					observePromises.push(observeTopic(topic, observation));
				}
				else {
					// Existing observation
					//if (debugLog) console.debug("Existing observation for", topic, "data:", topicEntry.values.concat());
					let changed = false;
					if (topicEntry && observation.startTime) {
						if (!topicEntry.loadedTime ||
							!topicEntry.loadedTime[0]) {
							// The currently loaded time range is unknown
							// Set new time range and fetch data from server
							prune(topic);
							topicEntry.loadedTime = [observation.startTime, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "loaded time range is unknown. New loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (topicEntry.loadedTime[1] && endTimeIfNotNow && topicEntry.loadedTime[1] < endTimeIfNotNow ||
							topicEntry.loadedTime[1] && !endTimeIfNotNow && topicEntry.loadedTime[1]) {
							// The currently loaded time range ends too early
							// Extend time range and fetch new data from server
							let oldLoadedTime = topicEntry.loadedTime.concat();
							prune(topic);
							// TODO: Need to set loadedTime[0]? (also check with open comments further below: clarify loadedTime meaning)
							topicEntry.loadedTime = [observation.startTime, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "loaded time range ends too early:", logFormatTime(oldLoadedTime), "New loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (observation.startTime < topicEntry.loadedTime[0]) {
							// The new observation start time is before the currently loaded data
							// Extend time range and fetch extra data from server
							const oldLoadedStart = topicEntry.loadedTime[0];
							prune(topic);
							topicEntry.loadedTime[0] = observation.startTime;
							if (debugLog) console.debug("Topic", topic, "new observation start time is before currently loaded data:", logFormatTime(oldLoadedStart), "New loadedTime:", logFormatTime(topicEntry.loadedTime));
							// Reduce new fetch time range by what we already have, this object is only used here
							observation.endTime = oldLoadedStart;
							changed = true;
						}
					}
					else if (topicEntry && !observation.startTime) {
						if (!topicEntry.loadedTime?.[1] && endTimeIfNotNow && endTimeIfNotNow < topicEntry.loadedTime?.[0]) {
							// Single-value source was open-ended and now needs an end time before the loaded start
							// Change time range and fetch new data from server
							prune(topic);
							topicEntry.loadedTime = [undefined, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "was open-ended (single-value), new loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (!topicEntry.loadedTime?.[0] && topicEntry.loadedTime?.[1] && endTimeIfNotNow && endTimeIfNotNow.getTime() !== topicEntry.loadedTime?.[1].getTime()) {
							// Single-value source needs a different end time than loaded
							// Change time range and fetch new data from server
							prune(topic);
							topicEntry.loadedTime[1] = endTimeIfNotNow;
							if (debugLog) console.debug("Topic", topic, "needs new end time (single-value), new loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (!topicEntry.loadedTime?.[0] && topicEntry.loadedTime?.[1] && !endTimeIfNotNow) {
							// Single-value source had an end time and should now be open-ended
							// Change time range and fetch new data from server
							prune(topic);
							// Same as for new observation
							topicEntry.loadedTime = [now, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "is now open-ended (single-value), new loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
					}

					if (changed) {
						topicEntry.singleValue = topicEntry.dataSources.every(s => !s.useValueArray);
						observePromises.push(observeTopic(topic, observation));
					}
					else {
						// Update all items to use the correct values
						unchangedTopics.push(topic);
					}
				}
			}
		}
		catch (error) {
			console.error(error);
		}
		await Promise.all(observePromises);

		// Find removed data sources
		let unobservePromises = [];
		for (let topic of topicData.keys()) {
			const topicEntry = topicData.get(topic);
			for (let i = 0; i < topicEntry.dataSources.length; i++) {
				if (!activeDataSources.has(topicEntry.dataSources[i]) ||
					topicEntry.dataSources[i]._optimalTopic !== topic) {
					// Removed or changed data source
					topicEntry.dataSources.splice(i, 1);
					i--;
				}
			}
			if (topicEntry.dataSources.length === 0) {
				// No more sources for this topic
				topicData.delete(topic);
				unobservePromises.push(unobserveTopic(topic));
				prune(topic);
			}
		}
		await Promise.all(unobservePromises);

		// Update data sources for topics that have not been changed. No post will be received
		// for these, so nothing will trigger an update of these items. We do it here now.
		unchangedTopics.forEach(topic => {
			if (debugLog) console.debug("calling updateDataSources for unchanged topic", topic);
			updateDataSources(topic);
		});

		// Immediately resolve if no new data needs to be fetched
		if (awaitedObsInitTopics.size === 0 && dataReadyHandler)
			dataReadyHandler();

		if (pruneTimeout)
			clearTimeout(pruneTimeout);
		pruneTimeout = setTimeout(prune, 1 * 60000);

		updatingObservations = false;
		if (pendingUpdateObservations) {
			pendingUpdateObservations = false;
			updateObservations();
		}
	}

	// Observes the topic, disabling auto restore after reconnect.
	async function observeTopic(topic, observation) {
		if (cancelledObservations.has(topic)) {
			// Currently observing, requested to unobserve (forget that), queue this new observation
			cancelledObservations.delete(topic);
			pendingObservations.set(topic, observation);
			return;
		}

		let startCount = observation.startCount;
		if (startCount === undefined)
			startCount = 1;
		let endCount = observation.endCount;
		if (endCount === undefined)
			endCount = 0;
		if (debugLog) console.debug("RMP:observe", topic, "time:", logFormatTime([observation.startTime, observation.endTime]), "+", startCount + "/" + endCount);
		try {
			awaitedObsInitTopics.add(topic);
			let options = {
				startTime: observation.startTime,
				endTime: observation.endTime,
				startCount: startCount,
				endCount: endCount,
				autoRestore: false
			};
			let response = await rmpClient.observe(topic, options);
			//if (debugLog) console.debug("RMP:observe", topic, "OK");
			if (cancelledObservations.has(topic)) {
				// Should already be unobserved again, do that now
				cancelledObservations.delete(topic);
				awaitedObsInitTopics.delete(topic);
				await unobserveTopic(topic);
				return;
			}
			if (response.added)
				activeObservations.set(topic, response.handle);
			// Remove from failed list if it's in there
			failedObservations.delete(topic);
		}
		catch (error) {
			failedObservations.add(topic);
			awaitedObsInitTopics.delete(topic);
			console.error("Observation of topic \"" + topic + "\" failed:", error);
		}

		if (pendingObservations.has(topic)) {
			// Should be observed again, do that now
			let observation = pendingObservations.get(topic);
			pendingObservations.delete(topic);
			await observeTopic(topic, observation);
		}
	}

	async function unobserveTopic(topic) {
		let handle;
		if (pendingObservations.has(topic)) {
			// Waiting to be observed, just forget that
			pendingObservations.delete(topic);
		}
		else if (!activeObservations.has(topic) && !failedObservations.has(topic)) {
			// Must be an ongoing observe, retry later
			cancelledObservations.add(topic);
		}
		else if (handle = activeObservations.get(topic)) {
			// Unobserve at the server now
			if (debugLog) console.debug("RMP:unobserve", topic);
			try {
				await rmpClient.unobserve(handle);
				// Remove from lists
				activeObservations.delete(topic);
				failedObservations.delete(topic);
			}
			catch (error) {
				console.error("Unobserve failed (handle=" + handle + ", topic=" + topic + "):", error);
			}

			if (pendingObservations.has(topic)) {
				// Should be observed again, do that now
				let observation = pendingObservations.get(topic);
				pendingObservations.delete(topic);
				await observeTopic(topic, observation);
			}
		}
		else if (failedObservations.has(topic)) {
			// Nothing to unobserve, just forget the previous failure
			failedObservations.delete(topic);
		}
	}

	function logFormatTime(date) {
		if (Array.isArray(date))
			return logFormatTime(date[0]) + "/" + logFormatTime(date[1]);
		if (!date)
			return undefined;
		if (!logTimeFormat)
			logTimeFormat = new TimeFormat("yyyy-MM-dd HH:mm:ss K");
		// Original method with lookbehind assertion, not supported by Safari:
		//return logTimeFormat(date).replace(/(?<=[+-][0-9]+):00$/, "");
		return logTimeFormat(date).replace(/([+-][0-9]+):00$/, "$1");
	}

	// Removes the "data" object level and moves all data into the main object.
	// If data is an object, all of its properties are transferred into the post item.
	// If data is a scalar value, it is assigned to the post item's "value" property.
	// This results in a simpler structure that was also used for RMPv1.
	// RMPv2 moved all data to the "data" subobject for portable message serialisation options.
	function convertPostItem(item) {
		let newItem = {};
		if ("data" in item) {
			if (item.data !== null && typeof item.data === "object") {
				Object.assign(newItem, item.data);
			}
			else {
				newItem.value = item.data;
			}
		}
		// Always copy these properties (same-named data properties will be masked)
		newItem.topic = item.topic;
		newItem.time = item.time;
		return newItem;
	}

	function onPost(topic, itemOrItems) {
		if (Array.isArray(itemOrItems)) {
			if (itemOrItems.length > 0) {
				// Make a copy of the array to not destroy the objects for other consumers
				itemOrItems = itemOrItems.concat();
				// Always convert numeric strings to numbers
				// TODO: Maybe only do this conversion for certain topics, triggered by the use in a data source (but this happens on data shared among all data sources!)
				for (let i = 0; i < itemOrItems.length; i++) {
					itemOrItems[i] = convertPostItem(itemOrItems[i]);
					convertNumericKeys(itemOrItems[i]);
				}

				if (topicData.has(topic))
					handleTopic(topic, itemOrItems, true);
			}
			awaitedObsInitTopics.delete(topic);
			if (awaitedObsInitTopics.size === 0 && dataReadyHandler)
				dataReadyHandler();
		}
		else {
			itemOrItems = convertPostItem(itemOrItems);
			// Always convert numeric strings to numbers
			// TODO: Maybe only do this conversion for certain topics, triggered by the use in a data source (but this happens on data shared among all data sources!)
			convertNumericKeys(itemOrItems);

			if (topicData.has(topic))
				handleTopic(topic, [itemOrItems], false);
		}

		// Log data volume and using dashboard items
		//let totalCount = 0;
		//let topicCounts = [];
		//topicData.forEach((value, key) => {
		//	if (value.values) {
		//		totalCount += value.values.length;
		//		topicCounts.push({
		//			topic: key,
		//			count: value.values.length,
		//			items: value.dataSources.map(s => s._itemInfo)
		//		});
		//	}
		//});
		//console.log("all values:", totalCount);
		//console.log("all values:", totalCount, topicCounts);
	}

	function handleTopic(topic, postItems, isInit) {
		const topicEntry = topicData.get(topic);
		let changed = false;
		let updatedTimes;

		// Add posted values to the shared data array
		if (topicEntry.singleValue) {
			// Only keep the latest relevant value and replace the existing array entry
			if (isInit) {
				// New and sorted: use the last array entry
				topicEntry.values = postItems.slice(-1);
				changed = true;
			}
			else {
				// First bring the values array in a good shape
				if (!topicEntry.values)
					topicEntry.values = [];
				if (topicEntry.values.length > 1)
					topicEntry.values.length = 1;
				// Get rid of an existing value that is from the future (of the set current time)
				const currentTimeOverride = dashboard.getCurrentTimeOverride();
				if (currentTimeOverride && topicEntry.values.length === 1 && topicEntry.values[0].time > currentTimeOverride) {
					topicEntry.values.length = 0;
					changed = true;
				}
				postItems.forEach(pi => {
					// Only accept newer values than what we have
					if (!topicEntry.values[0] ||   // No existing item yet
						!topicEntry.values[0].time ||   // Existing item has no time to compare (should not happen)
						!pi.time ||   // New item has no time to compare (should not happen)
						pi.time >= topicEntry.values[0].time) {   // New item is newer than existing item or at same time
						// Don't accept values from after the set current time
						if (!currentTimeOverride || pi.time <= currentTimeOverride) {
							// Only store values from before the loadedTime span end
							if (!topicEntry.loadedTime ||   // No loaded time known
								!topicEntry.loadedTime[1] ||   // No end time set
								!pi.time ||   // Item has no time to compare (should not happen)
								pi.time <= topicEntry.loadedTime[1]) {   // Item is before end time
								// Looks good:
								topicEntry.values[0] = pi;
								changed = true;
							}
						}
					}
				});
			}
		}
		else {
			// Keep all new values in the array (only if we have no data yet,
			// because fetching data for a new time range will also provide
			// init data but the existing items must be kept, too)
			if (isInit && (!topicEntry.values || topicEntry.values.length === 0)) {
				topicEntry.values = postItems;
				changed = true;
			}
			else {
				if (!topicEntry.values)
					topicEntry.values = [];
				updatedTimes = new Set();
				// Only store values that lie in a loadedTime span
				// TODO: keep startCount items! or don't discard anything here but rely on pruning
				// TODO: clarify the meaning of loadedTime: last observed range or including continuous updates? consider live view (unaligned/aligned plots) and historic view
				//       -> loaded time range = intended to observe, minus pruned data outside current data sources time range
				let postItemsInLoadedTime = postItems.filter(pi => {
					if (!topicEntry.loadedTime || !pi.time)
						return true;   // No decision possible, accept
					if (topicEntry.loadedTime[0] && pi.time < topicEntry.loadedTime[0]) {
						//if (debugLog) console.log("Topic", pi.topic, "time", logFormatTime(pi.time), "was rejected too early before", logFormatTime(topicEntry.loadedTime[0]));
						return false;   // Too early
					}
					if (topicEntry.loadedTime[1] && pi.time > topicEntry.loadedTime[1]) {
						//if (debugLog) console.log("Topic", pi.topic, "time", logFormatTime(pi.time), "was rejected too late after", logFormatTime(topicEntry.loadedTime[1]));
						return false;   // Too late
					}
					// Add the integer timestamp because Date objects won't equal
					updatedTimes.add(pi.time.getTime());
					changed = true;
					return true;   // Accept
				});
				//integratePostItems(topicEntry.values, postItemsInLoadedTime);   // TODO: disabled for now, see comments above
				integratePostItems(topicEntry.values, postItems);
			}
		}
		if (!changed)
			return;   // Nothing was changed, nothing to do

		// Update all affected data sources to show the new data
		updateDataSources(topic, updatedTimes);
	}

	function updateDataSources(topic, updatedTimes) {
		const topicEntry = topicData.get(topic);
		const dataValuesKey = isPaused ? "_shadowValues" : "_values";
		const dataValueKey = isPaused ? "_shadowValue" : "_value";
		const dataValueObjectKey = isPaused ? "_shadowValueObject" : "_valueObject";

		//if (debugLog) console.debug("topic:", topic, "topicEntry.dataSources:", topicEntry.dataSources);
		topicEntry.dataSources.forEach(source => {
			if (source.useValueArray) {
				source.getDataObject()[dataValuesKey] = topicEntry.values;
			}
			else {
				let pi;
				const currentTimeOverride = dashboard.getCurrentTimeOverride();
				if (topicEntry.values) {
					if (currentTimeOverride) {
						// Find the last item from the local data that is at or before currentTimeOverride
						for (let i = topicEntry.values.length - 1; i >= 0; i--) {
							let thisPi = topicEntry.values[i];
							if (!thisPi.time || thisPi.time <= currentTimeOverride) {
								pi = thisPi;
								break;   // Accept this item
							}
						}
					}
					else {
						// Use the newest item we have, whenever that is
						pi = topicEntry.values[topicEntry.values.length - 1];
					}
				}
				if (pi && (logTopic && topic === logTopic || logTopic === "*"))
					console.log(logFormatTime(pi.time), "topic:", pi.topic, "value:", pi.value, "(now have " + topicEntry.values.length + " values)");
				let dataObject = source.getDataObject();
				dataObject[dataValueKey] = getValue(pi, source.valueKey ?? "value");
				dataObject[dataValueObjectKey] = pi;
			}
			if (source.update && !isPaused)
				source.update(updatedTimes);
		});
	}

	function getValue(postItem, valueKey) {
		if (!postItem)
			return undefined;
		let valueKeySegments = valueKey.split(".");
		let value = postItem;
		for (let key of valueKeySegments) {
			if (value === null || typeof value !== "object")
				break;
			value = value[key];
		}
		if (typeof value === "boolean")
			value = value ? 1 : 0;
		return value;
	}

	// Activates the pause mode.
	function pause() {
		if (isPaused) return;
		isPaused = true;

		const pauseTime = dashboard.getCurrentTime();
		pauseHandlers.forEach(h => h(pauseTime));
	}

	// Deactivates the pause mode.
	function resume() {
		if (!isPaused) return;
		isPaused = false;

		resumeHandlers.forEach(h => h());

		// Delete all copied arrays, they're no longer used
		arrayCopies.length = 0;
	}

	function integratePostItems(values, postItems) {
		for (let pi of postItems) {
			const count = values.length;
			if (count === 0 || values[count - 1].time.getTime() <= pi.time.getTime()) {
				// Append/update latest item
				if (count > 0 && values[count - 1].time.getTime() === pi.time.getTime()) {
					if (pi.delete === "delete") {
						// The (Missing report) item at the end has been reverted, remove it
						values.length = count - 1;
					}
					else {
						// Replace latest item
						// This happens a lot when multiple items use the same values array
						// but are each updated with the same values from the same observation.
						values[count - 1] = pi;
					}
				}
				else {
					// Append new latest item
					values.push(pi);
				}
			}
			else {
				// Binary search to insert item into sorted list
				let start = 0;
				let end = count - 1;
				do {
					let mid = Math.floor((start + end) / 2);
					if (values[mid].time.getTime() === pi.time.getTime()) {
						start = mid;
						end = mid;
					}
					else if (values[mid].time.getTime() < pi.time.getTime()) {
						start = mid + 1;
					}
					else {
						end = mid - 1;
					}
				}
				while (start < end);
				if (values[start].time.getTime() === pi.time.getTime()) {
					if (pi.delete === "delete") {
						// The (Missing report) item has been reverted, remove it
						values.splice(start, 1);
					}
					else {
						values[start] = pi;
					}
				}
				else if (values[start].time.getTime() < pi.time.getTime()) {
					values.splice(start + 1, 0, pi);
				}
				else {
					values.splice(start, 0, pi);
				}
			}
		}
	}

	// Updates the currently used topic data time ranges and deletes old data.
	function prune(onlyTopic) {
		if (pruneTimeout)
			clearTimeout(pruneTimeout);

		for (let topic of topicData.keys()) {
			if (onlyTopic && topic !== onlyTopic) continue;

			const topicEntry = topicData.get(topic);
			const sourcesRange = getTopicSourcesTimeRange(topic);
			const loadedTime = topicEntry.loadedTime;
			if (logTopic && topic === logTopic || logTopic === "*")
				console.log("Pruning topic", topic, "from", loadedTime ? logFormatTime(loadedTime) : undefined, "to", logFormatTime(sourcesRange), "+", sourcesRange[2] + "/" + sourcesRange[3]);
			if (loadedTime && loadedTime[0] && (loadedTime[0] < sourcesRange[0] || !sourcesRange[0] || loadedTime[1] > sourcesRange[1])) {
				// The loaded time somehow exceeds the data sources' time range
				const values = topicEntry.values;
				if (values) {
					// Delete values from the beginning that are older than what's needed
					let i = 0;
					if (!sourcesRange[0]) {
						// Skip to the last value because we need no time range
						i = values.length;
					}
					else {
						// Skip all values older than the currently needed start time
						while (i < values.length && values[i].time < sourcesRange[0]) {
							i++;
						}
					}
					// Move back all additionally needed values
					let oldDeleted = 0;
					i -= sourcesRange[2];
					if (i > 0) {
						oldDeleted = i;
						values.splice(0, i);
					}

					// Delete values from the end that are newer than what's needed (only if a
					// range end is set at all and if the loadedTime end doesn't indicate open end)
					let newDeleted = 0;
					if (sourcesRange[1] && loadedTime[1]) {
						i = values.length - 1;
						// Skip all values newer than the currently needed end time
						while (i >= 0 && values[i].time > sourcesRange[1]) {
							i--;
						}
						// Move forward all additionally needed values
						i += sourcesRange[3];
						newDeleted = values.length - i;
						if (i < values.length - 1) {
							values.splice(i + 1);
						}
					}

					if (oldDeleted || newDeleted) {
						if (logTopic && topic === logTopic || logTopic === "*")
							console.log("- Deleted", oldDeleted, "old values and", newDeleted, "newer values, now have", values.length, "values");
					}
					else {
						if (logTopic && topic === logTopic || logTopic === "*")
							console.log("- Nothing deleted, now have", values.length, "values");
					}

					// Update loaded time
					if (sourcesRange[0])
						topicEntry.loadedTime[0] = sourcesRange[0];
					else if (values.length > 0)
						topicEntry.loadedTime[0] = values[0].time;
					else
						topicEntry.loadedTime[0] = dashboard.getCurrentTime();
					// Don't fix the loaded endTime if it was open-end and it's in the last minute
					// or future because then it should still extend to the current time
					if (topicEntry.loadedTime[1] && sourcesRange[1] && sourcesRange[1].getTime() < Date.now() - 60000)
						topicEntry.loadedTime[1] = sourcesRange[1];
				}
			}
		}

		pruneTimeout = setTimeout(prune, 2 * 60000);
	}

	// Returns the used time range of a topic for all items (data sources).
	function getTopicSourcesTimeRange(topic) {
		let startTime, endTime, startCount = 0, endCount = 0;
		for (let source of topicData.get(topic).dataSources) {
			if (source.getTimeRange) {
				const range = source.getTimeRange();
				if (range[0] && (!startTime || range[0] < startTime))
					startTime = range[0];
				if (range[1] && (!endTime || range[1] > endTime))
					endTime = range[1];
			}
			if (source.startCount > startCount)
				startCount = source.startCount;
			if (source.endCount > endCount)
				endCount = source.endCount;
		}
		return [startTime, endTime, startCount, endCount];
	}

	function convertNumericKeys(item) {
		convertNumeric(item, "value");
		convertNumeric(item, "base");
		convertNumeric(item, "min");
		convertNumeric(item, "max");
		convertNumericExtraKeys && convertNumericExtraKeys.forEach(key => convertNumeric(item, key));
	}

	function convertNumeric(item, key) {
		if (typeof item[key] === "string" &&
			item[key].match(/^\s*-?[0-9]*(?:\.[0-9]+)?\s*$/)) {
			const num = Number(item[key]);
			if (!isNaN(num))
				item[key] = num;
		}
		else if (item[key] === false) {
			item[key] = 0;
		}
		else if (item[key] === true) {
			item[key] = 1;
		}
	}

	// Creates or returns a single copy of a data array for pause mode.
	// Every data array in use is only copied once to save memory.
	// Items that are sharing a live array will also share a copied array.
	function getArrayCopy(arr) {
		if (!arr)
			return [];

		for (let entry of arrayCopies) {
			if (entry[0] === arr)
				return entry[1];
		}
		const copy = arr.concat();
		arrayCopies.push([arr, copy]);
		return copy;
	}

	async function synchronizeTime() {
		try {
			// Ping 3 times, time synchronisation uses last 2 packets
			let response = await rmpClient.ping(3);
			if (response.time && typeof response.diff === "number") {
				let offset = Math.round(response.diff);
				if (debugLog) console.debug("System time offset:", offset, "ms");
				dashboard.setSystemTimeOffset(offset);

				// Store the current time offset so that it can be considered immediately on the
				// next page load to observe the correct data. For this, we assume that the
				// system clock doesn't drift very far and isn't synchronised meanwhile.
				try {
					if (Math.abs(offset) > 100)
						localStorage.setItem(storageKeySystemTimeOffset, offset);
					else
						localStorage.removeItem(storageKeySystemTimeOffset);
				}
				catch (err) {
					console.error("Saving cached system time offset failed:", err);
				}
			}
		}
		catch (error) {
			console.error("RMP ping with time synchronization failed:", error);
		}
	}

	function restoreSystemTimeOffset() {
		try {
			const offset = parseInt(localStorage.getItem(storageKeySystemTimeOffset));
			if (!isNaN(offset)) {
				if (debugLog) console.debug("Cached system time offset:", offset, "ms");
				dashboard.setSystemTimeOffset(offset);
			}
		}
		catch (err) {
			console.error("Loading cached system time offset failed:", err);
		}
	}
}
