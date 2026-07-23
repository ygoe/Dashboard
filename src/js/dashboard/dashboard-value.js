const itemType = "value";

let valueDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: false,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - href: The URL to link to.
	// - hrefDashboard: The dashboard to link to.
	// - openNewTab: Indicates whether the link opens in a new tab/window. (Only with "href" or "hrefDashboard" key)
	// - updateIndicator: Activates the update indicator that flashes each time a value is set.
	// - values: Array with the individual value items to display, each an object with the following keys:
	//   - unit: The unit of the value. Default: "".
	//   - factor: A factor to multiply the value with before displaying. Default: 1.
	//   - decimals: The number of decimals to show for numeric values. Positive for fixed, negative for automatic decimals. Default: 0.
	//   - timeFormat: The time format to use for Date values.
	//   - fontSize: The value font size relative to the body font. Default: 2.
	//   - color: The value text color.
	//   - negativeColor: The value text color for negative values.
	//   - description: The value's description. Whitespace is preserved.
	//   - descriptionPosition: If "before", the description is displayed before the value, otherwise after it.
	//   - map: The value to text map. Array of objects with the following keys:
	//     - min: The lowest value to map.
	//     - max: The highest value to map.
	//     - text: The text to display.
	//   - sourceId: The data source, e.g. topic.
	//   - valueKey: The name of the property in the data object that contains the value. Default: "value".
	//   - _value: The value to display.
	//   - _formatter: A function that is called for each displayed value and returns formatting data for that value. Parameters:
	//     - value: The current value object.
	//     The returned objects may contain the following keys:
	//     - background: The background color of the cell. Any value supported by the SVG attribute <rect background>.
	//     - backgroundOpacity: The opacity of the background of the cell. Value between 0 and 1, defaults to 1.
	//     - color: The color of the text. Any value supported by the SVG attribute <text fill>.
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.style.overflow = "hidden";

		let title;
		let padding;
		const valueElements = [];
		const valueValueElements = [];

		const setValue = (el, val) => {
			// Convert numeric string to number (only basic format)
			let value = val._value;
			if (typeof value === "string" &&
				value.match(/^-?[0-9]*(?:\.[0-9]+)?$/)) {
				const num = Number(value);
				if (!isNaN(num))
					value = num;
			}

			let color = val.color;
			if (typeof value === "number") {
				if (Number.isFinite(val.factor))
					value *= val.factor;
				if (val.map?.length > 0) {
					let text = "";
					for (let range of val.map) {
						if ((range.min === undefined || value >= range.min) &&
							(range.max === undefined || value <= range.max)) {
							text = range.text;
							// Let later ranges overwrite this
						}
					}
					el.textContent = text;
				}
				else {
					el.textContent = GraphicTools.formatNumber(value, val.decimals || 0);
					if (val.negativeColor && value < 0)
						color = val.negativeColor;
				}
			}
			else if (value instanceof Date) {
				if (val.timeFormat) {
					// Cache the TimeFormat instance for better performance
					if (val.timeFormat !== val._timeFormatCopy) {
						delete val._timeFormat;
						delete val._timeFormatCopy;
					}
					if (!val._timeFormat) {
						val._timeFormat = new TimeFormat(val.timeFormat);
						val._timeFormatCopy = val.timeFormat;
					}
					let tf = val._timeFormat;
					const dateStr = tf(value);
					if (dateStr === "")
						el.innerHTML = "&nbsp;";
					else
						el.textContent = dateStr;
				}
				else {
					el.textContent = value.toLocaleString();
				}
			}
			else if (value === "")
				el.innerHTML = "&nbsp;";
			else if (value !== undefined && value !== null)
				el.textContent = value + "";
			else if (val.sourceId)
				el.textContent = "–";
			else
				el.innerHTML = "&nbsp;";   // Keep empty if no source is set

			if (color && el.parentNode)
				el.parentNode.parentNode.parentNode.style.color = GraphicTools.selectColor(color, "f", options.dark);

			if (typeof item._formatter === "function") {
				let format = item._formatter(val);
				let node = el.parentNode?.parentNode?.parentNode;
				if (node) {
					node.style.background = GraphicTools.selectColor(format?.background ?? "", "b", options.dark);
				}
			}
			let node = el.parentNode?.parentNode?.parentNode;
			if (node) {
				//node.style.background = "rgb(255, 128, 0, 0.5)";   // TODO: provide options for styling and conditional styling (with value ranges)
			}

			if (item.updateIndicator)
				dashboard.flashUpdateIndicator(title);
		};

		const updateFontSize = (el, size) => {
			el.parentNode.style.fontSize = size + "rem";
			let resized = false;
			let weight = size >= 4 ? 200 : size >= 2 ? 300 : 400;
			while (el.parentNode.offsetWidth > container.offsetWidth - 2 * padding && size > 0.5) {
				size -= 0.1;
				resized = true;
				el.parentNode.style.fontSize = size + "rem";
			}
			if (resized) {
				// Don't immediately use another font weight if scaled down just a bit
				const newWeight = size >= 3.4 ? 200 : size >= 1.7 ? 300 : 400;
				// But never use a thinner font than for the normal size
				weight = Math.max(weight, newWeight);
			}
			el.parentNode.style.fontWeight = weight;
		};

		const createItem = () => {
			let newContainer = container;

			let href = item.href;
			if (!href && item.hrefDashboard && dashboard.getDashboardUrlProvider())
				href = dashboard.getDashboardUrlProvider()(item.hrefDashboard);
			if (href) {
				container.style.display = "flex";
				container.style.flexDirection = "column";
				container.style.alignItems = "stretch";
				let a = document.createElement("a");
				a.classList.add("value-link");
				a.setAttribute("href", href);
				if (item.openNewTab)
					a.setAttribute("target", "_blank");
				a.style.flexGrow = "1";   // fill entire container height
				container.appendChild(a);
				newContainer = a;
				dashboard.addLinkIcon(newContainer, getComputedStyle(a).color, item, options);
				// TODO: Consider dark theme color change
			}
			const background = dashboard.setItemBackground(container, item, options);
			title = dashboard.addTitle(newContainer, item, options);
			padding = background ? 6 : 0;

			dashboard.initItem(item);

			valueElements.length = 0;
			valueValueElements.length = 0;
			for (let value of item.values || []) {
				const valueElement = document.createElement("span");
				valueElement.classList.add("value-content");
				valueElement.style.display = "block";
				if (background)
					valueElement.style.padding = "4px 6px";
				if (value.color)
					valueElement.style.color = GraphicTools.selectColor(value.color, "f", options.dark);
				else
					valueElement.style.color = GraphicTools.getTextColor(item._effectiveBackground);
				valueElement.style.textAlign = "center";
				newContainer.appendChild(valueElement);
				valueElements.push(valueElement);

				let size = value.fontSize || 2;
				const valueContentElement = document.createElement("span");
				valueContentElement.style.display = "block";
				valueContentElement.style.paddingBottom = "0.3em";
				valueElement.appendChild(valueContentElement);

				const valueContentInnerElement = document.createElement("span");
				valueContentInnerElement.style.whiteSpace = "nowrap";
				valueContentInnerElement.style.fontSize = size + "rem";
				// Keep line-height unaffected by automatic text size adjustment to avoid layout
				// changes when the text is scaled down to fit the width
				valueContentInnerElement.style.lineHeight = (size * 1.2) + "rem";
				valueContentElement.appendChild(valueContentInnerElement);

				const valueValueElement = document.createElement("span");
				setValue(valueValueElement, value);
				valueContentInnerElement.appendChild(valueValueElement);
				valueValueElements.push(valueValueElement);

				if (value.unit) {
					const unitElement = document.createElement("span");
					unitElement.style.marginLeft = "0.3em";
					unitElement.style.fontSize = "0.75em";
					unitElement.textContent = value.unit;
					valueContentInnerElement.appendChild(unitElement);
				}
				// Fix the element's height no matter how the font size is adjusted to fit the text to the width
				//valueContentElement.style.height = valueContentElement.offsetHeight + "px";
				updateFontSize(valueValueElement, value.fontSize || 2);

				if (value.description) {
					let descriptionElement = document.createElement("span");
					descriptionElement.style.display = "block";
					descriptionElement.style.whiteSpace = "pre-wrap";
					descriptionElement.style.lineHeight = "1.3";
					descriptionElement.style.paddingBottom = "0.2em";
					//descriptionElement.textContent = value.description;
					let isDark = newContainer.closest(".dark, .not-dark")?.classList.contains("dark");
					descriptionElement.innerHTML = GraphicTools.formatText(value.description, false, isDark);
					if (value.descriptionPosition === "before") {
						descriptionElement.style.marginBottom = "-0.2em";
						valueElement.insertBefore(descriptionElement, valueElement.firstChild);
					}
					else {
						descriptionElement.style.marginTop = "-0.2em";
						valueElement.appendChild(descriptionElement);
					}
				}
			}
		};
		createItem();

		item._setOptions = newOptions => {
			options = newOptions;
			const background = dashboard.setItemBackground(container, item, options);
			padding = background ? 6 : 0;
			valueElements.forEach((e, i) => {
				e.style.padding = background ? "4px 6px" : "";
				const value = item.values[i];
				if (value.color)
					e.style.color = GraphicTools.selectColor(value.color, "f", options.dark);
				else
					e.style.color = GraphicTools.getTextColor(item._effectiveBackground);
			});
		};
		item._resize = initial => {
			dashboard.updateTitle(title, item, options);
			let valuesHeight = valueElements.map(e => e.offsetHeight).reduce((a, b) => a + b, 0);
			const freeSpace = container.offsetHeight - 2 * padding - title.offsetHeight - valuesHeight;
			const gap = freeSpace / (valueElements.length + 1);
			for (let i = 0; i < valueValueElements.length; i++) {
				const el = valueValueElements[i];
				el.parentNode.parentNode.parentNode.style.marginTop = (gap + (i === 0 ? padding : 0)) + "px";
				if (!initial)
					updateFontSize(el, item.values[i].fontSize || 2);
			}
		};
		item._resize(true);
		item._update = () => {
			for (let i = 0; i < valueValueElements.length; i++) {
				const el = valueValueElements[i];
				if (item.values && i < item.values.length) {
					setValue(el, item.values[i]);
				}
				else {
					el.textContent = "–";
				}
				updateFontSize(el, item.values[i].fontSize || 2);
			}
		};
		item._redraw = () => {
			while (container.firstChild) {
				container.removeChild(container.lastChild);
			}
			createItem();
			item._resize(true);
		};
		item._clearData = () => {
			for (let i = 0; i < valueValueElements.length; i++) {
				if (item.values && i < item.values.length) {
					item.values[i]._value = undefined;
				}
			}
			item._update();
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	},

	// Gets the configured data sources for the item.
	getDataSources: item => {
		const dataSources = [];
		if (!item.hidden && item.values) {
			for (let value of item.values) {
				if (value.sourceId) {
					let dataSource = value._dataSource;
					if (!dataSource)
						dataSource = value._dataSource = {
							getDataObject: () => value,
							useValueArray: false,
							update: item._update
						};
					dataSource.sourceId = value.sourceId;
					dataSource.startCount = 1;
					dataSource.valueKey = value.valueKey;
					dataSources.push(dataSource);
				}
			}
		}
		return dataSources;
	},

	// The minimum width and height of new items.
	itemMinSize: [100, 50]
};

Dashboard.addPlugin(valueDashboardPlugin);
