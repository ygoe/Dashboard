const itemType = "text";

let textDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: false,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - content: The text to display. Whitespace is preserved.
	// - fontSize: The value font size relative to the body font. Default: 1.
	// - href: The URL to link to.
	// - hrefDashboard: The URL to link to.
	// - openNewTab: Indicates whether the link opens in a new tab/window. (Only with "href" or "hrefDashboard" key)
	// - alignment: The horizontal text alignment (left/center/right). Default: "center".
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.style.overflow = "hidden";

		const createItem = () => {
			const background = dashboard.setItemBackground(container, item, options);

			let box = document.createElement("div");
			box.style.position = "absolute";
			box.style.top = "0";
			box.style.left = "0";
			box.style.right = "0";
			box.style.bottom = "0";
			box.style.display = "flex";
			box.style.alignItems = "center";
			if (item.verticalAlignment === "top")
				box.style.alignItems = "flex-start";
			if (item.verticalAlignment === "bottom")
				box.style.alignItems = "flex-end";
			if (item.color)
				box.style.color = GraphicTools.selectColor(item.color, "f", options.dark);
			else
				box.style.color = GraphicTools.getTextColor(item._effectiveBackground);
			container.appendChild(box);

			dashboard.initItem(item);

			let newContainer = box;

			let href = item.href;
			if (!href && item.hrefDashboard && dashboard.getDashboardUrlProvider())
				href = dashboard.getDashboardUrlProvider()(item.hrefDashboard);
			if (href) {
				newContainer.style.alignItems = "stretch";
				let a = document.createElement("a");
				a.classList.add("text-link");
				a.style.display = "block";
				a.style.width = "100%";
				a.style.display = "flex";
				a.style.alignItems = "center";
				a.setAttribute("href", href);
				if (item.openNewTab)
					a.setAttribute("target", "_blank");
				newContainer.appendChild(a);
				newContainer = a;
				dashboard.addLinkIcon(container, getComputedStyle(a).color, item, options);
			}

			let node = document.createElement("span");
			node.classList.add("text-content");
			if (background)
				node.style.padding = "4px 6px";
			node.style.display = "block";
			node.style.width = "100%";
			node.style.textAlign = item.alignment || "center";
			node.style.whiteSpace = "pre-wrap";
			node.style.fontSize = (item.fontSize || 1) + "rem";
			node.style.lineHeight = "130%";
			//node.textContent = item.content;
			node.innerHTML = GraphicTools.formatText(item.content, false, options.dark);
			newContainer.appendChild(node);
		};
		createItem();

		const recreate = () => {
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			createItem();
		};

		item._setOptions = newOptions => {
			options = newOptions;
			recreate();
		};
		item._redraw = () => {
			recreate();
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	},

	// The minimum width and height of new items.
	itemMinSize: [100, 25]
};

Dashboard.addPlugin(textDashboardPlugin);
