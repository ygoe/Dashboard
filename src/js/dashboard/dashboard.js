// Publish functions
window.Dashboard = Dashboard;

let dashboardPlugins = {};

// Creates a new dashboard layout inside the container.
//
// container: The HTML element. TODO: Must be child of a <div class="dashboard-container"> element
// rootLayout: The root layout item, always a vertical layout (type specification not required).
// options: Object with the following keys:
// - itemSpacing: The padding inside layouts that have a background or title, in pixels. Default: 8.
// - betweenItemSpacing: The space between items in a layout in pixels. Default: 12.
// - defaultItemBackground: The background for content items where none was defined.
// - dark: Uses the dark theme for the dashboard. Default: false. Must be connected with the page's dark theme use explicitly.
// - dashboardWidth: Sets the override width of the dashboard in pixels. Used for layout preview, ignored for print mode. Default: unset.
// - landscapeOrientation: Sets the print page orientation to landscape instead of portrait. Default: false.
// - printPreview: Enables print preview mode. Default: false.
// - pagePadding: Adds a padding in pixels around each dashboard page. Used for print preview. Default: 0.
// - dashboardAlign: The horizontal alignment of the print preview pages ("left", "center", "right"). Default: "left".
// - scaleFactor: Scales the dashboard to fit a larger layout on the screen. Used for layout/print preview. Default: 1.
// - autoScale: Scales the dashboard to fit the window width when the dashboard width is fixed. Used for layout preview. Default: false.
// - currentTimeOverride: If set, overrides the current time for all items and disables automatic time updates. Must be a Date object.
// - pageHeader: The HTML content to put at the top of each printed page.
// - firstPageHeader: The HTML content to put at the top of the first printed page instead of the printedPage value.
// - pageFooter: The HTML content to put at the bottom of each printed page. May contain these placeholders:
//   - {PAGENO}: The current page number.
//   - {PAGECOUNT}: The total page count.
//   - {TIME}: The current print date and time in local format.
// - pageFooterRight: The HTML content to put right-aligned at the bottom of each printed page. May contain the same placeholders as pageFooter.
// - initItemCallback: A function that is called for each newly created content item. Parameters:
//   - item: The item that is created. Its HTML node can be accessed as item._node.
// - dashboardUrlProvider: A function to provide the URL of a linked dashboard. Parameters:
//   - hrefDashboard: The linked dashboard (e.g. ID).
//
// Each dashboard item is an object with the following standard keys:
// - type: The type name of the element.
// - hidden: Hides the item from the layout. Default: false.
// - title: The title to display above the element's content.
//     If unset, no border is drawn for layout elements.
//     A single space (" ") can be used as a placeholder for vertical alignment with other items on the same row, if any.
// - background: The background colour of the element.
// - _effectiveBackground: This is set to the visible background colour of the element, considering transparency and parent backgrounds.
// - _node: This is set to the HTML node that represents this element.
// - _resize: This is set to a function to call when the layout size has changed.
// - _redraw: This is set to a function to call when the element should be completely redrawn immediately.
// - _update: This is set to a function to call when the data has changed and the element should be redrawn quickly to reflect the new data.
// - _remove: This is set to a function that completely removes the item from the document.
// - _setEditMode: This is set to a function that tells the item when the dashboard edit mode changes.
// - _releaseItems: This is set to a function that releases all child items in case special actions need to be taken for that.
// - _onDrag: This is set to a function that lets layout items define their own behaviour when dragging items over them.
// - _preventDrag: This is set to true while the item must not be dragged, e.g. when it uses other interactions on its own.
// - _initItemProperties: This is set to a function that initialises an item that was added to a parent that defines this function.
// - _setSystemTimeOffset: This is set to a function that notifies the item of a new system time offset.
// - _setSourceIdResolver: This is set to a function that notifies the item of the sourceId resolver for translating data source IDs into display texts.
// Additional keys for all layout types:
// - items: Array of child elements for a layout. Each child is an object with the keys described in this list.
// - overrideOptions: An object that contains keys that override the current options for this sublayout and all children.
// - pageOptions: An object that contains keys that specify properties of the web page.
// Each item type defines additional item keys.
//
// All object keys starting with "_" are generated automatically and not intended to be stored with the persistent layout definition.
function Dashboard(container, rootLayout, options) {
	// Allow calling without "new" keyword
	if (!(this instanceof Dashboard))
		return new Dashboard(container, rootLayout);


	// ==================== Private fields ====================

	let instance = this;
	let rootOptions;
	let relayoutOnResizeTimeout;
	let cssPageStyle;
	let highlightedItems = [];
	let selectedItems = [];
	let dropGaps = [];
	let hitTestRegions = [];
	const minDragDistance = 4;
	let isPointerDown = false;
	let pointerDownPosition;
	let isDragging = false;
	let draggedItems, dragSelected;
	let insertionMarker;
	let dropTarget, dropPosition;
	let refreshAfterFontsLoaded = false;
	let fontsLoaded = false;
	let relayoutHandlers = [];
	let updateDataHandler;
	let systemTimeOffset = 0;
	let sourceIdResolver;


	// ==================== Object methods ====================

	// Gets all visible content items in the dashboard layout. The result is a flat array and does
	// not contain any layout items.
	this.getVisibleContentItems = () => getVisibleContentItems(rootLayout);

	// Gets the current dashboard options including default values, without considering the options
	// that are overridden by any layout.
	this.getBaseOptions = getBaseOptions;

	// Gets the padding of a chart or symbol item if its padding option is unset.
	this.getDefaultItemPadding = getDefaultItemPadding;

	// Gets the value of a dashboard option that applies to an item if it does not override the
	// option itself. It comes from the closest parent layout that overrides it, or from the
	// dashboard options.
	this.getInheritedOption = getInheritedOption;

	// Sets new options. If unset, the current options are applied again, which also considers changed
	// options in the root layout.
	this.setOptions = newOptions => {
		applyOptions(newOptions);
	};

	// Gets a value indicating whether the used fonts are loaded. If no fonts are configured, this
	// always returns false.
	this.fontsLoaded = () => fontsLoaded;

	// Updates the complete layout for the current view size and optionally redraws all items to
	// fully apply new visual options (e.g. dark theme).
	this.relayout = redraw => {
		updateViewportHeight();

		// Cancel an ongoing drag operation
		isPointerDown = false;
		draggedItems = dropTarget = dropPosition = undefined;
		clearInsertionMarker();

		// Fix the current dashboard height and clear all elements
		let origHeight = container.style.height;
		container.style.height = container.offsetHeight + "px";
		container.replaceChildren();

		// Recreate all layout elements, reuse all content items and resize them
		rootLayout._releaseItems?.();
		dropGaps.length = 0;
		let initialWidth = container.offsetWidth;
		addItem(container, rootLayout, rootOptions, "vertical");
		if (redraw)
			rootLayout._redraw(true);
		prepareDropGaps();
		prepareHitTestRegions();

		// Reset height after the elements are back again
		container.style.height = origHeight;

		relayoutHandlers.forEach(h => h());

		if (container.offsetWidth < initialWidth) {
			// container width reduced (because of scrollbar), relayout with fixed width
			let initialStyleWidth = container.style.width;
			container.style.width = container.offsetWidth + "px";
			instance.relayout();
			container.style.width = initialStyleWidth;
		}
	};

	// Adds a handler function that is called when the dashboard is relayouted.
	this.addRelayoutHandler = handler => {
		if (!relayoutHandlers.includes(handler))
			relayoutHandlers.push(handler);
	};

	// Removes a handler function that is called when the dashboard is relayouted.
	this.removeRelayoutHandler = handler => {
		let index = relayoutHandlers.indexOf(handler);
		if (index !== -1)
			relayoutHandlers.splice(index, 1);
	};

	// Updates the data sources used by the dashboard items. This can add missing or changed data
	// subscriptions without redrawing all items.
	this.updateData = async () => {
		if (updateDataHandler)
			await updateDataHandler();
	};

	// Sets the callback function to update the data sources.
	this.setUpdateDataHandler = handler => {
		updateDataHandler = handler;
	};

	// Completely removes the layout and all elements from the container.
	this.remove = () => {
		window.removeEventListener("resize", onWindowResize);
		window.removeEventListener("beforeprint", onWindowBeforePrint);
		window.removeEventListener("afterprint", onWindowAfterPrint);

		rootLayout._remove?.();
		while (container.firstChild) {
			container.removeChild(container.lastChild);
		}
		highlightedItems = [];
		selectedItems = [];
	};

	// Gets the root layout item.
	this.getRootLayout = () => rootLayout;

	// Sets the root layout item. Items of the previous layout may be reused in the new one, all
	// others are removed.
	this.setRootLayout = newRootLayout => {
		rootLayout._releaseItems?.();
		removeUnusedItems(rootLayout, newRootLayout);
		rootLayout = newRootLayout;
		rootLayout._isRootLayout = true;
		rootLayout._parent = null;
		this.relayout();
	};

	// Gets a dashboard plugin.
	this.getPlugin = type => dashboardPlugins[type];

	// Adds a new dashboard item to a container element.
	this.addItem = addItem;

	// Prepares an item for removal from the layout. The item is removed from all internal state.
	// This must be called when an item is permanently removed from any part of the layout.
	this.forgetItem = item => {
		instance.highlightItem(item, false);
		instance.selectItem(item, false);
	};

	// Gets a value indicating whether an item type is a layout type.
	this.isLayoutType = isLayoutType;

	// Gets the SVG element source code that displays the icon of an item type.
	this.getTypeIcon = getTypeIcon;

	// Gets the background of an item or the default background for content items.
	this.getItemBackground = getItemBackground;

	// Sets the background and effective background of a content item or the default background for
	// content items and returns the set color.
	this.setItemBackground = setItemBackground;

	// Gets the URL that an item links to, or undefined if it has no link or a script URL.
	this.getItemUrl = getItemUrl;

	// Adds a standard link icon element to an item container.
	this.addLinkIcon = addLinkIcon;

	// Adds a standard title element to an item container.
	this.addTitle = addTitle;

	// Updates the visibility of a placeholder title.
	this.updateTitle = updateTitle;

	// Flashes the update indicator in the title element of an item.
	this.flashUpdateIndicator = flashUpdateIndicator;

	// Initializes an item and loads its data.
	this.initItem = item => {
		rootOptions.initItemCallback?.(item);
	};

	// Gets the minimum width of an item for a layout of the specified type.
	this.getLayoutMinWidth = function (item, forType) {
		let plugin = dashboardPlugins[item.type];
		if (plugin && typeof plugin.getLayoutMinWidth === "function") {
			return plugin.getLayoutMinWidth(item, forType, instance);
		}
		let minWidth = item[forType + ":minWidth"];
		if (minWidth === undefined && item.type === "placeholder") {
			minWidth = 100;
		}
		if (minWidth === undefined) {
			let plugin = this.getPlugin(item.type);
			if (plugin?.itemMinSize)
				minWidth = plugin.itemMinSize[0];
		}
		return minWidth;
	};

	// Sets the edit mode of the dashboard. It is used by the editor to change the interaction
	// behaviour of the items.
	this.setEditMode = editMode => {
		container.classList.toggle("edit-mode", editMode);
		let setEditMode = item => {
			item._setEditMode?.(editMode);
			item.items?.forEach(i => setEditMode(i));
		};
		setEditMode(rootLayout);
	};

	// Extends an item's edit-mode change handler to add event listeners during edit mode.
	// This lets the item handle pointer events for hovering, selection and drag&drop.
	this.addDefaultEditModeBehavior = function (item, itemContainer) {
		let prevHandler = item._setEditMode;
		item._setEditMode = editMode => {
			prevHandler && prevHandler(editMode);
			if (editMode) {
				let hoverHandler = e => {
					if (e.type === "pointerleave") {
						isPointerDown = false;
						draggedItems = dropTarget = dropPosition = undefined;
						itemContainer.style.cursor = "";
						itemContainer.style.touchAction = "";
					}
					this.onHoverItem && this.onHoverItem(item, e.type === "pointerenter");
				};
				let pointerHandler = e => {
					if (e.type === "pointerdown") {
						e.stopPropagation();   // Don't trigger this event for parent items/elements also
						if (!item._preventDrag) {
							isDragging = false;
							isPointerDown = true;
							pointerDownPosition = [e.clientX, e.clientY];
						}
					}
					if (e.type === "pointerup") {
						if (isPointerDown && isDragging && dropTarget) {
							this.onDropItems && this.onDropItems(draggedItems, dragSelected, dropTarget, dropPosition);
						}
						isPointerDown = false;
						draggedItems = undefined;
						itemContainer.style.cursor = "";
						itemContainer.style.touchAction = "";
						clearInsertionMarker();
					}
					if (e.type === "pointermove") {
						if (isPointerDown) {
							if (!isDragging) {
								if (e.pointerType === "touch") {
									// Only allow horizontal movement to start dragging and stop page scrolling
									if (Math.abs(e.clientX - pointerDownPosition[0]) >= minDragDistance * 2 &&
										Math.abs(e.clientY - pointerDownPosition[1]) < minDragDistance) {
										isDragging = true;
										itemContainer.style.touchAction = "none";
									}
								}
								else {
									let distance = Math.sqrt(Math.pow(e.clientX - pointerDownPosition[0], 2) + Math.pow(e.clientY - pointerDownPosition[1], 2));
									if (distance >= minDragDistance) {
										isDragging = true;
									}
								}

								if (isDragging) {
									itemContainer.setPointerCapture(e.pointerId);
									itemContainer.style.cursor = "grabbing";

									// If clicking on a selected item, drag all selected items,
									// otherwise only the item that was clicked on
									dragSelected = selectedItems.includes(item);
									if (dragSelected)
										draggedItems = selectedItems.concat();
									else
										draggedItems = [item];
								}
							}
							if (isDragging) {
								updateInsertionMarker(e.clientX, e.clientY + window.scrollY);

								if (dropTarget) {
									// Make sure we're not offering to move any items into their own children.
									// For this, see if any of the ancestors of the target is being dragged.
									let parent = dropTarget;
									do {
										if (draggedItems.includes(parent)) {
											// This item cannot be used as target
											clearInsertionMarker();
											break;
										}
										parent = parent._parent;
									}
									while (parent);
								}
								itemContainer.style.cursor = dropTarget ? "grabbing" : "not-allowed";
							}
						}
					}
				};
				let clickHandler = e => {
					if (isDragging)
						return;   // Not a click but a completed drag

					e.stopPropagation();
					this.onClickItem && this.onClickItem(item, e);
				};

				if (!itemContainer._unsetEditMode) {
					itemContainer.addEventListener("pointerenter", hoverHandler);
					itemContainer.addEventListener("pointerleave", hoverHandler);
					itemContainer.addEventListener("pointerdown", pointerHandler);
					itemContainer.addEventListener("pointerup", pointerHandler);
					itemContainer.addEventListener("pointermove", pointerHandler);
					itemContainer.addEventListener("click", clickHandler);
					itemContainer._unsetEditMode = () => {
						itemContainer.removeEventListener("pointerenter", hoverHandler);
						itemContainer.removeEventListener("pointerleave", hoverHandler);
						itemContainer.removeEventListener("pointerdown", pointerHandler);
						itemContainer.removeEventListener("pointerup", pointerHandler);
						itemContainer.removeEventListener("pointermove", pointerHandler);
						itemContainer.removeEventListener("click", clickHandler);
						delete itemContainer._unsetEditMode;
					};
				}
			}
			else {
				itemContainer._unsetEditMode?.();
			}
		};

		// Re-apply currently active edit mode after relayout (caused by property change from editor)
		if (container.classList.contains("edit-mode"))
			item._setEditMode(true);
	};

	// Sets the highlighting state of an item. This can be used for hovering items in the editor.
	this.highlightItem = (item, highlight) => {
		if (highlight) {
			if (!highlightedItems.includes(item))
				highlightedItems.push(item);
		}
		else {
			let index = highlightedItems.indexOf(item);
			if (index !== -1)
				highlightedItems.splice(index, 1);
		}
		updateHighlightSelect(item);
		if (highlight) {
			highlightedItems.forEach(i => updateHighlightSelect(i));
		}
		else {
			setTimeout(() => {
				highlightedItems.forEach(i => updateHighlightSelect(i));
			}, 200);
		}
	};

	// Clears the highlighting state of all items.
	this.clearHighlight = () => {
		let oldHighlightedItems = highlightedItems.concat();
		highlightedItems.length = 0;
		oldHighlightedItems.forEach(i => updateHighlightSelect(i));
	};

	// Sets the selection state of an item. This is linked to the tree selection in the editor, but
	// independent from it. The dashboard's selection state must be updated when an item is
	// selected, deselected or removed in the editor.
	this.selectItem = (item, select) => {
		if (select) {
			if (!selectedItems.includes(item))
				selectedItems.push(item);

			// Scroll dashboard item into the middle of the viewport if it's not completely inside
			if (item._node) {
				let scrollParent = getScrollParent(container);
				let pos = getElementVerticalPosition(item._node, scrollParent);
				let viewportPos = pos - scrollParent.scrollTop;
				if (viewportPos < 0 || viewportPos + item._node.offsetHeight > scrollParent.clientHeight) {
					let top = pos - scrollParent.clientHeight / 2 + item._node.offsetHeight / 2;
					scrollParent.scrollTo({ top: top, behavior: "smooth" });
				}
			}
		}
		else {
			let index = selectedItems.indexOf(item);
			if (index !== -1)
				selectedItems.splice(index, 1);
		}
		updateHighlightSelect(item);
	};

	// Clears the selection state of all items.
	this.clearSelection = () => {
		let oldSelectedItems = selectedItems.concat();
		selectedItems.length = 0;
		oldSelectedItems.forEach(i => updateHighlightSelect(i));
	};

	// Resets all layout-related element styles. This is necessary to clear any position or size
	// styles when reusing an item element in a different layout.
	this.resetElementLayout = element => {
		["position", "top", "left", "width", "height", "minHeight", "maxHeight", "margin", "transform"]
			.forEach(k => element.style[k] = "");
	};

	// Adds a drop gap before/between/after items where items can be dragged to in edit mode.
	this.addDropGap = gap => {
		dropGaps.push(gap);
	};

	// Sets the difference of the system time to the server-synchronized time, in milliseconds.
	// All current-time-sensitive items are notified and updated immediately.
	this.setSystemTimeOffset = offset => {
		systemTimeOffset = checkNumber(offset, 0);
		getVisibleContentItems(rootLayout).forEach(itemInfo =>
			itemInfo.item._setSystemTimeOffset && itemInfo.item._setSystemTimeOffset(systemTimeOffset));
	};

	// Gets the difference of the system time to the server-synchronized time, in milliseconds.
	this.getSystemTimeOffset = () => systemTimeOffset;

	// resolver(sourceId, series, item) returns a data source display text; nullish keeps the sourceId
	this.setSourceIdResolver = resolver => {
		sourceIdResolver = resolver;
		getVisibleContentItems(rootLayout).forEach(itemInfo =>
			itemInfo.item._setSourceIdResolver && itemInfo.item._setSourceIdResolver(resolver));
	};

	this.getSourceIdResolver = () => sourceIdResolver;

	// Gets the current server-synchronised time, as Date instance.
	this.getCurrentTime = () => new Date(Date.now() - systemTimeOffset);

	// Gets the current time override for all items, if set.
	this.getCurrentTimeOverride = () => rootOptions.currentTimeOverride;

	// Gets the callback function to provide the URL of a linked dashboard.
	this.getDashboardUrlProvider = () => rootOptions.dashboardUrlProvider;

	// Gets the current dark theme option of the dashboard.
	this.isDark = () => rootOptions.dark;


	// ==================== Initialization ====================

	applyOptions(options);
	updateViewportHeight();

	//const printMql = window.matchMedia("print");
	//rootOptions.printing = printMql.matches;

	if (options.useFonts) {
		GraphicTools.awaitFontLoaded(options.useFonts, () => {
			if (refreshAfterFontsLoaded /*&& dashboard*/) {
				//console.log("Relayouting dashboard after loading fonts");
				instance.relayout();
			}
			// Run relayout still with fontsLoaded set to false to force a redraw of all items on resize
			fontsLoaded = true;
		});
	}

	rootLayout._isRootLayout = true;
	rootLayout._parent = null;
	container.replaceChildren();
	let initialWidth = container.offsetWidth;
	addItem(container, rootLayout, rootOptions, "vertical");
	prepareDropGaps();
	prepareHitTestRegions();
	if (container.offsetWidth < initialWidth) {
		// container width reduced (because of scrollbar), relayout with fixed width
		let initialStyleWidth = container.style.width;
		container.style.width = container.offsetWidth + "px";
		instance.relayout();
		container.style.width = initialStyleWidth;
	}

	refreshAfterFontsLoaded = true;

	// Adapt to window size changes
	window.addEventListener("resize", onWindowResize);

	function onWindowResize() {
		if (relayoutOnResizeTimeout)
			clearTimeout(relayoutOnResizeTimeout);
		if (rootOptions.printing || rootOptions.printPreview) {
			// Print mode uses fixed dimensions but viewport size is used for center/right-aligning of the pages
			//console.log("resize");
			instance.relayout();
		}
		else {
			relayoutOnResizeTimeout = setTimeout(() => {
				relayoutOnResizeTimeout = undefined;
				instance.relayout();
			}, 15);
		}
	}

	window.addEventListener("beforeprint", onWindowBeforePrint);
	window.addEventListener("afterprint", onWindowAfterPrint);

	function onWindowBeforePrint() {
		//console.log("beforeprint");
		rootOptions._printOptionsBackup = {
			dashboardWidth: rootOptions.dashboardWidth,
			printPreview: rootOptions.printPreview,
			pagePadding: rootOptions.pagePadding,
			dashboardAlign: rootOptions.dashboardAlign,
			scaleFactor: rootOptions.scaleFactor,
		};
		rootOptions.dashboardWidth = 0;
		rootOptions.printPreview = false;
		rootOptions.pagePadding = 0;
		rootOptions.dashboardAlign = "";
		rootOptions.scaleFactor = 1;
		rootOptions.printing = true;
		instance.relayout();
	}

	function onWindowAfterPrint() {
		//console.log("afterprint");
		for (let key in rootOptions._printOptionsBackup) {
			rootOptions[key] = rootOptions._printOptionsBackup[key];
		}
		delete rootOptions._printOptionsBackup;
		rootOptions.printing = false;
		instance.relayout();
	}


	// ==================== Private functions ====================

	// Returns a copy of the current options object with default values for unset options.
	function getBaseOptions() {
		return Object.assign({}, options, {
			itemSpacing: checkPositiveNumber(options.itemSpacing, 8),
			betweenItemSpacing: checkPositiveNumber(options.betweenItemSpacing, 12)
		});
	}

	// Returns the default padding of an item, which must match what the item plugins use.
	function getDefaultItemPadding(item) {
		let background = getItemBackground(item, {
			dark: rootOptions.dark,
			defaultItemBackground: getInheritedOption(item, "defaultItemBackground")
		});
		return background ? 6 : 0;
	}

	function getInheritedOption(item, key) {
		for (let parent = item._parent; parent; parent = parent._parent) {
			let value = parent.overrideOptions?.[key];
			if (value !== undefined)
				return value;
		}
		return getBaseOptions()[key];
	}

	function applyOptions(newOptions) {
		// Remember the options to apply them again when called without new options
		if (newOptions)
			options = newOptions;
		else
			newOptions = options;

		let baseOptions = getBaseOptions();
		rootOptions = Object.assign({}, baseOptions, rootLayout.overrideOptions);

		// Replace invalid values from the root layout
		rootOptions.itemSpacing =
			checkPositiveNumber(rootOptions.itemSpacing, baseOptions.itemSpacing);
		rootOptions.betweenItemSpacing =
			checkPositiveNumber(rootOptions.betweenItemSpacing, baseOptions.betweenItemSpacing);

		// Check global dashboard options (cannot be overridden by the layout)
		rootOptions.dashboardWidth = checkPositiveNumber(newOptions.dashboardWidth, 0);
		rootOptions.printPreview = !!newOptions.printPreview;
		rootOptions.pagePadding = checkPositiveNumber(newOptions.pagePadding, 0);
		rootOptions.dashboardAlign = newOptions.dashboardAlign;
		rootOptions.scaleFactor = checkPositiveNumber(newOptions.scaleFactor, 1);
		rootOptions.dark = !!newOptions.dark;

		// Print preview sometimes creates large elements due to scaling issues. At least prevent
		// the horizontal scrollbar to appear which causes other page elements to jump around.
		if (rootOptions.printPreview)
			document.documentElement.style.overflowX = "hidden";
		else
			document.documentElement.style.overflowX = "";
	}

	function updateViewportHeight() {
		if (rootOptions.printing || rootOptions.printPreview) {
			if (!cssPageStyle) {
				cssPageStyle = document.createElement("style");
				document.head.appendChild(cssPageStyle);
			}
			cssPageStyle.innerHTML = "@page { size: A4 " + (rootOptions.landscapeOrientation ? "landscape" : "portrait") + "; margin: 1cm; }";

			let pageHeightCm = rootOptions.landscapeOrientation ? 21 : 29.7;
			let pageWidthCm = rootOptions.landscapeOrientation ? 29.7 : 21;
			const pagePaddingCm = 1;
			const dpi = 96;   // CSS constant, do not change
			instance.viewportHeight = (pageHeightCm - 2 * pagePaddingCm) / 2.54 * dpi;
			rootOptions.dashboardWidth = (pageWidthCm - 2 * pagePaddingCm) / 2.54 * dpi;
			return;
		}

		// window.innerHeight changes when the URL bar becomes (in)visible in mobile browsers
		// whereas the length 100svh does not.
		// So we determine that once and use it for our fixed layout calculations.
		let div = document.createElement("div");
		div.style.visibility = "hidden";
		div.style.marginTop = "-100svh";
		div.style.height = "100svh";
		document.body.appendChild(div);
		instance.viewportHeight = div.offsetHeight;
		div.remove();
	}

	// Gets all visible content items in the dashboard layout. The result is a flat array and does
	// not contain any layout items.
	function getVisibleContentItems(layout) {
		let items = [];
		if (layout.items) {
			for (let item of layout.items) {
				if (!item.hidden) {
					if (isLayoutType(item.type))
						Array.prototype.push.apply(items, getVisibleContentItems(item));
					else
						items.push({
							item: item,
							parent: layout,
							node: item._node
						});
				}
			}
		}
		return items;
	}

	// Removes all items of a layout that are not used in another layout anymore.
	//
	// oldLayout: The layout item whose items are to be removed.
	// newLayout: The layout item that replaces it. Items that also appear here are kept alive.
	//
	// A caller may reuse items of the current layout in the new one, so an item may only be removed
	// after making sure that it is gone for good.
	function removeUnusedItems(oldLayout, newLayout) {
		let keptItems = new Set();
		let collectItems = item => {
			keptItems.add(item);
			item.items?.forEach(collectItems);
		};
		collectItems(newLayout);

		// The _remove function of a layout item removes its child items as well, so it must not be
		// called anywhere above a kept item. Those layouts stay, only their unused parts are removed.
		let containsKeptItem = item => keptItems.has(item) || !!item.items?.some(containsKeptItem);
		let removeItem = item => {
			if (containsKeptItem(item))
				item.items?.forEach(removeItem);
			else
				item._remove?.();
		};
		removeItem(oldLayout);
	}

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition.
	// options: The current dashboard options.
	// overrideType: If set, an item of this type is added, regardless any specification in the item itself. Used for the root layout.
	function addItem(container, item, options, overrideType) {
		let type = overrideType ? overrideType : item.type;
		let plugin = dashboardPlugins[type];
		if (plugin) {
			plugin.addItem(container, item, options, instance);
		}
		else if (type === "placeholder") {
			addPlaceholder(container, item, options);
		}
		else {
			console.error("Unknown dashboard item type:", type);
			addUnknown(container, item, options);
		}
		updateAccessibleName(item);
		updateHighlightSelect(item);
	}

	// Makes an item with a title a group with that name for assistive technology.
	function updateAccessibleName(item) {
		if (!item._node)
			return;
		let name = ((item.title ?? "") + "").replace(/\s+/g, " ").trim();
		if (name) {
			item._node.setAttribute("role", "group");
			item._node.setAttribute("aria-label", name);
		}
		else {
			item._node.removeAttribute("role");
			item._node.removeAttribute("aria-label");
		}
	}

	// Gets a value indicating whether an item type is a layout type.
	function isLayoutType(type) {
		let plugin = dashboardPlugins[type];
		if (plugin) {
			return !!plugin.isLayoutType;
		}
		return false;
	}

	// Gets the SVG element source code that displays the icon of an item type.
	function getTypeIcon(type) {
		let plugin = dashboardPlugins[type];
		if (plugin) {
			if (plugin.iconSVG) {
				return plugin.iconSVG;
			}
			else {
				console.error("Dashboard item type has no icon:", type);
				return '<svg viewBox="0 0 16 16"><rect x="0" y="0" width="16" height="16" fill="red"/></svg>';
			}
		}
		else if (type === "dashboard") {
			return '<svg viewBox="0 0 16 16"><rect x="0" y="0" width="16" height="16" fill="#fff" fill-opacity="0.5"/><rect x="6" y="1" width="9" height="9"/><rect x="6" y="11" width="9" height="4"/><rect x="1" y="1" width="4" height="4"/><rect x="1" y="6" width="4" height="4"/><rect x="1" y="11" width="4" height="4"/><path d="M7,7l2,-2l2,2l3,-3" style="fill:none;stroke:#fff;stroke-width:1.2px;"/><rect x="7" y="13" width="1" height="1.5" fill="#fff"/><rect x="9" y="12.5" width="1" height="2" fill="#fff"/><rect x="11" y="13.5" width="1" height="1" fill="#fff"/><rect x="13" y="11.5" width="1" height="3" fill="#fff"/></svg>';
		}
		else if (type === "placeholder") {
			return '<svg viewBox="0 0 16 16"><path d="M0,16l16,0l0,-16l-16,0l0,16Zm3,-3l10,0l0,-10l-10,0l0,10Z" style="fill:#fff;fill-opacity:0.5;fill-rule:evenodd;"/><path d="M1,13l0,2l2,0l0,-1l-1,0l0,-1l-1,0Zm6,1l-2,0l0,1l2,0l0,-1Zm6,1l2,0l0,-2l-1,0l0,1l-1,0l0,1Zm-2,-1l-2,0l0,1l2,0l0,-1Zm-9,-3l0,-2l-1,0l0,2l1,0Zm13,0l0,-2l-1,0l0,2l1,0Zm-13,-4l0,-2l-1,0l0,2l1,0Zm13,0l0,-2l-1,0l0,2l1,0Zm-12,-6l-2,0l0,2l1,0l0,-1l1,0l0,-1Zm12,2l0,-2l-2,0l0,1l1,0l0,1l1,0Zm-8,-2l-2,0l0,1l2,0l0,-1Zm4,0l-2,0l0,1l2,0l0,-1Z"/></svg>';
		}
		else {
			console.error("Unknown dashboard item type:", type);
			return '<svg viewBox="0 0 16 16"><rect x="0" y="0" width="16" height="16" fill="red"/></svg>';
		}
	}

	// Gets the background of an item or the default background for content items.
	//
	// item: The item definitions that includes the background.
	// options: The current dashboard options.
	function getItemBackground(item, options) {
		let background;
		if (item.background !== undefined)
			background = GraphicTools.selectColor(item.background, "b", !!options.dark);
		else
			background = GraphicTools.selectColor(options.defaultItemBackground, "b", !!options.dark);
		if (background === "none")
			background = "";
		return background;
	}

	// Sets the background and effective background of a content item or the default background for
	// content items and returns the set color.
	//
	// container: The HTML element of the item.
	// item: The item definition that includes the background.
	// options: The current dashboard options.
	function setItemBackground(container, item, options) {
		let background = getItemBackground(item, options);
		container.style.backgroundColor = background ? background : "";
		let parentBackground = item._parent._effectiveBackground;
		item._effectiveBackground = background ?
			GraphicTools.blendColor(parentBackground, background) :
			parentBackground;
		//console.log("item._effectiveBackground:", item._effectiveBackground, item.type, item.title);
		//if (item._parent)
		//	console.log("- item._parent._effectiveBackground:", item._parent._effectiveBackground, item._parent.type, item._parent.title);
		// Support Frontfire theme to select good colors, unless prevented by a parent layout
		if (!container.closest(".no-dark-class")) {
			let isDark = GraphicTools.getTextColor(item._effectiveBackground) === "white";
			container.classList.toggle("dark", isDark);
		}
		return background;
	}

	// Gets the URL that an item links to, or undefined if it has no link or a script URL.
	//
	// item: The item definition that includes the link.
	function getItemUrl(item) {
		let url = item.href;
		if (!url && item.hrefDashboard)
			url = rootOptions.dashboardUrlProvider?.(item.hrefDashboard);
		if (!url)
			return undefined;
		if (GraphicTools.isScriptURL(url)) {
			console.warn("Ignored script URL in dashboard item link:", url);
			return undefined;
		}
		return url;
	}

	// Adds a standard link icon element to an item container.
	//
	// container: The HTML element.
	// color: The link color.
	// item: The item definitions.
	// options: The current dashboard options.
	function addLinkIcon(container, color, item, options) {
		if (options.hideLinkIcons)
			return null;

		let icon = SVG.create("svg", container, null, {
			"width": "9px",
			"height": "9px",
			"class": "link-icon",
			"style": "float: right; margin: 4px;",
			"aria-hidden": "true"
		});
		SVG.create("path", icon, null, {
			"d": "M1,0.6H8.4V8 M0.5,8.5L8.4,0.6",
			"stroke": color,
			"stroke-width": "1.2px",
			"fill": "none"
		});
		return icon;
	}

	// Adds a standard title element to an item container.
	//
	// container: The HTML element.
	// item: The item definitions that includes the title.
	// options: The current dashboard options.
	function addTitle(container, item, options) {
		let titleElement = document.createElement("span");
		titleElement.style.display = "block";
		titleElement.style.whiteSpace = "pre-wrap";
		titleElement.style.fontWeight = "600";
		titleElement.textContent = item.title;
		container.appendChild(titleElement);

		if (item.updateIndicator) {
			let updateIndicator = document.createElement("span");
			updateIndicator.classList.add("update-indicator");
			updateIndicator.style.display = "block";
			updateIndicator.style.float = "right";
			updateIndicator.style.width = "10px";
			updateIndicator.style.height = "10px";
			updateIndicator.style.borderRadius = "5px";
			updateIndicator.style.background = "transparent";
			titleElement.appendChild(updateIndicator);
		}

		updateTitle(titleElement, item, options);
		return titleElement;
	}

	// Updates the visibility of a placeholder title and the accessible name of the item.
	//
	// titleElement: The title HTML element or its dummy replacement if no title was added.
	// item: The item definitions that includes the current layout state.
	// options: The current dashboard options.
	function updateTitle(titleElement, item, options) {
		updateAccessibleName(item);

		// Don't use space for a placeholder title if the item is the only one in its row
		// (placeholder titles can be used for vertical alignment with items next to it)
		if (titleElement.style) {
			// We have a real title element (not a dummy for a missing title)
			let isPlaceholderTitle = item.title && (item.title + "").trim().length === 0;
			if (isPlaceholderTitle && item._singleInRow) {
				titleElement.style.display = "none";
			}
			else {
				titleElement.style.display = "block";
			}

			let background = getItemBackground(item, options);
			let horizPadding = background ? 6 : 0;
			let topPadding = item.title && background ? 4 : 0;
			let bottomPadding = item.title ? 4 : 0;
			titleElement.style.padding = `${topPadding}px ${horizPadding}px ${bottomPadding}px`;
			if (titleElement.parentElement?.tagName.toLowerCase() !== "a")
				titleElement.style.color = GraphicTools.getTextColor(item._effectiveBackground);

			if (item.updateIndicator) {
				let updateIndicator = titleElement.getElementsByClassName("update-indicator")[0];
				if (updateIndicator) {
					// Indicator needs to regular top padding anyway, but it's not there yet without a title
					let noTitleTopPadding = item.title ? 0 : 4;
					updateIndicator.style.marginTop = (noTitleTopPadding + topPadding + 2) + "px";
				}
			}
		}
	}

	// Flashes the update indicator in the title element of an item.
	//
	// titleElement: The title HTML element.
	function flashUpdateIndicator(titleElement) {
		let updateIndicator = titleElement.getElementsByClassName("update-indicator")[0];
		if (updateIndicator) {
			updateIndicator.animate([
				{ background: titleElement.style.color },
				{ background: "transparent" }
			], {
				duration: 400,
				easing: "ease-out",
				fill: "forwards"
			});
		}
	}

	// Adds an item for an unknown type.
	//
	// container: The HTML element.
	// item: The item definitions that includes the title.
	// options: The current dashboard options.
	function addUnknown(container, item, options) {
		container.style.overflow = "hidden";
		let background = getItemBackground(item, options);
		if (background)
			container.style.background = background;
		let title = addTitle(container, item, options);
		let padding = background ? 6 : 0;

		let contentElement = document.createElement("span");
		contentElement.style.display = "block";
		contentElement.style.textAlign = "center";
		container.appendChild(contentElement);

		let textElement = document.createElement("span");
		textElement.style.border = "2px solid";
		textElement.style.padding = "0 0.5em";
		textElement.textContent = "?";
		textElement.title = "Unknown dashboard item type: " + item.type;
		contentElement.appendChild(textElement);

		item._resize = () => {
			let availHeight = container.offsetHeight - 2 * padding - title.offsetHeight;
			let fontSize = Math.min(availHeight / 2, 50);
			contentElement.style.fontSize = fontSize + "px";
			while (textElement.offsetWidth > container.offsetWidth - 2 * padding && fontSize > 10) {
				fontSize -= 1;
				contentElement.style.fontSize = fontSize + "px";
			}
			// textElement is taller than contentElement because of its padding and border,
			// apply that height to the contentElement to make it easier to center vertically.
			contentElement.style.lineHeight = textElement.offsetHeight + "px";
			contentElement.style.marginTop = (padding + availHeight / 2 - contentElement.offsetHeight / 2) + "px";
		};
		item._resize();
	}

	// Adds a placeholder item.
	//
	// container: The HTML element.
	// item: The item definitions that includes the title.
	// options: The current dashboard options.
	function addPlaceholder(container, item, options) {
		container.style.overflow = "hidden";

		let contentElement = document.createElement("div");
		contentElement.style.position = "absolute";
		contentElement.style.top = "0";
		contentElement.style.bottom = "0";
		contentElement.style.left = "0";
		contentElement.style.right = "0";
		contentElement.style.border = "1px dashed gray";
		container.appendChild(contentElement);

		item._setEditMode = editMode => {
			contentElement.style.display = editMode ? "" : "none";
		};
		item._resize = () => {
		};
		item._resize();
	}

	function updateHighlightSelect(item) {
		if (item._node) {
			//const highlighted = highlightedItems.includes(item);
			let highlighted = item === highlightedItems[highlightedItems.length - 1];
			let selected = selectedItems.includes(item);
			let color;
			if (highlighted && selected)
				color = "var(--dashboard-item-selected-hover)";
			else if (highlighted)
				color = "var(--dashboard-item-hover)";
			else if (selected)
				color = "var(--dashboard-item-selected)";

			if (color)
				item._node.style.outline = "4px solid " + color;
			else
				item._node.style.outline = "";
		}
	}

	function prepareDropGaps() {
		dropGaps.forEach(g => {
			g.level = 0;
			let parent = g.parentItem;
			while (parent) {
				g.level++;
				parent = parent._parent;
			}
		});
	}

	// Collects all dropGap and item rectangles for the hit test.
	function prepareHitTestRegions() {
		hitTestRegions.length = 0;
		dropGaps.forEach(g => {
			// The gap element has zero surface to not affect the layout.
			// Increase the area across the element's length to make it visible to hit testing.
			let rect = cloneRect(g.element.getBoundingClientRect());
			switch (g.orientation) {
				case "horizontal":
					rect.top -= 10;
					rect.bottom += 10;
					rect.height += 20;
					break;
				case "vertical":
					rect.left -= 10;
					rect.right += 10;
					rect.width += 20;
					break;
			}
			hitTestRegions.push({
				type: "dropGap",
				rect: rect,
				level: g.level,
				item: g
			});
		});
		let addItem = (item, level) => {
			if (item._node) {
				hitTestRegions.push({
					type: "item",
					rect: cloneRect(item._node.getBoundingClientRect()),
					level: level,
					item: item
				});
			}
			if (item.items)
				item.items.forEach(i => addItem(i, level + 1));
		};
		addItem(rootLayout, 1);

		// Convert viewport coordinates to document coordinates, assuming that only the window can scroll
		hitTestRegions.forEach(r => {
			r.rect.top += window.scrollY;
			r.rect.bottom += window.scrollY;
		});
	}

	// Finds the nearest drop gap and shows an insertion marker over it.
	//
	// x: The X coordinate of the pointer, relative to the document.
	// y: The Y coordinate of the pointer, relative to the document.
	function updateInsertionMarker(x, y) {
		// Select all rectangles under the pointer
		let hitResult = hitTestRegions.filter(r => rectContains(r.rect, x, y));
		// Sort dropGaps first, then items:
		// * When hovering a gap area, always take that
		// * When hovering overlapping gap areas, use the one that's highest in the hierarchy (has the least parents)
		// * When hovering a content item (no layout, not a gap), use the nearest directly adjacent gap (no grandparents)
		// * Layout items can define their own behaviour, implemented with item._onDrag
		hitResult.sort((a, b) => {
			let aTypeValue = hitTestTypeValue(a.type);
			let bTypeValue = hitTestTypeValue(b.type);
			if (aTypeValue !== bTypeValue)
				return aTypeValue - bTypeValue;
			if (a.type === "item")
				return b.level - a.level;   // Sort levels for items in descending order (more nested items first)
			else
				return a.level - b.level;   // Sort levels for gaps in ascending order (less nested gaps first)
		});
		// Use the first result
		if (hitResult[0]) {
			let hitItem, gap, insertRect;
			switch (hitResult[0].type) {
				case "dropGap":
					// Gaps have priority, place the insertion marker directly on the gap
					gap = hitResult[0];
					if (gap.item.nextItem) {
						dropTarget = gap.item.nextItem;
						dropPosition = "before";
					}
					else {
						dropTarget = gap.item.prevItem;
						dropPosition = "after";
					}
					break;
				case "item":
					hitItem = hitResult[0].item;
					if (hitItem.type === "placeholder") {
						// Replace placeholders
						gap = hitResult[0];
						dropTarget = hitItem;
						dropPosition = "replace";
					}
					else if (isLayoutType(hitItem.type)) {
						if (hitItem._onDrag) {
							insertRect = hitItem._onDrag(draggedItems, x, y);
							if (insertRect) {
								gap = hitResult[0];
								dropTarget = hitItem;
								dropPosition = "insert";
							}
						}
					}
					else {
						// Find the nearest gap before or after the item
						let dropGapBefore = hitTestRegions.find(r => r.type === "dropGap" && r.item.nextItem === hitItem);
						let dropGapAfter = hitTestRegions.find(r => r.type === "dropGap" && r.item.prevItem === hitItem);
						if (!dropGapBefore && !dropGapAfter) {
							clearInsertionMarker();
							return;   // Nowhere to drop
						}
						else if (!dropGapBefore) {
							gap = dropGapAfter;
							dropTarget = gap.item.prevItem;
							dropPosition = "after";
						}
						else if (!dropGapAfter) {
							gap = dropGapBefore;
							dropTarget = gap.item.nextItem;
							dropPosition = "before";
						}
						else {
							let middle;
							switch (dropGapBefore.item.orientation) {
								case "horizontal":
									let yBefore = (dropGapBefore.rect.top + dropGapBefore.rect.bottom) / 2;
									let yAfter = (dropGapAfter.rect.top + dropGapAfter.rect.bottom) / 2;
									middle = (yBefore + yAfter) / 2;
									if (y < middle) {
										gap = dropGapBefore;
										dropTarget = gap.item.nextItem;
										dropPosition = "before";
									}
									else {
										gap = dropGapAfter;
										dropTarget = gap.item.prevItem;
										dropPosition = "after";
									}
									break;
								case "vertical":
									let xBefore = (dropGapBefore.rect.left + dropGapBefore.rect.right) / 2;
									let xAfter = (dropGapAfter.rect.left + dropGapAfter.rect.right) / 2;
									middle = (xBefore + xAfter) / 2;
									if (x < middle) {
										gap = dropGapBefore;
										dropTarget = gap.item.nextItem;
										dropPosition = "before";
									}
									else {
										gap = dropGapAfter;
										dropTarget = gap.item.prevItem;
										dropPosition = "after";
									}
									break;
								default:
									clearInsertionMarker();
									return;   // Something went wrong
							}
						}
					}
					break;
				default:
					clearInsertionMarker();
					return;   // Something went wrong
			}

			if (gap) {
				if (!insertionMarker) {
					insertionMarker = document.createElement("div");
					insertionMarker.style.position = "absolute";
					insertionMarker.style.backgroundColor = "black";
					insertionMarker.style.pointerEvents = "none";
					document.body.appendChild(insertionMarker);
				}

				if (dropTarget.type === "placeholder") {
					// Replace the placeholder instead of inserting before/after it
					gap = hitTestRegions.find(r => r.type === "item" && r.item === dropTarget);
					dropPosition = "replace";
				}

				if (dropPosition === "replace") {
					// gap is really an item, but it has the same hit test rectangle data
					insertionMarker.style.top = gap.rect.top + "px";
					insertionMarker.style.height = gap.rect.height + "px";
					insertionMarker.style.left = gap.rect.left + "px";
					insertionMarker.style.width = gap.rect.width + "px";
					insertionMarker.style.opacity = "0.4";
					insertionMarker.style.borderRadius = "";
				}
				else if (dropPosition === "insert") {
					// gap is really an item, but it is ignored because the layout provides the position
					insertionMarker.style.top = insertRect.top + "px";
					insertionMarker.style.height = insertRect.height + "px";
					insertionMarker.style.left = insertRect.left + "px";
					insertionMarker.style.width = insertRect.width + "px";
					insertionMarker.style.opacity = insertRect.opacity || "";
					insertionMarker.style.borderRadius = insertRect.borderRadius || "";
				}
				else {
					insertionMarker.style.opacity = "";
					insertionMarker.style.borderRadius = "";
					switch (gap.item.orientation) {
						case "horizontal":
							insertionMarker.style.top = (gap.rect.top + gap.rect.bottom) / 2 - 1 + "px";
							insertionMarker.style.height = "2px";
							insertionMarker.style.left = gap.rect.left + "px";
							insertionMarker.style.width = gap.rect.width + "px";
							break;
						case "vertical":
							insertionMarker.style.left = (gap.rect.left + gap.rect.right) / 2 - 1 + "px";
							insertionMarker.style.width = "2px";
							insertionMarker.style.top = gap.rect.top + "px";
							insertionMarker.style.height = gap.rect.height + "px";
							break;
						default:
							clearInsertionMarker();
							return;   // Something went wrong
					}
				}
			}
			else {
				clearInsertionMarker();
			}
		}
		else {
			clearInsertionMarker();
		}
	}

	function clearInsertionMarker() {
		if (insertionMarker) {
			insertionMarker.remove();
			insertionMarker = undefined;
		}
		dropTarget = dropPosition = undefined;
	}

	function getElementVerticalPosition(itemElement, baseElement) {
		let pos = 0;
		do {
			pos += itemElement.offsetTop;
			itemElement = itemElement.offsetParent;
		}
		while (itemElement);
		itemElement = baseElement || container;
		do {
			pos -= itemElement.offsetTop;
			itemElement = itemElement.offsetParent;
		}
		while (itemElement);
		return pos;
	}

	// Source: https://stackoverflow.com/a/42543908
	function getScrollParent(element, includeHidden) {
		let style = getComputedStyle(element);
		let excludeStaticParent = style.position === "absolute";
		let overflowRegex = includeHidden ? /(auto|scroll|hidden)/ : /(auto|scroll)/;
		if (style.position === "fixed")
			return document.body;
		for (let parent = element; parent = parent.parentElement; ) {
			style = getComputedStyle(parent);
			if (excludeStaticParent && style.position === "static")
				continue;
			if (overflowRegex.test(style.overflow + style.overflowY + style.overflowX))
				return parent;
		}
		return document.body;
	}

	function hitTestTypeValue(type) {
		return type === "dropGap" ? 1 : type === "item" ? 2 : 3;
	}

	function isNumber(x) {
		return typeof x === "number" && !isNaN(x);
	}

	function checkNumber(x, defaultValue) {
		return isNumber(x) ? x : defaultValue;
	}

	function checkPositiveNumber(x, defaultValue) {
		return isNumber(x) && x > 0 ? x : defaultValue;
	}

	function rectContains(rect, x, y) {
		return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
	}

	function cloneRect(rect) {
		return {
			top: rect.top,
			bottom: rect.bottom,
			left: rect.left,
			right: rect.right,
			height: rect.height,
			width: rect.width
		};
	}
}

// Adds a plugin that provides item types for the dashboard. If the plugin already exists, its
// properties can be replaced or extended.
Dashboard.addPlugin = plugin => {
	if (plugin && typeof plugin.type === "string" && plugin.type.length > 0) {
		if (!(plugin.type in dashboardPlugins))
			dashboardPlugins[plugin.type] = plugin;
		else
			Object.assign(dashboardPlugins[plugin.type], plugin);
	}
};

// Creates a default item property value getter.
Dashboard.defaultPropertyGetter = function () {
	let path = Array.from(arguments);   // arguments needs full function
	let getter = item => {
		let val = item;
		for (let i = 0; i < path.length; i++) {
			if (!val)
				return undefined;
			val = val[path[i]];
		}
		return val;
	};
	getter.path = path.join(".");
	return getter;
};

// Creates a default item property value setter.
Dashboard.defaultPropertySetter = function () {
	let path = Array.from(arguments);   // arguments needs full function
	return (item, value) => {
		let obj = item;
		for (let i = 0; i < path.length - 1; i++) {
			let newObj = obj[path[i]];
			if (!newObj)
				newObj = obj[path[i]] = {};
			obj = newObj;
		}
		let lastPath = path[path.length - 1];
		if (value !== undefined)
			obj[lastPath] = value;
		else
			delete obj[lastPath];
	};
};

// Creates an item property getter that returns a negated boolean value.
Dashboard.negatingPropertyGetter = function () {
	let defaultGetter = Dashboard.defaultPropertyGetter.apply(null, arguments);
	let getter = item => {
		let value = defaultGetter(item);
		if (value !== undefined)
			value = !value;
		return value;
	};
	getter.path = "!" + defaultGetter.path;
	return getter;
};

// Creates an item property setter that sets a negated boolean value.
Dashboard.negatingPropertySetter = function () {
	let defaultSetter = Dashboard.defaultPropertySetter.apply(null, arguments);
	return (item, value) => {
		if (value !== undefined)
			value = !value;
		defaultSetter(item, value);
	};
};

// Returns the clean JSON definition of an item, including all child items, without any
// internal/temporary properties. This can be used to duplicate an item or store the entire
// dashboard layout in a database.
//
// This requires the property definitions of the editor plugins and throws an error without them.
Dashboard.cleanJSON = function (item, space) {
	let processItem = (item, type, subkey) => {
		if (!type)
			type = item.type;
		if (!type && item._isRootLayout)
			type = "vertical";
		let plugin = dashboardPlugins[type];
		if (!plugin)
			return;   // Unknown item plugin
		if (typeof plugin.getProperties !== "function") {
			throw new Error(
				`The dashboard item type "${type}" does not define its properties. ` +
				"Dashboard.cleanJSON requires the dashboard variant with the editor.");
		}
		let properties = plugin.getProperties(subkey);
		let cleanObj = {};
		// Iterate (and add) object keys in sorted order for a hopefully deterministic JSON result
		Object.keys(item).sort().forEach(key => {
			// Remove internal properties
			if (key.substring(0, 1) === "_" || typeof item[key] === "function")
				return;
			// Check for existing type properties
			if (key.includes(":")) {
				let parts = key.split(":");
				if (parts[0] === "options") {
					// Check for valid options
					if (!["itemSpacing", "defaultItemBackground"].includes(parts[1]))
						return;
				}
				else if (parts[0] === "page") {
					// Check for valid options
					if (!["background"].includes(parts[1]))
						return;
				}
				else {
					// Check for valid layout properties
					let layoutPlugin = dashboardPlugins[parts[0]];
					if (!layoutPlugin || !layoutPlugin.isLayoutType || !layoutPlugin.getChildProperties)
						return;   // Unknown layout plugin
					let layoutProperties = layoutPlugin.getChildProperties();
					let prop = layoutProperties.filter(p => p.key === key)[0];
					if (!prop)
						return;   // Unknown layout property
					let foundInParents = false;
					let parent = item._parent;
					while (parent) {
						let parentType = parent.type;
						if (!parentType && parent._isRootLayout)
							parentType = "vertical";
						if (parentType === parts[0]) {
							foundInParents = true;
							break;
						}
						if (!prop.recursive)
							break;   // Non-recursive property not in direct parent layout
						parent = parent._parent;
					}
					if (!foundInParents)
						return;   // No matching parent(s) found
				}
			}
			else if (key === "items") {
				if (!plugin.isLayoutType)
					return;   // Invalid place for child items
				// Recurse into subobjects
				cleanObj.items = [];
				item.items.forEach(child => {
					child = processItem(child);
					if (child)
						cleanObj.items.push(child);
				});
				return;   // Handled
			}
			else if (!subkey && (key === "type" || key === "hidden" || key === "background")) {
				// OK
			}
			else if (!subkey && plugin.isLayoutType && key === "overrideOptions") {
				// OK
			}
			else if (!subkey && plugin.isLayoutType && key === "pageOptions") {
				// OK
			}
			else if (!subkey && key === "options" && item.options) {
				// Common component subkey
				cleanObj.options = processItem(item.options, type, subkey);
				return;   // Handled
			}
			else {
				let prop = properties.filter(p => p.key === key)[0];
				if (!prop)
					return;   // Unknown property
				if (Array.isArray(item[key])) {
					cleanObj[key] = [];
					item[key].forEach(entry => {
						entry = processItem(entry, type, subkey ? subkey + "." + key : key);
						if (entry)
							cleanObj[key].push(entry);
					});
					return;   // Handled
				}
			}

			// Accept property
			cleanObj[key] = item[key];
		});
		return cleanObj;
	};

	return JSON.stringify(processItem(item), null, space);
};
