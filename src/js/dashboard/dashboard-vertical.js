const itemType = "vertical";

let verticalDashboardPlugin = {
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
			.map(i => dashboard.getLayoutMinWidth(i, forType))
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
		let newOptions = Object.assign({}, options, item.overrideOptions);

		item.items && item.items.forEach(i => i._parent = item);

		let rootWidth;
		if (item._isRootLayout) {
			rootWidth = container.offsetWidth;
			item._node = container;
		}

		let padding = 0;
		let originalContainer = container;
		if (item._isRootLayout) {
			item._effectiveBackground = GraphicTools.getElementBackgroundColor(container);
		}
		else {
			// Create outer border
			let innerContainer = document.createElement("div");
			innerContainer.classList.add("vertical-item-inner");
			let background = GraphicTools.selectColor(item.background, "b", !!options.dark);
			if (background) {
				container.style.backgroundColor = background;
				item._effectiveBackground = GraphicTools.blendColor(item._parent._effectiveBackground, background);
			}
			else {
				item._effectiveBackground = item._parent._effectiveBackground;
			}
			let textColor = GraphicTools.getTextColor(item._effectiveBackground);
			if (item.title) {
				let titleBox = document.createElement("div");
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
					container.style.marginBottom = newOptions.itemSpacing + "px";
				}

				innerContainer.style.padding = newOptions.itemSpacing + "px";
				padding = newOptions.itemSpacing;
			}
			container.appendChild(innerContainer);
			container = innerContainer;
		}

		let printLayout = item._isRootLayout && (options.printing || options.printPreview);
		let printPage;   // Current page container
		let printPageTop;   // Vertical position where the current page starts
		let printPageNo = 0;   // Current page number, starting at 1
		const safetyMargin = 1;
		let headerHeight = 0;
		let footerHeight = 0;
		let getElementTop = elem => {
			let top = 0;
			do {
				if (!isNaN(elem.offsetTop))
					top += elem.offsetTop;
			}
			while (elem = elem.offsetParent);
			return top;
		};
		let createNewPage = childNode => {
			// Create new page
			printPageNo++;
			//console.log("createNewPage: pageNo:", printPageNo);
			printPage = document.createElement("div");
			printPage.classList.add("dashboard-page");
			printPage.style.breakInside = "avoid";
			printPage.style.position = "relative";
			container.appendChild(printPage);

			// Add page header
			if (printPageNo === 1)
				printPage.innerHTML = options.firstPageHeader || options.pageHeader || "";
			else
				printPage.innerHTML = options.pageHeader || "";
			headerHeight = printPage.offsetHeight;

			// After measuring the page header height, set remaining layout styles
			printPage.style.padding = options.pagePadding + "px";
			if (options.printPreview && printPageNo > 1)
				printPage.style.marginTop = (40 * options.scaleFactor) + "px";

			// Move provided child node into that page (it's still before that page)
			printPage.appendChild(childNode);

			// Measure the page vertical position and expand its height to fill the printed page
			let top = getElementTop(printPage);
			printPageTop = top;
			//console.log("printPageNo:", printPageNo, "printPageTop:", printPageTop);
			printPage.style.height = (dashboard.viewportHeight - safetyMargin + 2 * options.pagePadding) + "px";
			//console.log("page height:", dashboard.viewportHeight, "-", safetyMargin, "=", printPage.style.height);

			// Apply scaling
			if (options.scaleFactor !== 1) {
				printPage.style.transform = "scale(" + options.scaleFactor + ")";
				printPage.style.transformOrigin = "top left";
				printPage.style.marginBottom = (-printPage.offsetHeight * (1 - options.scaleFactor)) + "px";
			}

			if (options.dashboardWidth) {
				printPage.style.width = (options.dashboardWidth + 2 * options.pagePadding) + "px";
				switch (options.dashboardAlign) {
					case "right":
						printPage.style.marginLeft = (container.offsetWidth - (printPage.offsetWidth * options.scaleFactor)) + "px";
						break;
					case "center":
						// Can't use 'margin-left/right: auto' and 'transform-origin: top center'
						// because it wouldn't center if the unscaled page is wider than the
						// available space in the document. So explicit alignment is necessary with
						// values calculated from the available width and scaled page width. This
						// needs to be updated when the window size changes, even though the pages'
						// content is unaffected by a window size change.
						printPage.style.marginLeft = ((container.offsetWidth - (printPage.offsetWidth * options.scaleFactor)) / 2) + "px";
						break;
					default:
						break;
				}
			}

			// Add page footer
			let footer = document.createElement("div");
			footer.style.position = "absolute";
			footer.style.bottom = options.pagePadding + "px";
			footer.style.left = options.pagePadding + "px";
			footer.style.right = options.pagePadding + "px";
			footer.style.zIndex = "100";
			footer.style.fontSize = "0.8em";

			let footerHtml = options.pageFooter || "";
			if (options.pageFooterRight)
				footerHtml = "<span style='float: right;'>" + options.pageFooterRight + "</span>" +
					footerHtml;
			let lang;
			if (document.documentElement.lang)
				lang = document.documentElement.lang;
			let time;
			try {
				time = new Date().toLocaleString(lang);
			}
			catch {
				// Probably an invalid language value
				time = new Date().toLocaleString();
			}
			footerHtml = footerHtml
				.replace(/\{PAGENO\}/g, printPageNo)
				.replace(/\{PAGECOUNT\}/g, "<span class='dashboard-footer-page-count'></span>")
				.replace(/\{TIME\}/g, time);
			footer.innerHTML = footerHtml;

			printPage.appendChild(footer);

			// Include top padding in footerHeight for the calculation of available height for content
			footerHeight = footer.offsetHeight + 20;
			//console.log("headerHeight:", headerHeight, "footerHeight:", footerHeight);
		};

		let childNodes = [];
		// Returns the child items that are still in this layout. Their nodes may be inside of
		// additional elements, for print pages or scaling, so container.children is not sufficient.
		let getChildItems = () => childNodes
			.filter(node => container.contains(node))
			.map(node => node.dashboardItem);

		let firstChild = true;
		let gapElement;
		let prevGapChild;
		for (let child of item.items || []) {
			if (child.hidden)
				continue;

			let gapOffset = 0;
			if (!firstChild)
				gapOffset = (newOptions.betweenItemSpacing ?? newOptions.itemSpacing) / 2;
			gapElement = document.createElement("div");
			gapElement.classList.add("dashboard-drop-gap");
			gapElement.style.top = gapOffset + "px";
			container.appendChild(gapElement);
			dashboard.addDropGap({
				element: gapElement,
				parentItem: item,
				orientation: "horizontal",
				prevItem: prevGapChild,
				nextItem: child
			});
			prevGapChild = child;

			let childIsLayout = dashboard.isLayoutType(child.type);

			let node, isNewNode = false;
			if (child._node && !childIsLayout) {
				node = child._node;
				dashboard.resetElementLayout(node);
			}
			else {
				node = document.createElement("div");
				isNewNode = true;
			}
			node.classList.add("vertical-item-child");
			node.style.position = "relative";
			if (!firstChild)
				node.style.marginTop = (newOptions.betweenItemSpacing ?? newOptions.itemSpacing) + "px";
			else
				node.style.marginTop = "";
			if (item._isRootLayout && options.dashboardWidth)
				node.style.width = options.dashboardWidth + "px";   // item padding is always 0 here
			else
				node.style.width = (container.offsetWidth - 2 * padding) + "px";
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
				let plugin = dashboard.getPlugin(child.type);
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
			container.appendChild(node);
			node.dashboardItem = child;
			child._node = node;
			child._singleInRow = true;
			childNodes.push(node);

			if (isNewNode) {
				dashboard.addItem(node, child, newOptions);
			}
			else {
				child._setOptions && child._setOptions(newOptions);
				child._resize && child._resize();
			}

			if (printLayout) {
				//console.log("item title:", child.title);
				if (!printPage) {
					// Create first print page container
					createNewPage(node);
				}
				// Move the new child element into the current print page container
				printPage.appendChild(node);
				let pageAvailHeight = dashboard.viewportHeight - headerHeight - footerHeight - safetyMargin;
				if (node.offsetHeight > pageAvailHeight) {
					// The element doesn't fit alone on a page
					// Shrink it to fit the available page content height
					node.style.height = pageAvailHeight + "px";
					child._resize && child._resize();
				}
				// Measure the child element's position on the page
				let bottom = getElementTop(node) + node.offsetHeight;
				let currentPageHeight = bottom - printPageTop;
				//console.log("bottom:", bottom, "currentPageHeight:", currentPageHeight, "limit:", dashboard.viewportHeight, "-", footerHeight, "-", safetyMargin, "=", pageAvailHeight);
				if (currentPageHeight > pageAvailHeight) {
					// New child element exceeds the current page
					if (printPage.childNodes.length > 1) {
						// This is not the first element on the page, break to a new page
						// Create a new page container and move the child to that
						createNewPage(node);
						node.style.marginTop = "0";
						// Expand all children of the previous page to fill their page height
						// TODO: manipulate content items with the 'grow' property (similar to flex-box)
					}
				}
			}

			firstChild = false;
		}

		if (prevGapChild) {
			gapElement = document.createElement("div");
			gapElement.classList.add("dashboard-drop-gap");
			container.appendChild(gapElement);
			dashboard.addDropGap({
				element: gapElement,
				parentItem: item,
				orientation: "horizontal",
				prevItem: prevGapChild
			});
		}

		if (printLayout) {
			for (let elem of document.getElementsByClassName("dashboard-footer-page-count")) {
				elem.innerHTML = printPageNo + "";
			}
		}

		let scaleFactor = options.scaleFactor;
		if (item._isRootLayout && !printLayout && options.dashboardWidth && options.autoScale) {
			scaleFactor = Math.min(rootWidth / options.dashboardWidth, 1);
		}
		if (item._isRootLayout && scaleFactor !== 1) {
			// Set scale factor for non-printing mode
			if (!printLayout) {
				// Move all child elements into a sub container to scale
				let subContainer = document.createElement("div");
				while (container.firstChild) {
					subContainer.appendChild(container.firstChild);
				}
				container.appendChild(subContainer);
				subContainer.style.transform = "scale(" + scaleFactor + ")";
				subContainer.style.transformOrigin = "top left";
				subContainer.style.marginBottom = (-subContainer.offsetHeight * (1 - scaleFactor)) + "px";
			}

			// Apply scaling correction bottom margin
			let div = document.createElement("div");
			div.style.height = "0";
			div.innerHTML = "&nbsp;";
			container.appendChild(div);
		}

		item._setOptions = newOptions => {
			options = newOptions;
		};
		item._resize = () => {
			for (let child of getChildItems()) {
				child._resize?.();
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
			for (let child of getChildItems()) {
				child._remove?.();
			}
		};
		item._redraw = recursive => {
			if (recursive) {
				for (let child of getChildItems()) {
					child._redraw?.(recursive);
				}
			}
			return false;   // Request additional dashboard relayout
		};
		dashboard.addDefaultEditModeBehavior(item, originalContainer);
	}
};

Dashboard.addPlugin(verticalDashboardPlugin);
