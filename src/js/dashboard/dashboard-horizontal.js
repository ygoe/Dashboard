const itemType = "horizontal";

let horizontalDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: true,

	// Gets the minimum width of the layout item.
	getLayoutMinWidth: (item, forType, dashboard) => {
		if (!item.items)
			return 0;
		let minWidths = item.items
			.filter(i => !i.hidden)
			.map(i => dashboard.getLayoutMinWidth(i, itemType))
			.filter(w => w !== undefined);
		if (item[forType + ":minWidth"])
			minWidths.push(item[forType + ":minWidth"]);
		if (minWidths.length > 0)
			return Math.max(...minWidths);
	},

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition.
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		// Create copy of options object
		const newOptions = Object.assign({}, options, item.overrideOptions);

		item.items && item.items.forEach(i => i._parent = item);

		let usedItems = 0;
		let compareValue = a => typeof a === "number" ? a : Number.MAX_SAFE_INTEGER;
		const visibleItems = item.items ? item.items.filter(i => !i.hidden) : [];
		let sortedItems = visibleItems.concat().sort((a, b) => compareValue(a[itemType + ":rowPriority"]) - compareValue(b[itemType + ":rowPriority"]));

		// Create outer border
		let padding = 0;
		let innerContainer = document.createElement("div");
		innerContainer.classList.add("horizontal-item-inner");
		const background = GraphicTools.selectColor(item.background, "b", !!options.dark);
		if (background) {
			container.style.backgroundColor = background;
			item._effectiveBackground = GraphicTools.blendColor(item._parent._effectiveBackground, background);
		}
		else {
			item._effectiveBackground = item._parent._effectiveBackground;
		}
		const textColor = GraphicTools.getTextColor(item._effectiveBackground);
		if (item.title) {
			const titleBox = document.createElement("div");
			titleBox.classList.add("title-box");
			titleBox.textContent = item.title;
			titleBox.style.color = textColor;
			if (textColor === "white")
				titleBox.style.backgroundColor = "rgb(255, 255, 255, 0.15)";
			else
				titleBox.style.backgroundColor = "rgb(0, 0, 0, 0.08)";
			titleBox.style.padding = "4px 8px";
			titleBox.style.fontSize = (item.fontSize || 1) + "rem";
			titleBox.style.fontWeight = item.fontWeight || "700";
			container.appendChild(titleBox);
		}
		if (item.background || item.title) {
			if (item.border) {
				container.style.border = "1px solid";
				if (textColor === "white")
					container.style.borderColor = "rgb(255, 255, 255, 0.3)";
				else
					container.style.borderColor = "rgb(0, 0, 0, 0.2)";
				if (!(options.printing || options.printPreview))
					container.style.boxShadow = "0px 2px 5px rgb(0, 0, 0, 0.1)";
			}

			innerContainer.style.padding = newOptions.itemSpacing + "px";
			padding = newOptions.itemSpacing;
		}
		container.appendChild(innerContainer);

		let firstRow = true;
		let betweenItemSpacing = newOptions.betweenItemSpacing ?? newOptions.itemSpacing;
		do {
			// Create a new row
			let row = document.createElement("div");
			row.classList.add("horizontal-item-row");
			row.style.position = "relative";
			if (!firstRow)
				row.style.marginTop = betweenItemSpacing + "px";
			innerContainer.appendChild(row);

			let maxWidth = innerContainer.offsetWidth - 2 * padding;
			let firstItem = usedItems;
			let secondPass = false;
			do {
				// Select as many items as fit on a row
				let totalMinWidth = (sortedItems.length - 1) * betweenItemSpacing;
				for (let i = firstItem; i < sortedItems.length; i++) {
					let child = sortedItems[i];
					child._layoutWidth = -1;
					child._minWidth = dashboard.getLayoutMinWidth(child, itemType) || 0;
					if (i === firstItem || totalMinWidth + child._minWidth <= maxWidth) {
						usedItems = i + 1;
						totalMinWidth += child._minWidth;
					}
					else
						break;
				}

				// In the second pass (no group fits in the row), ignore no-break instructions
				if (secondPass) break;
				secondPass = true;

				// Deselect items again that must not be broken from their subsequent element
				if (usedItems < sortedItems.length) {
					while (usedItems > firstItem && sortedItems[usedItems][itemType + ":noBreak"]) {
						usedItems--;
					}
				}
			}
			while (usedItems === firstItem);

			// Collect items of the row
			let rowItems = [];
			for (let child of visibleItems) {
				let index = sortedItems.indexOf(child);
				if (index >= firstItem && index < usedItems)
					rowItems.push(child);
			}

			// Collect data of selected items
			let totalMinWidth = (rowItems.length - 1) * betweenItemSpacing;
			let totalWeight = 0;
			for (let child of rowItems) {
				let childWeight = child[itemType + ":weight"];
				if (childWeight === undefined || childWeight === null)
					childWeight = 1;
				totalWeight += childWeight;
				totalMinWidth += child._minWidth;
			}

			// Spread selected items over the row
			let freeWidth = maxWidth - totalMinWidth;
			// Arrange items with maxWidth first because they can leave more space for unconstrained
			// items (which may come earlier in the row)
			const rowItemsMaxWidthFirst = rowItems
				.concat()
				.sort((a, b) => !!b[itemType + ":maxWidth"] - !!a[itemType + ":maxWidth"]);
			for (let child of rowItemsMaxWidthFirst) {
				let childWeight = child[itemType + ":weight"];
				if (childWeight === undefined || childWeight === null)
					childWeight = 1;
				let addWidth = totalWeight > 0 ?
					Math.round(freeWidth * childWeight / totalWeight) :
					Math.round(freeWidth / rowItems.length);   // All children have weight 0, assume weight 1 for all
				child._layoutWidth = child._minWidth + addWidth;
				let childMaxWidth = child[itemType + ":maxWidth"];
				if (childMaxWidth && child._layoutWidth > childMaxWidth) {
					addWidth -= child._layoutWidth - childMaxWidth;
					child._layoutWidth = childMaxWidth;
				}
				totalWeight -= childWeight;
				freeWidth -= addWidth;
			}

			// Create row elements and set row height
			let maxRowHeight = 0;
			let itemX = 0;
			let gapElement;
			let prevGapChild;
			const gapElements = [];
			for (let child of rowItems) {
				let gapOffset = 0;
				if (prevGapChild)
					gapOffset = betweenItemSpacing / 2;
				gapElement = document.createElement("div");
				gapElement.classList.add("dashboard-drop-gap");
				gapElement.style.position = "absolute";
				gapElement.style.top = "0px";
				gapElement.style.left = (itemX - gapOffset) + "px";
				row.appendChild(gapElement);
				gapElements.push(gapElement);
				dashboard.addDropGap({
					element: gapElement,
					parentItem: item,
					orientation: "vertical",
					prevItem: prevGapChild,
					nextItem: child
				});
				prevGapChild = child;

				const childIsLayout = dashboard.isLayoutType(child.type);

				let node, isNewNode = false;
				if (child._node && !childIsLayout) {
					node = child._node;
					dashboard.resetElementLayout(node);
				}
				else {
					node = document.createElement("div");
					isNewNode = true;
				}
				node.classList.add("horizontal-item-child");
				node.style.position = "absolute";
				node.style.top = "0px";
				node.style.left = itemX + "px";
				node.style.width = child._layoutWidth + "px";
				let childViewHeight = child[itemType + ":viewHeight"];
				if (childViewHeight === undefined && child.type !== "horizontal" && child.type !== "vertical")
					childViewHeight = 20;
				if (childViewHeight !== undefined)
					node.style.height = Math.round(childViewHeight / 100 * dashboard.viewportHeight) + "px";
				else
					node.style.height = "";
				let minHeight;
				if (child[itemType + ":minHeight"] !== undefined) {
					minHeight = child[itemType + ":minHeight"];
				}
				else if (child.type === "placeholder") {
					minHeight = 100;
				}
				else {
					const plugin = dashboard.getPlugin(child.type);
					if (plugin && plugin.itemMinSize)
						minHeight = plugin.itemMinSize[1];
				}
				if (minHeight !== undefined)
					node.style.minHeight = minHeight + "px";
				else
					node.style.minHeight = "";
				if (child[itemType + ":maxHeight"])
					node.style.maxHeight = child[itemType + ":maxHeight"] + "px";
				else
					node.style.maxHeight = "";
				row.appendChild(node);
				node.dashboardItem = child;
				child._node = node;
				child._singleInRow = rowItems.length === 1;

				if (isNewNode) {
					dashboard.addItem(node, child, newOptions);
				}
				else {
					child._setOptions && child._setOptions(newOptions);
					child._resize && child._resize();
				}

				itemX += child._layoutWidth + betweenItemSpacing;
				if (node.offsetHeight > maxRowHeight)
					maxRowHeight = node.offsetHeight;
			}
			if (prevGapChild) {
				gapElement = document.createElement("div");
				gapElement.classList.add("dashboard-drop-gap");
				gapElement.style.position = "absolute";
				gapElement.style.top = "0px";
				gapElement.style.left = (itemX - betweenItemSpacing) + "px";
				row.appendChild(gapElement);
				gapElements.push(gapElement);
				dashboard.addDropGap({
					element: gapElement,
					parentItem: item,
					orientation: "vertical",
					prevItem: prevGapChild
				});
			}
			for (let node of row.children) {
				let wasResized = node.offsetHeight < maxRowHeight;
				node.style.height = maxRowHeight + "px";
				if (wasResized) {
					//console.log("Resized", node);
					// TODO: A vertical layout may not care if its height was increased (maybe only when it fills its items to its full height)
					node.dashboardItem && node.dashboardItem._resize && node.dashboardItem._resize();
				}
			}
			row.style.height = maxRowHeight + "px";
			gapElements.forEach(g => g.style.height = maxRowHeight + "px");
			firstRow = false;
		}
		while (usedItems < sortedItems.length);

		item._setOptions = newOptions => {
			options = newOptions;
		};
		item._resize = () => {
			for (let row of innerContainer.children) {
				for (let childNode of row.children) {
					childNode.dashboardItem?._resize?.();
				}
			}
		};
		item._releaseItems = () => {
			if (item.items) {
				for (let child of item.items) {
					child._releaseItems?.();
				}
			}
		};
		item._remove = () => {
			for (let row of innerContainer.children) {
				for (let childNode of row.children) {
					childNode.dashboardItem?._remove?.();
				}
			}
		};
		item._redraw = recursive => {
			if (recursive) {
				for (let row of innerContainer.children) {
					for (let childNode of row.children) {
						childNode.dashboardItem?._redraw?.(recursive);
					}
				}
			}
			return false;   // Request additional dashboard relayout
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	}
};

Dashboard.addPlugin(horizontalDashboardPlugin);
