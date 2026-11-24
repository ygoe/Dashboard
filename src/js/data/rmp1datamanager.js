// Publish functions
window.Rmp1DataManager = Rmp1DataManager;

// Initializes a data manager instance for a dashboard.
function Rmp1DataManager(dashboard) {
	// Allow calling without "new" keyword
	if (!(this instanceof Rmp1DataManager))
		return new Rmp1DataManager(dashboard);


	// ==================== Private fields ====================

	// The RMP client that is used as data source.
	let rmpClient;
	// The currently active and confirmed subscription IDs by topic.
	let activeSubscriptions = new Map();
	// The topics that failed to subscribe for some reason.
	let failedSubscriptions = new Set();
	// The topics that should be unsubscribed while the subscription was not completed yet.
	let cancelledSubscriptions = new Set();
	// The subscriptions that need to be requested later because of other ongoing (un)subscribe
	// operations. The map key is the topic, the value is the subscription data.
	let pendingSubscriptions = new Map();
	// The topics that were subscribed and have not yet sent initial data.
	let awaitedSubInitTopics = new Set();
	let pauseHandlers = [];
	let resumeHandlers = [];
	let isPaused = false;
	let arrayCopies = [];
	let pruneTimeout;
	let logTimeFormat;
	// The publish item keys to convert to a number if the value is numeric.
	let convertNumericKeys = [];
	// Data for each managed topic.
	// The topic is the key, each entry is an object with the following keys:
	// - values: The array of values that all dashboard items share.
	// - dataSources: An array of all item data sources using this topic.
	// - loadedTime: An array containing the start and end time of the currently loaded data.
	//   The loaded time is extended when subscribing and reduced when pruning data.
	//   If the end time is unset, the data is kept up to the current time.
	// - singleValue: true if only the latest value of this topic is needed and no older values
	//   shall be kept.
	let topicData = new Map();
	// A function that is called when all subscribed data has been received.
	let dataReadyHandler;
	let debugLog = true;

	// Log events for a certain topic for debugging ("*" for all topics, null to disable)
	const logTopic = null;

	const storageKeySystemTimeOffset = "systemTimeOffset";


	// ==================== Object methods ====================

	// Sets the RMP client to use and initializes the subscriptions from the dashboard.
	this.setRmpClient = setRmpClient => {
		rmpClient = setRmpClient;
		rmpClient.addEventListener("publish", onPublish);
		rmpClient.addEventListener("connect", onConnected);
		//rmpClient.logMessages = true;
		updateSubscriptions();
		synchronizeTime();
	};

	// Removes the data manager from the dashboard.
	this.remove = () => {
		dashboard.removeRelayoutHandler(onDashboardRelayout);

		// Unsubscribe managed subscriptions, clear all stored data
		for (let topic of topicData.keys()) {
			unsubscribeTopic(topic);
		}
		topicData.clear();
		if (pruneTimeout)
			clearTimeout(pruneTimeout);
	};

	// Activates the pause mode.
	this.pause = pause;

	// Deactivates the pause mode.
	this.resume = resume;

	// Sets the publish item keys to convert to a number if the value is numeric.
	this.setConvertNumericKeys = keys => convertNumericKeys = keys;

	// Sets a function that is called when all subscribed data has been received.
	this.setDataReadyHandler = handler => dataReadyHandler = handler;

	// Enables or disables the console debug logging.
	this.setDebugLog = enable => debugLog = enable;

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

	function onConnected(event) {
		if (event.reconnected && event.reconnectComplete) {
			// Restore all topic subscriptions with fresh start times
			activeSubscriptions.clear();
			updateSubscriptions();
		}
	}

	function onDashboardRelayout() {
		updateSubscriptions();   // TODO: Why?
	}

	function onDashboardUpdateData() {
		updateSubscriptions();
	}

	// Gets the configured data sources from the dashboard and changes the RMP subscriptions to
	// match. This function can be called at any time to apply a changed data source configuration.
	function updateSubscriptions() {
		if (!rmpClient) return;   // Not connected yet
		//console.log("updateSubscriptions");

		pauseHandlers.length = 0;
		resumeHandlers.length = 0;

		// Query data sources from all items
		const desiredSubscriptions = new Map();
		const activeDataSources = new Set();
		const currentTimeOverride = dashboard.getCurrentTimeOverride();
		for (let itemInfo of dashboard.getVisibleContentItems()) {
			const plugin = dashboard.getPlugin(itemInfo.item.type);
			if (plugin && typeof plugin.getDataSources === "function") {
				const dataSources = plugin.getDataSources(itemInfo.item);
				if (dataSources) {
					if (debugLog) console.debug("data sources for item:", itemInfo);
					for (let source of dataSources) {
						source._itemInfo = itemInfo;
						activeDataSources.add(source);

						// Subscription
						const topic = source.sourceId + "";
						let timeRange;
						if (source.getTimeRange)
							timeRange = source.getTimeRange();
						else if (currentTimeOverride)
							// Single-value items don't provide a time range but are still affected by time override
							timeRange = [undefined, currentTimeOverride];
						if (debugLog) console.debug("- topic:", topic, "timeRange:", timeRange ? logFormatTime(timeRange) : undefined);
						const startTime = timeRange ? timeRange[0] : undefined;
						const endTime = timeRange ? timeRange[1] : undefined;
						let subscription = desiredSubscriptions.get(topic);
						if (!subscription) {
							// Add new topic subscription
							//if (debugLog) console.debug("new subscription:", topic);
							subscription = {
								startTime: startTime,
								endTime: endTime,
								additionalCount: source.startCount,
								additionalCountEnd: source.endCount
							};
							desiredSubscriptions.set(topic, subscription);
						}
						else {
							// Extend existing topic subscription for new item, if necessary
							if (startTime && (subscription.startTime === undefined || startTime < subscription.startTime)) {
								//if (debugLog) console.debug("  subscription.startTime =", logFormatTime(startTime));
								subscription.startTime = startTime;
								if (subscription.startTime > subscription.endTime) {
									// (only matches if subscription.endTime is also set)
									// This source sets a new start time that is after a previously set end time.
									// The end time would not be covered by the subscription, so extend the
									// subscribed start time to still include the other source's end time.
									// This depends on the order of sources in the dashboard.
									//if (debugLog) console.debug("  subscription.startTime =", logFormatTime(subscription.endTime), "(reversed end time)");
									subscription.startTime = subscription.endTime;
								}
							}
							if (endTime && (subscription.endTime === undefined || endTime > subscription.endTime)) {
								//if (debugLog) console.debug("  subscription.endTime =", logFormatTime(endTime));
								subscription.endTime = endTime;
							}
							if (endTime && endTime < subscription.startTime) {
								// (only matches if subscription.startTime is also set)
								// This source sets a new end time that is before a previously set start time.
								// It would not be covered by the subscription, so extend the subscribed
								// start time to include this source's end time as well.
								// This depends on the order of sources in the dashboard.
								//if (debugLog) console.debug("  subscription.startTime =", logFormatTime(endTime));
								subscription.startTime = endTime;
							}
							if (source.startCount > subscription.additionalCount || subscription.additionalCount === undefined)
								subscription.additionalCount = source.startCount;
							if (source.endCount > subscription.additionalCountEnd || subscription.additionalCountEnd === undefined)
								subscription.additionalCountEnd = source.endCount;
						}
						//if (debugLog) console.debug("  subscription:", logFormatTime([subscription.startTime, subscription.endTime]), "+", subscription.additionalCount + "/" + subscription.additionalCountEnd);

						// Topic handler
						// One topic handler per topic will be set up at subscribe time that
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
		}

		// Apply subscription changes
		// Find new subscriptions
		const now = dashboard.getCurrentTime();
		let unchangedTopics = [];
		try {
			for (let topic of desiredSubscriptions.keys()) {
				const subscription = desiredSubscriptions.get(topic);
				let topicEntry = topicData.get(topic);
				// Ignore the endTime if it's in the last minute or future, it'll probably stay
				// up-to-date and we don't want to have a gap in the fetched data if the local
				// system time is slightly off. Also, the loadedTime will extend in the future.
				let endTimeIfNotNow = subscription.endTime;
				if (endTimeIfNotNow?.getTime() >= now.getTime() - 60000)
					endTimeIfNotNow = undefined;
				subscription.endTime = endTimeIfNotNow;

				if (!activeSubscriptions.has(topic)) {
					// New topic subscription
					if (topicEntry) {
						topicEntry.loadedTime = [subscription.startTime ? subscription.startTime : now, endTimeIfNotNow];
						topicEntry.singleValue = topicEntry.dataSources.every(s => !s.useValueArray);
					}
					subscribeTopic(topic, subscription);
				}
				else {
					// Existing subscription
					//if (debugLog) console.debug("Existing subscription for", topic, "data:", topicEntry.values.concat());
					let changed = false;
					if (topicEntry && subscription.startTime) {
						if (!topicEntry.loadedTime ||
							!topicEntry.loadedTime[0]) {
							// The currently loaded time range is unknown
							// Set new time range and fetch data from server
							prune(topic);
							topicEntry.loadedTime = [subscription.startTime, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "loaded time range is unknown. New loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (topicEntry.loadedTime[1] && endTimeIfNotNow && topicEntry.loadedTime[1] < endTimeIfNotNow ||
							topicEntry.loadedTime[1] && !endTimeIfNotNow && topicEntry.loadedTime[1]) {
							// The currently loaded time range ends too early
							// Extend time range and fetch new data from server
							let oldLoadedTime = topicEntry.loadedTime.concat();
							prune(topic);
							// TODO: Need to set loadedTime[0]?
							topicEntry.loadedTime = [subscription.startTime, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "loaded time range ends too early:", logFormatTime(oldLoadedTime), "New loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (subscription.startTime < topicEntry.loadedTime[0]) {
							// The new subscription start time is before the currently loaded data
							// Extend time range and fetch extra data from server
							const oldLoadedStart = topicEntry.loadedTime[0];
							prune(topic);
							topicEntry.loadedTime[0] = subscription.startTime;
							if (debugLog) console.debug("Topic", topic, "new subscription start time is before currently loaded data:", logFormatTime(oldLoadedStart), "New loadedTime:", logFormatTime(topicEntry.loadedTime));
							// Reduce new fetch time range by what we already have, this object is only used here
							subscription.endTime = oldLoadedStart;
							changed = true;
						}
					}
					else if (topicEntry && !subscription.startTime) {
						if (!topicEntry.loadedTime[1] && endTimeIfNotNow && endTimeIfNotNow < topicEntry.loadedTime[0]) {
							// Single-value source was open-ended and now needs an end time before the loaded start
							// Change time range and fetch new data from server
							prune(topic);
							topicEntry.loadedTime = [undefined, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "was open-ended (single-value), new loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (!topicEntry.loadedTime[0] && topicEntry.loadedTime[1] && endTimeIfNotNow && endTimeIfNotNow.getTime() !== topicEntry.loadedTime[1].getTime()) {
							// Single-value source needs a different end time than loaded
							// Change time range and fetch new data from server
							prune(topic);
							topicEntry.loadedTime[1] = endTimeIfNotNow;
							if (debugLog) console.debug("Topic", topic, "needs new end time (single-value), new loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
						else if (!topicEntry.loadedTime[0] && topicEntry.loadedTime[1] && !endTimeIfNotNow) {
							// Single-value source had an end time and should now be open-ended
							// Change time range and fetch new data from server
							prune(topic);
							// Same as for new subscription
							topicEntry.loadedTime = [now, endTimeIfNotNow];
							if (debugLog) console.debug("Topic", topic, "is now open-ended (single-value), new loadedTime:", logFormatTime(topicEntry.loadedTime));
							changed = true;
						}
					}

					if (changed) {
						topicEntry.singleValue = topicEntry.dataSources.every(s => !s.useValueArray);
						subscribeTopic(topic, subscription);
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
		// Find removed data sources
		for (let topic of topicData.keys()) {
			const topicEntry = topicData.get(topic);
			for (let i = 0; i < topicEntry.dataSources.length; i++) {
				if (!activeDataSources.has(topicEntry.dataSources[i]) ||
					topicEntry.dataSources[i].sourceId + "" !== topic) {
					// Removed or changed data source
					topicEntry.dataSources.splice(i, 1);
					i--;
				}
			}
			if (topicEntry.dataSources.length === 0) {
				// No more sources for this topic
				topicData.delete(topic);
				unsubscribeTopic(topic);
				prune(topic);
			}
		}

		// Update data sources for topics that have not been changed. No publish will be received
		// for these, so nothing will trigger an update of these items. We do it here now.
		unchangedTopics.forEach(topic => {
			if (debugLog) console.debug("calling updateDataSources for unchanged topic", topic);
			updateDataSources(topic);
		});

		// Immediately resolve if no new data needs to be fetched
		if (awaitedSubInitTopics.size === 0 && dataReadyHandler)
			dataReadyHandler();

		if (pruneTimeout)
			clearTimeout(pruneTimeout);
		pruneTimeout = setTimeout(prune, 1 * 60000);
	}

	// Subscribes the topic, disabling auto restore after reconnect.
	async function subscribeTopic(topic, subscription) {
		if (cancelledSubscriptions.has(topic)) {
			// Currently subscribing, requested to unsubscribe (forget that), queue this new subscription
			cancelledSubscriptions.delete(topic);
			pendingSubscriptions.set(topic, subscription);
			return;
		}

		let additionalCount = subscription.additionalCount;
		if (additionalCount === undefined)
			additionalCount = 1;
		let additionalCountEnd = subscription.additionalCountEnd;
		if (additionalCountEnd === undefined)
			additionalCountEnd = 0;
		if (debugLog) console.debug("RMP:SUB", topic, "time:", logFormatTime([subscription.startTime, subscription.endTime]), "+", additionalCount + "/" + additionalCountEnd);
		try {
			awaitedSubInitTopics.add(topic);
			let initData = {
				startTime: subscription.startTime,
				endTime: subscription.endTime,
				additionalCount: additionalCount,
				additionalCountEnd: additionalCountEnd
			};
			let response = await rmpClient.subscribe(topic, initData, null, false);
			//if (debugLog) console.debug("RMP:SUB", topic, "OK");
			if (cancelledSubscriptions.has(topic)) {
				// Should already be unsubscribed again, do that now
				cancelledSubscriptions.delete(topic);
				awaitedSubInitTopics.delete(topic);
				await unsubscribeTopic(topic);
				return;
			}
			if (response.data.added)
				activeSubscriptions.set(topic, response.data.subscriptionId);
			// Remove from failed list if it's in there
			failedSubscriptions.delete(topic);
		}
		catch (error) {
			failedSubscriptions.add(topic);
			awaitedSubInitTopics.delete(topic);
			if (error.data && error.data.statusErrorMessage)
				error = error.data.statusErrorMessage;
			console.error("Subscription of topic \"" + topic + "\" failed:", error);
		}

		if (pendingSubscriptions.has(topic)) {
			// Should be subscribed again, do that now
			let subscription = pendingSubscriptions.get(topic);
			pendingSubscriptions.delete(topic);
			await subscribeTopic(topic, subscription);
		}
	}

	async function unsubscribeTopic(topic) {
		let subscriptionId;
		if (pendingSubscriptions.has(topic)) {
			// Waiting to be subscribed, just forget that
			pendingSubscriptions.delete(topic);
		}
		else if (!activeSubscriptions.has(topic) && !failedSubscriptions.has(topic)) {
			// Must be an ongoing subscribe, retry later
			cancelledSubscriptions.add(topic);
		}
		else if (subscriptionId = activeSubscriptions.get(topic)) {
			// Unsubscribe at the server now
			if (debugLog) console.debug("RMP:USUB", topic);
			try {
				await rmpClient.unsubscribeId(subscriptionId);
				// Remove from lists
				activeSubscriptions.delete(topic);
				failedSubscriptions.delete(topic);
			}
			catch (error) {
				if (error.data && error.data.statusErrorMessage)
					error = error.data.statusErrorMessage;
				console.error("Unsubscription failed (subscriptionId=" + subscriptionId + ", topic=" + topic + "):", error);
			}

			if (pendingSubscriptions.has(topic)) {
				// Should be subscribed again, do that now
				let subscription = pendingSubscriptions.get(topic);
				pendingSubscriptions.delete(topic);
				await subscribeTopic(topic, subscription);
			}
		}
		else if (failedSubscriptions.has(topic)) {
			// Nothing to unsubscribe, just forget the previous failure
			failedSubscriptions.delete(topic);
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

	function onPublish(event) {
		// Always convert numeric strings to numbers
		// TODO: Only mark certain topics for this conversion, triggered by the use in a data source (but this happens on data shared among all data sources!)
		for (let i = 0; i < event.items.length; i++) {
			convertNumeric(event.items[i], "value");
			convertNumeric(event.items[i], "base");
			convertNumeric(event.items[i], "min");
			convertNumeric(event.items[i], "max");
			convertNumericKeys && convertNumericKeys.forEach(key => convertNumeric(event.items[i], key));
		}

		if (event.initTopic) {
			if (topicData.has(event.initTopic))
				handleTopic(event.initTopic, event.items, true);
			awaitedSubInitTopics.delete(event.initTopic);
			if (awaitedSubInitTopics.size === 0 && dataReadyHandler)
				dataReadyHandler();
		}
		else {
			// Combine all items of the same topic and call the handler once
			const topicItems = new Map();
			for (let i = 0; i < event.items.length; i++) {
				let item = event.items[i];
				let items = topicItems.get(item.topic);
				if (!items) {
					items = [item];
					topicItems.set(item.topic, items);
				}
				else {
					items.push(item);
				}
			}
			topicItems.forEach((value, key) => {
				if (topicData.has(key))
					handleTopic(key, value, false);
			});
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

	function handleTopic(topic, publishItems, isInit) {
		const topicEntry = topicData.get(topic);
		let changed = false;
		let updatedTimes;

		// Add published values to the shared data array
		if (topicEntry.singleValue) {
			// Only keep the latest relevant value and replace the existing array entry
			if (isInit) {
				// New and sorted: use the last array entry
				topicEntry.values = publishItems.slice(-1);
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
				publishItems.forEach(pi => {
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
				topicEntry.values = publishItems;
				changed = true;
			}
			else {
				if (!topicEntry.values)
					topicEntry.values = [];
				updatedTimes = new Set();
				// Only store values that lie in a loadedTime span
				// TODO: keep additionalCount items! or don't discard anything here but rely on pruning
				// TODO: clarify the meaning of loadedTime: last subscribed range or including continuous updates? consider live view (unaligned/aligned plots) and historic view
				//       -> loaded time range = intended to subscribe, minus pruned data outside current data sources time range
				let publishItemsInLoadedTime = publishItems.filter(pi => {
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
				//integratePublishItems(topicEntry.values, publishItemsInLoadedTime);   // disabled for now, see comments above
				integratePublishItems(topicEntry.values, publishItems);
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

		//debug("topic:", topic, "topicEntry.dataSources:", topicEntry.dataSources);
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
				dataObject[dataValueKey] = pi ? pi[source.valueKey ?? "value"] : undefined;
				dataObject[dataValueObjectKey] = pi;
			}
			if (source.update && !isPaused)
				source.update(updatedTimes);
		});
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

	function integratePublishItems(values, publishItems) {
		for (let pi of publishItems) {
			const count = values.length;
			if (count === 0 || values[count - 1].time.getTime() <= pi.time.getTime()) {
				// Append/update latest item
				if (count > 0 &&
					values[count - 1].severity === 4 /* Missing - TODO: severity is Katmai-specific */ &&
					pi.severity === 0 /* Unset */ &&
					pi.delete === "delete") {
					// The Missing item (at the end) has been reverted, remove it
					values.length = count - 1;
				}
				else if (count > 0 && values[count - 1].time.getTime() === pi.time.getTime()) {
					// Replace latest item
					// This happens a lot when multiple items use the same values array
					// but are each updated with the same values from the same subscription.
					values[count - 1] = pi;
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
					if (values[start].severity === 4 /* Missing */ &&
						pi.severity === 0 /* Unset */ &&
						pi.delete === "delete") {
						// The Missing item has been reverted, remove it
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
		let start, end, addStart = 0, addEnd = 0;
		for (let source of topicData.get(topic).dataSources) {
			if (source.getTimeRange) {
				const range = source.getTimeRange();
				if (range[0] && (!start || range[0] < start))
					start = range[0];
				if (range[1] && (!end || range[1] > end))
					end = range[1];
			}
			if (source.startCount > addStart)
				addStart = source.startCount;
			if (source.endCount > addEnd)
				addEnd = source.endCount;
		}
		return [start, end, addStart, addEnd];
	}

	function convertNumeric(item, key) {
		if (typeof item[key] === "string" &&
			item[key].match(/^-?[0-9]*(?:\.[0-9]+)?$/)) {
			const num = Number(item[key]);
			if (!isNaN(num))
				item[key] = num;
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
			if (response.data.time && typeof response.data.diff === "number") {
				let offset = Math.round(response.data.diff);
				if (debugLog) console.debug("System time offset:", offset, "ms");
				dashboard.setSystemTimeOffset(offset);

				// Store the current time offset so that it can be considered immediately on the
				// next page load to subscribe to the correct data. For this, we assume that the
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
			if (error.data && error.data.statusErrorMessage)
				error = error.data.statusErrorMessage;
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
