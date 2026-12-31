const itemType = "image";

let imageDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: false,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - href: The URL to link to.
	// - openNewTab: Indicates whether the link opens in a new tab/window. (Only with "href" key)
	// - src: The source URL of the default image to display if no map or value was set.
	// - map: The value to image map. Array of objects with the following keys:
	//   - min: The lowest value to map.
	//   - max: The highest value to map.
	//   - src: The source URL of the image to display.
	// - sourceId: The data source, e.g. topic.
	// - valueKey: The name of the property in the data object that contains the value. Default: "value".
	// - _value: The value to display.
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.style.overflow = "hidden";

		let title, imageElement, imageContentElement;

		let createItem = () => {
			let newContainer = container;
			let href = dashboard.getItemUrl(item);
			if (href) {
				container.style.display = "flex";
				container.style.flexDirection = "column";
				container.style.alignItems = "stretch";
				let a = document.createElement("a");
				a.classList.add("value-link");
				a.setAttribute("href", href);
				if (item.openNewTab)
					a.setAttribute("target", "_blank");
				container.appendChild(a);
				newContainer = a;
				dashboard.addLinkIcon(newContainer, getComputedStyle(a).color, item, options);
			}
			let background = dashboard.setItemBackground(container, item, options);
			title = dashboard.addTitle(newContainer, item, options);
			let padding = background ? 6 : 0;

			dashboard.initItem(item);

			imageElement = document.createElement("span");
			imageElement.classList.add("image-content");
			imageElement.style.display = "block";
			imageElement.style.display = "flex";
			imageElement.style.alignItems = "stretch";
			if (background)
				imageElement.style.padding = "4px 6px";
			newContainer.appendChild(imageElement);

			imageContentElement = document.createElement("span");
			imageContentElement.style.display = "block";
			imageContentElement.style.width = "100%";
			imageContentElement.style.backgroundPosition = "center";
			imageContentElement.style.backgroundRepeat = "no-repeat";
			imageContentElement.style.backgroundSize = "contain";
			imageElement.appendChild(imageContentElement);
		};
		createItem();

		let setImage = value => {
			let src;
			if (item.map && value !== undefined && value !== null) {
				for (let range of item.map) {
					if ((range.min === undefined || value >= range.min) &&
						(range.max === undefined || value <= range.max)) {
						src = range.src;
						// Let later ranges overwrite this
					}
				}
			}
			if (!src && item.src)
				src = item.src;

			if (src)
				imageContentElement.style.backgroundImage = 'url("' + src.trim().replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '")';
			else
				imageContentElement.style.backgroundImage = "";

			SVG.setAccessibleName(
				imageContentElement,
				item.map?.length > 0 ? GraphicTools.getValueLabel(value) : ((item.title ?? "") + "").trim());
		};
		setImage(item._value);

		item._setOptions = newOptions => {
			options = newOptions;
		};
		item._resize = initial => {
			dashboard.updateTitle(title, item, options);
			imageElement.style.height = (container.offsetHeight - title.offsetHeight) + "px";
		};
		item._resize(true);
		item._update = () => {
			setImage(item._value);
		};
		item._redraw = () => {
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			createItem();
			setImage(item._value);
			item._resize(true);
		};
		item._clearData = () => {
			item._value = undefined;
			item._update();
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	},

	// Gets the configured data sources for the item.
	getDataSources: item => {
		let dataSources = [];
		if (!item.hidden && item.sourceId) {
			let dataSource = item._dataSource;
			if (!dataSource)
				dataSource = item._dataSource = {
					getDataObject: () => item,
					useValueArray: false,
					update: item._update
				};
			dataSource.sourceId = item.sourceId;
			dataSource.startCount = 1;
			dataSource.valueKey = item.valueKey;
			dataSources.push(dataSource);
		}
		return dataSources;
	},

	// The minimum width and height of new items.
	itemMinSize: [100, 100]
};

Dashboard.addPlugin(imageDashboardPlugin);
