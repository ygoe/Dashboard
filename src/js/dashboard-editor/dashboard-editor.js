// Publish functions
window.DashboardEditor = DashboardEditor;

const timeUnits = [
	[1, "Sek."],
	[60, "Min."],
	[3600, "Std."],
	[86400, "Tage"],
	[7 * 86400, "Wo."],
	[30 * 86400, "Mon."],
	[12 * 30 * 86400, "Jahre"],
];

let dashboardPluginProperties = {};

// Initializes a visual editor for a dashboard.
function DashboardEditor(dashboard, editPanel) {
	// Allow calling without "new" keyword
	if (!(this instanceof DashboardEditor))
		return new DashboardEditor(dashboard, editPanel);


	// ==================== Private fields ====================

	let itemsDiv, propertiesDivider, propertiesDiv;
	let tree;
	let isNewItemSelecting = false;
	let selectedItems = [], editObjects = [];
	let parentObjects = [];
	let inactiveProperties = [], dynamicDefaultProperties = [];
	let propertyUpdaters = [];
	let isUpdatingDynamicDefaults = false;
	let propKeys = [], propIndices = [];
	let activePropertiesGroups = [];
	let changeHandlers = [];
	let newItemHandler;
	let sourceHandler;
	let sourceDescriptionProvider;
	let dashboardHandler;
	let dashboardDescriptionProvider;
	let hiddenProperties = new Set();
	let dataSourceLabel = "Datenquelle";

	//const penSvg = '<svg><path d="M5.678,1.821l2.501,2.501l-5.43,5.429l-2.229,0.246c-0.298,0.033 -0.55,-0.219 -0.517,-0.518l0.248,-2.231l5.427,-5.427Zm4.047,-0.372l-1.174,-1.174c-0.366,-0.366 -0.96,-0.366 -1.326,-0l-1.105,1.104l2.501,2.501l1.104,-1.105c0.366,-0.366 0.366,-0.96 0,-1.326Z"/></svg>';
	//const propResetSvg = '<svg><path d="M5,4l-4,-4l-1,1l4,4l-4,4l1,1l4,-4l4,4l1,-1l-4,-4l4,-4l-1,-1l-4,4Z"/></svg>';
	const propResetSvg = '<svg><path d="M2.22,5.595C2.866,4.136 4.495,3.323 6.085,3.749C7.843,4.22 8.886,6.027 8.415,7.785L8.233,8.466L9.595,8.831L9.777,8.15C10.45,5.64 8.96,3.06 6.45,2.387C4.503,1.865 2.513,2.645 1.405,4.193L1.405,2.01L-0.005,2.01L-0.005,7.005L4.99,7.005L4.99,5.595L2.22,5.595Z"/></svg>';

	const groupSvg = {
		appearance: '<svg viewBox="0 0 16 16"><path d="M5.31,10.28C4.33,9.99 3.46,10.23 2.9,10.77C2.43,11.17 2.19,11.63 1.96,12.08C1.81,12.39 1.69,12.7 1.21,12.87C0.41,13.03 0.15,13.51 0.07,13.84C-0.01,14.21 0.08,14.76 0.65,15.2C1.12,15.57 2.12,15.97 3.24,16C4.37,16.03 5.59,15.68 6.47,14.67C6.47,14.67 6.47,14.67 6.47,14.67C7.54,13.45 7.41,12.29 6.93,11.49C7.23,11.48 7.64,11.42 8.35,10.92C9.07,10.41 10.32,9.26 12.65,6.69C12.65,6.69 12.65,6.69 12.65,6.69C14.3,4.88 15.23,3.72 15.61,3.04C15.61,3.04 15.61,3.03 15.61,3.03C15.94,2.44 15.99,1.98 15.94,1.62C15.88,1.19 15.67,0.83 15.31,0.51C15.31,0.51 15.31,0.51 15.31,0.51C15.07,0.29 14.69,0 14.09,0C13.78,0 13.41,0.03 12.78,0.47C12.21,0.87 11.24,1.76 9.43,3.76C6.71,6.74 5.71,8.28 5.41,9.1C5.23,9.62 5.24,9.99 5.31,10.28Z" fill="#fff" fill-opacity="0.5"/><path d="M5.53,11.45C4.74,11.03 4.01,11.08 3.58,11.51C2.65,12.28 2.92,13.38 1.46,13.84C-0.26,14.11 3.81,16.2 5.72,14.01C6.74,12.84 6.1,11.74 5.53,11.45ZM14.73,2.55C14.37,3.2 13.48,4.3 11.91,6.02C8.16,10.15 7.34,10.49 6.87,10.49C6.72,10.49 6.58,10.44 6.47,10.34C6.03,9.94 5.91,9.12 10.17,4.43C13.05,1.26 13.65,1 14.09,1C14.37,1 14.53,1.15 14.64,1.25C14.97,1.55 15.1,1.88 14.73,2.55Z"/></svg>',
		behavior: '<svg viewBox="0 0 16 16"><path d="M3,15.869l11.803,-7.869l-11.803,-7.869l0,15.738Z" fill="#fff" fill-opacity="0.5"/><path d="M13,8l-9,6l-0,-12l9,6Z"/></svg>',
		content: '<svg viewBox="0 0 16 16"><rect x="0" y="0" width="16" height="16" fill="#fff" fill-opacity="0.5"/><path d="M15,15l0,-14l-14,0l0,14l14,0Zm-1,-13l0,12c-0,0 -12,0 -12,0c0,-0 0,-12 0,-12l12,0Zm-10,10l8,0l0,-2l-8,0l0,2Zm-0,-3l4,0l-0,-2l-4,0l-0,2Zm0,-3l6,0l0,-2l-6,0l0,2Z"/></svg>',
		data: '<svg viewBox="0 0 16 16"><path d="M2,13c-0,0.602 0.299,1.21 0.948,1.711c0.949,0.732 2.849,1.289 5.052,1.289c2.203,-0 4.103,-0.557 5.052,-1.289c0.649,-0.501 0.948,-1.109 0.948,-1.711l0,-10c0,-0.602 -0.299,-1.21 -0.948,-1.711c-0.949,-0.732 -2.849,-1.289 -5.052,-1.289c-2.203,0 -4.103,0.557 -5.052,1.289c-0.649,0.501 -0.948,1.109 -0.948,1.711l0,10Z" fill="#fff" fill-opacity="0.5"/><path d="M3,10.013c0.017,1.098 2.251,1.987 5,1.987c2.76,0 5,-0.896 5,-2l0,3c0,1.104 -2.24,2 -5,2c-2.76,0 -5,-0.896 -5,-2l0,-3l0,0.013Zm0,-4c0.017,1.098 2.251,1.987 5,1.987c2.76,-0 5,-0.896 5,-2l0,3c0,1.104 -2.24,2 -5,2c-2.76,-0 -5,-0.896 -5,-2l0,-3l0,0.013Zm0,-1.013l0,-2c0,-1.104 2.24,-2 5,-2c2.76,0 5,0.896 5,2l0,2c0,1.104 -2.24,2 -5,2c-2.76,0 -5,-0.896 -5,-2Z"/></svg>',
		layout: '<svg viewBox="0 0 16 16" fill-rule="evenodd"><path d="M12,1l-8,0l0,-1l-3,-0l-0,1l-1,0l-0,3l1,0l0,8l-1,0l0,3l1,0l0,1l3,-0l0,-1l8,0l0,1l3,-0l0,-1l1,0l0,-3l-1,0l0,-8l1,0l-0,-3l-1,0l0,-1l-3,-0l0,1Z" fill="#fff" fill-opacity="0.5"/><path d="M13,2l-10,0l-0,-1l-1,-0l0,1l-1,0l-0,1l1,0l0,10l-1,0l0,1l1,0l0,1l1,-0l0,-1l10,0l0,1l1,-0l0,-1l1,0l0,-1l-1,0l0,-10l1,0l-0,-1l-1,0l0,-1l-1,-0l0,1Zm-10,1l0,10l10,0l0,-10l-10,0Zm8,2l-6,0l0,6l6,0l0,-6Z"/></svg>',
	};


	// ==================== Object methods ====================

	// Closes the editor.
	this.close = closeEditor;

	// Adds a callback function that is called when a dashboard item property value was changed.
	// It is called with the following parameters:
	// - item
	// - property key
	// - new value
	this.addChangeHandler = handler => changeHandlers.push(handler);

	// Sets a callback function that is called when a new item has been added to the layout.
	// It is called with the following parameters:
	// - the new item
	// The function may alter the item to set more appropriate default values.
	this.setNewItemHandler = handler => newItemHandler = handler;

	// Sets a callback function that is called when a data source property was clicked by the user.
	// It is called with the following parameters:
	// - the selected items (Array)
	// - property key
	// The function should return a Promise the resolves when the user has completed and accepted
	// editing. The Promise should resolve to the new sourceId value. If it resolves to a falsy
	// value, the selection is not changed (the editing was cancelled).
	this.setSourceHandler = handler => sourceHandler = handler;

	// Sets a callback function that is called when a data source description is required to
	// display a selected source in the editor.
	// It is called with the following parameters:
	// - sourceId value (e.g. ID)
	// The function should return a Promise the resolves when the description is available. The
	// Promise should resolve to the description text. If it resolves to a falsy value, the
	// description is unavailable and the internal value is displayed instead.
	this.setSourceDescriptionProvider = provider => sourceDescriptionProvider = provider;

	// Sets a callback function that is called when a dashboard link property was clicked by the user.
	// It is called with the following parameters:
	// - the selected items (Array)
	// - property key
	// The function should return a Promise the resolves when the user has completed and accepted
	// editing. The Promise should resolve to the new linked dashboard. If it resolves to a falsy
	// value, the selection is not changed (the editing was cancelled).
	this.setDashboardHandler = handler => dashboardHandler = handler;

	// Sets a callback function that is called when a dashboard link description is required to
	// display a selected dashboard in the editor.
	// It is called with the following parameters:
	// - linked dashboard (e.g. ID)
	// The function should return a Promise the resolves when the description is available. The
	// Promise should resolve to the description text. If it resolves to a falsy value, the
	// description is unavailable and the internal value is displayed instead.
	this.setDashboardDescriptionProvider = provider => dashboardDescriptionProvider = provider;

	// Updates the property editors to reflect the current object content.
	// propPaths (Array): If set, only update the properties with these paths.
	this.updateProperties = propPaths => propertyUpdaters
		.filter(entry => !propPaths || propPaths.includes(entry[0]))
		.forEach(entry => entry[1]());

	// Adds a property to the set of hidden properties. Hidden properties are not displayed in the
	// dashboard editor. They will not be cleaned from the item definition though, so the
	// application might set their value and prevent the user from seeing or changing it.
	//
	// key: (string) The combined key of the property. It consists of the following elements:
	//   - item type (e.g. "text", "value", "plot"), followed by a slash "/"
	//   - optional: property path within the item (e.g. "seriesList", "markers"), followed by a dot "."
	//   - property key (e.g. "title", "fontSize", "href")
	//
	// Example keys:
	//   "value/href" (Hyperlinks in value items)
	//   "value/values.unit" (Unit in single values)
	//   "value/values.map.min" (The path here is "values.map")
	this.addHiddenProperty = key => hiddenProperties.add(key);

	// Removes a property from the set of hidden properties.
	this.removeHiddenProperty = key => hiddenProperties.delete(key);

	// Sets the default label to use for properties of the "source" type.
	// This word or name can be different in each host application.
	this.setDataSourceLabel = text => dataSourceLabel = text;


	// ==================== Initialization ====================

	initialize();


	// ==================== Private functions ====================

	// Initializes the dashboard editor and sets up the views.
	function initialize() {
		editPanel.replaceChildren();
		editPanel.style.display = "flex";
		editPanel.style.flexDirection = "column";

		// Exclude the editor from default Frontfire input/form styles, we customise it all
		editPanel.classList.add("no-frontfire");

		//const searchDiv = F.c("div");
		//const searchText = F.c("input");
		//searchText.style.width = "100%";
		//searchTexttype = "text";
		//searchTextplaceholder = "Objektsuche";
		//searchDiv.append(searchText);

		itemsDiv = F.c("div");
		itemsDiv.classList.add("items");

		const buttonsPanel = F.c("div");
		buttonsPanel.classList.add("items-buttons");
		itemsDiv.append(buttonsPanel);

		const addButton = F.c("button");
		addButton.innerHTML = '<svg><path d="M4,0 L6,0 6,4 10,4 10,6 6,6 6,10 4,10 4,6 0,6 0,4 4,4Z"/></svg>Neu';
		buttonsPanel.append(addButton);

		const duplicateButton = F.c("button");
		duplicateButton.innerHTML = '<svg><path d="M8,2L8,0L0,0L0,8L2,8L2,10L10,10L10,2L8,2ZM4,4L8,4C8,4 8,8 8,8C8,8 4,8 4,8L4,4ZM2,7L1,7C1,7 1,1 1,1C1,1 7,1 7,1C7,1 7,2 7,2C7,2 2,2 2,2L2,7Z"/></svg>Duplizieren';
		buttonsPanel.append(duplicateButton);

		const deleteButton = F.c("button");
		deleteButton.innerHTML = '<svg><path d="M5,3.654L1.346,0L0,1.346L3.654,5L0,8.654L1.346,10L5,6.346L8.654,10L10,8.654L6.346,5L10,1.346L8.654,0L5,3.654Z"/></svg>Löschen';
		buttonsPanel.append(deleteButton);

		addButton.F.on("pointerdown", () => {
			if (addButton.classList.contains("active")) {
				// Menu is already open. Don't open it again. It will be closed from this click.
				return;
			}

			const dropdown = F.c("div");
			dropdown.classList.add("dropdown");
			const menu = F.c("div");
			menu.classList.add("new-item-menu");
			dropdown.append(menu);

			let label = F.c("div");
			label.classList.add("label");
			label.textContent = "Layouts:";
			menu.append(label);

			const types = ["horizontal", "vertical", "map", null, "text", "value", "plot", "heatmap", "gauge", "piechart", "image", "symbol"];
			types.forEach(type => {
				if (type) {
					const button = F.c("div");
					button.classList.add("type-button");
					button.textContent = getItemTypeName(type);
					const svg = F(dashboard.getTypeIcon(type)).first;
					svg.F.style = {
						width: "16px",
						height: "16px",
						verticalAlign: "-2px",
						marginRight: "8px"
					};
					button.prepend(svg);
					menu.append(button);

					button.F.on("click", () => {
						const plugin = dashboard.getPlugin(type);
						let newItem;
						if (plugin && plugin.createItem) {
							newItem = plugin.createItem();
						}
						else {
							newItem = { type: type };
						}
						newItemHandler && newItemHandler(newItem);
						insertItem(newItem);
						if (plugin.isLayoutType)
							tree.setItemExpanded(newItem, true);
						dropdown.F.dropdown.close();
					});
				}
				else {
					const separator = F.c("div");
					separator.classList.add("separator");
					menu.append(separator);

					label = F.c("div");
					label.classList.add("label");
					label.textContent = "Inhalt:";
					menu.append(label);
				}
			});

			addButton.classList.add("active");
			dropdown.F.dropdown({
				target: addButton,
				fixed: true
			});
			dropdown.F.on("close", () => {
				dropdown.remove();
				addButton.classList.remove("active");
			});
		});
		duplicateButton.F.on("click", () => {
			for (let i = 0; i < selectedItems.length; i++) {
				let newItem = JSON.parse(Dashboard.cleanJSON(selectedItems[i]));
				insertItem(newItem, selectedItems[i]);
			}
		});
		deleteButton.F.on("click", async () => {
			if (!selectedItems || selectedItems.length === 0)
				return;   // Nothing to do
			let isRootSelected = selectedItems.some(i => i._isRootLayout);
			let message =
				isRootSelected ? "Wollen Sie alle Objekte des Dashboards löschen?" :
					selectedItems.length > 1 ? "Wollen Sie die " + selectedItems.length + " ausgewählten Objekte löschen?" :
						"Wollen Sie das " + getItemTypeName(selectedItems[0].type) + "-Objekt löschen?";
			let result = await F.modal({
				text: message,
				buttons: [
					{ text: "Ja", icon: "fas fa-trash", className: "caution", result: true },   // TODO: Font Awesome dependency
					{ text: "Nein", icon: "", className: "", result: false }
				]
			});

			if (result) {
				// Make a copy of the list because it will be modified during enumeration
				let itemsToDelete = isRootSelected ? dashboard.getRootLayout().items?.concat() ?? [] : selectedItems.concat();
				itemsToDelete.forEach(i => {
					dashboard.forgetItem(i);
					i._remove?.();
					const index = i._parent.items.indexOf(i);
					i._parent.items.splice(index, 1);
					tree.removeItem(i);
					fixLayoutPlaceholders(i._parent);
				});
				updateProperties();
				dashboard.relayout();
			}
		});

		const itemsTreeDiv = F.c("div");
		itemsTreeDiv.classList.add("items-tree", "no-border", "thin-scrollbar");
		itemsDiv.append(itemsTreeDiv);
		const treeOptions = {
			items: [dashboard.getRootLayout()],
			singleRoot: true,
			iconGetter: item => {
				const type = item._isRootLayout ? "dashboard" : item.type;
				const svg = F(dashboard.getTypeIcon(type)).first;
				svg.F.style = {
					width: "16px",
					height: "16px",
					verticalAlign: "-3px",
					pointerEvents: "none"
				};
				return svg;
			},
			labelGetter: item => {
				if (item._isRootLayout)
					return "Dashboard";
				if (item.type === "text" && typeof item.content === "string")
					return GraphicTools.formatText(item.content, true).replace(/\n+/g, " ");
				if (typeof item.title === "string")
					return item.title.replace(/\n+/g, " ");
				return "(" + getItemTypeName(item.type) + ")";
			},
			styleGetter: item => {
				if (item.hidden)
					return "text-decoration: line-through;";
				return "";
			},
			childrenKey: "items",
			itemHover: (item, entered) => {
				dashboard.highlightItem(item, entered);
			},
			itemSelected: (item, selected) => {
				dashboard.selectItem(item, selected);
				propKeys.length = 0;
				propIndices.length = 0;
				updateProperties(isNewItemSelecting);
			},
			multiSelect: true,
			dragdrop: true,
			isDropTarget: item => item.type === "placeholder",
			dragHandler: (draggedItems, dropTarget) => {
				if (draggedItems.some(i => i.type === "placeholder"))
					return false;
				return true;
			},
			dropHandler: (draggedItems, dropTargetItem, dropPosition) => {
				draggedItems.forEach(i => {
					dashboard.highlightItem(i, false);
					dashboard.selectItem(i, false);
					if (dropTargetItem._parent) {
						copyLayoutProperties(i, dropTargetItem._parent);
						dropTargetItem._parent._initItemProperties && dropTargetItem._parent._initItemProperties(i);
					}
				});
				fixLayoutPlaceholders(dashboard.getRootLayout());
				dashboard.relayout();
				draggedItems.forEach(i => i._redraw && i._redraw());
			},
			keyHandler: async event => {
				if (event.key === "Delete") {
					event.preventDefault();
					deleteButton.click();
				}
				if (event.key === "v" && event.ctrlKey && !event.shiftKey && !event.altKey) {
					event.preventDefault();

					let textarea = F.c("textarea");
					textarea.style.width = "70vw";
					textarea.style.height = "70vh";
					textarea.placeholder = "Dashboard-Layout als JSON-Text hier einfügen";
					textarea.autofocus = true;
					if (await F.modal({
						content: textarea,
						buttons: "OK cancel"
					})) {
						try {
							let layout = JSON.parse(textarea.value);

							// Modify the original root layout object because we can't change the source of the tree view
							let rootLayout = dashboard.getRootLayout();
							Object.getOwnPropertyNames(rootLayout).forEach(prop => delete rootLayout[prop]);
							Object.assign(rootLayout, layout);

							// It's the same but it will be initialised properly
							dashboard.setRootLayout(rootLayout);

							tree.updateView();
						}
						catch (error) {
							console.error("Failed to parse JSON layout:", error);
						}
					}
				}
			}
		};
		tree = itemsTreeDiv.F.tree(treeOptions);
		itemsTreeDiv.F.wheelScrolling({ step: 3 * 25 });

		// Called when an item in the layout is hovered or unhovered. Updates the tree hover and
		// dashboard item highlighting states.
		dashboard.onHoverItem = (item, isHovered) => {
			tree.hoverItem(item, isHovered);
			dashboard.highlightItem(item, isHovered);
		};

		// Called when dragged items were dropped.
		//
		// draggedItems: The items being dragged.
		// dragSelected: Indicates whether the selected items were dragged.
		// dropTarget: A drop target item, determined by the dashboard's insertion marker logic.
		// dropPosition: The position relative to the target, "before"/"after"/"replace"/"insert".
		dashboard.onDropItems = (draggedItems, dragSelected, dropTarget, dropPosition) => {
			//console.debug("DashboardEditor onDropItems, drop " + (dragSelected ? "selected " : "") + "items", draggedItems, dropPosition, dropTarget);
			// Drop items, use dropTarget and dropPosition
			let newParent, newIndex;
			if (dropPosition === "insert") {
				newParent = dropTarget;
				newIndex = newParent.items.length;
			}
			else {
				newParent = dropTarget._parent;
				newIndex = newParent.items.indexOf(dropTarget);
				if (dropPosition === "after")
					newIndex++;
			}
			for (let i = 0; i < draggedItems.length; i++) {
				const draggedItem = draggedItems[i];
				const draggedParent = draggedItem._parent;
				// Remove the tree item
				tree.removeItem(draggedItem);
				// Remove the item from the parent
				const oldIndex = draggedParent.items.indexOf(draggedItem);
				draggedParent.items.splice(oldIndex, 1);
				if (draggedParent === newParent && oldIndex < newIndex)
					newIndex--;
				// Insert it back to the target place
				newParent.items.splice(newIndex, 0, draggedItem);
				newIndex++;
				// Also create the new tree item for it
				//console.debug("DashboardEditor onDropItems tree.insertItem draggedItem:", draggedItem, "newParent:", newParent);
				tree.insertItem(draggedItem, newParent);
				// Remove replaced item
				if (dropPosition === "replace" && i === 0) {
					dashboard.forgetItem(dropTarget);
					tree.removeItem(dropTarget);
					newParent.items.splice(newIndex, 1);
				}
			}

			// Same as tree.dropHandler:
			draggedItems.forEach(i => {
				dashboard.highlightItem(i, false);
				dashboard.selectItem(i, false);
				if (newParent)
					copyLayoutProperties(i, newParent);
			});
			fixLayoutPlaceholders(dashboard.getRootLayout());
			dashboard.relayout();
			dashboard.clearHighlight();
			draggedItems.forEach(i => i._redraw && i._redraw());

			if (dragSelected) {
				// Restore selection of dragged items
				draggedItems.forEach((item, index) => {
					tree.selectItem(item, index === 0, index > 0);
				});
			}
		};

		// Called when an item in the layout was clicked. Updates the tree selection.
		dashboard.onClickItem = (item, event) => {
			if (event.shiftKey) {
				// TODO: range selection (re-implement here, select based on dashboard order)
			}
			else if (event.ctrlKey) {
				if (tree.isItemSelected(item)) {
					tree.deselectItem(item);
				}
				else {
					tree.selectItem(item, true, true);
				}
			}
			else {
				tree.selectItem(item, true);
			}
		};

		propertiesDiv = F.c("div");
		propertiesDiv.classList.add("properties");

		propertiesDivider = F.c("div");
		propertiesDivider.classList.add("properties-divider");
		propertiesDivider.innerHTML = '<svg width="21" height="3"><rect x="0" y="0" width="3" height="3"/><rect x="6" y="0" width="3" height="3"/><rect x="12" y="0" width="3" height="3"/><rect x="18" y="0" width="3" height="3"/></svg>';

		editPanel.append(itemsDiv);
		editPanel.append(propertiesDivider);
		editPanel.append(propertiesDiv);

		propertiesDivider.F.draggable({
			axis: "y",
			containment: "parent",
			dragCursor: "ns-resize"
		});
		propertiesDivider.F.on("draggablemove", event => {
			const ratio = (event.newPoint.top - editPanel.F.top) / (editPanel.offsetHeight - event.elemRect.height);
			const itemsSize = (editPanel.offsetHeight - event.elemRect.height) * ratio;
			const propertiesSize = (editPanel.offsetHeight - event.elemRect.height) * (1 - ratio);
			if (itemsSize < 150 || propertiesSize < 250) {
				event.preventDefault();
			}
			else {
				itemsDiv.style.flexGrow = ratio;
				propertiesDiv.style.flexGrow = 1 - ratio;
			}
			propertiesDivider.style.top = "";   // The element is positioned in between the two flex items, no need to offset it individually
		});

		updateProperties();
	}

	// Closes the editor. This will clean up the dashboard and remove the edit interactivity but not
	// remove the editPanel that was given to this editor instance in the constructor. The caller
	// must remove the element.
	function closeEditor() {
		cleanup();
	}

	// Performs cleanup works when the dashboard editor is closed.
	function cleanup() {
		dashboard.clearHighlight();
		dashboard.clearSelection();
		delete dashboard.onHoverItem;
		delete dashboard.onDropItems;
		delete dashboard.onClickItem;
	}

	// Inserts an item at the selected position and updates the dashboard and tree view.
	function insertItem(item, positionAfterItem) {
		//console.debug("DashboardEditor insertItem item:", item, "positionAfterItem:", positionAfterItem);
		let parent;
		let newChildren;
		if (positionAfterItem?._parent) {
			// Insert position specified
			parent = positionAfterItem._parent;
			const index = parent.items.indexOf(positionAfterItem);
			parent.items.splice(index + 1, 0, item);
		}
		else if (selectedItems && selectedItems.length > 0) {
			const plugin = getItemPlugin(item);
			if (selectedItems.length > 1 &&
				plugin?.isLayoutType &&
				selectedItems.every(i => i._parent) &&
				!selectedItems.some(i => i.type === "placeholder")) {
				// Multiple non-root items selected and new item is a layout: insert before the
				// first selected item and move all selected items into the new layout
				parent = selectedItems[0]._parent;
				const index = parent.items.indexOf(selectedItems[0]);
				parent.items.splice(index, 0, item);
				newChildren = selectedItems.concat();
			}
			else if (selectedItems[0]._parent) {
				// Non-root item selected
				const firstSelectedPlugin = getItemPlugin(selectedItems[0]);
				if (firstSelectedPlugin?.isLayoutType) {
					// Layout selected: append to its children
					parent = selectedItems[0];
					parent.items.push(item);
				}
				else {
					// Content item selected: insert after it
					parent = selectedItems[0]._parent;
					const index = parent.items.indexOf(selectedItems[0]);
					parent.items.splice(index + 1, 0, item);
				}
			}
			else {
				// Root item selected: append to it
				parent = selectedItems[0];
				if (parent.items === undefined)
					parent.items = [];
				parent.items.push(item);
			}
		}
		else {
			// Nothing selected: append to the root layout
			parent = dashboard.getRootLayout();
			if (parent.items === undefined)
				parent.items = [];
			parent.items.push(item);
		}
		//console.debug("DashboardEditor insertItem parent:", parent, "parent.items:", parent.items);
		parent._initItemProperties && parent._initItemProperties(item);
		//console.debug("DashboardEditor insertItem tree.insertItem item:", item);
		tree.insertItem(item, parent);
		if (newChildren) {
			newChildren.forEach(i => {
				tree.removeItem(i);
				let index = i._parent.items.indexOf(i);
				i._parent.items.splice(index, 1);
				item.items.push(i);
				tree.insertItem(i, item);
				dashboard.highlightItem(i, false);
				dashboard.selectItem(i, false);
			});
		}
		fixLayoutPlaceholders(parent);
		dashboard.relayout();
		isNewItemSelecting = true;
		tree.selectItem(item, true);
		// There will be multiple tree select events (for deselecting the previous item and
		// selecting the new item), all should be triggered synchronously in the selectItem() call.
		// Each time, the new item's autofocus property can be focused. When all is done, reset this
		// flag.
		isNewItemSelecting = false;
	}

	// Returns the plugin instance for an item.
	function getItemPlugin(item) {
		let type = item.type;
		if (!type && item._isRootLayout)
			type = "vertical";
		return dashboard.getPlugin(type);
	}

	// Copies layout properties to an item that was moved to a different layout type.
	function copyLayoutProperties(item, parentLayout) {
		const plugin = getItemPlugin(parentLayout);
		if (!plugin || !plugin.getChildProperties)
			return;
		const properties = plugin.getChildProperties();
		properties
			.filter(prop => item[prop.key] === undefined)   // Must be unset in the item
			.filter(prop => prop.key.includes(":"))   // Must contain a key prefix
			.forEach(prop => {
				// Find other set property in the item
				const localName = prop.key.split(":")[1];
				const existingKey = Object.keys(item).filter(k => k.split(":")[1] === localName)[0];
				// Copy the value over to the new property
				if (existingKey && item[existingKey] !== undefined)
					item[prop.key] = item[existingKey];
			});
	}

	// Scans all layout items in the dashboard and adds a placeholder item where no children exist
	// and removes placeholders that have other sibling items.
	function fixLayoutPlaceholders(layoutItem) {
		//console.debug("DashboardEditor fixLayoutPlaceholders layoutItem:", layoutItem);
		if (layoutItem.items) {
			// Remove all placeholders where there are multiple items
			if (layoutItem.items.length > 1) {
				for (let i = 0; i < layoutItem.items.length; i++) {
					let item = layoutItem.items[i];
					if (item.type === "placeholder") {
						//console.debug("DashboardEditor fixLayoutPlaceholders tree.removeItem item:", item);
						dashboard.forgetItem(item);
						tree.removeItem(item);
						layoutItem.items.splice(i--, 1);
					}
				}
			}
			// Add missing placeholder or recurse into children
			if (layoutItem.items.length === 0) {
				const placeholder = { type: "placeholder" };
				layoutItem.items.push(placeholder);
				//console.debug("DashboardEditor fixLayoutPlaceholders tree.insertItem placeholder:", placeholder);
				tree.insertItem(placeholder, layoutItem);
			}
			else {
				layoutItem.items
					.filter(i => (getItemPlugin(i) || {}).isLayoutType)
					.forEach(fixLayoutPlaceholders);
			}
		}
	}

	// Adds a simple message to the properties div.
	function addPropertiesMessage(message) {
		propertiesDiv.style.justifyContent = "center";
		const msgDiv = F.c("div");
		msgDiv.classList.add("simple-message");
		msgDiv.style.textAlign = "center";
		msgDiv.textContent = message;
		propertiesDiv.append(msgDiv);
	}

	// Recreates the properties panel contents for the current selection of items.
	function updateProperties(isNewItem) {
		propertiesDiv.innerHTML = "";
		propertiesDiv.style.justifyContent = "";

		// General messages where no properties can be edited
		selectedItems = tree.getSelectedItems();
		if (selectedItems.length === 0) {
			addPropertiesMessage("Objekt auswählen zum Bearbeiten");
			return;
		}

		let properties = getPropertiesForItem(selectedItems[0]);
		if (properties.length === 0) {
			addPropertiesMessage("Keine Eigenschaften");
			return;
		}

		// Limit to properties that exist for all selected objects
		for (let i = 1; i < selectedItems.length; i++) {
			const moreProperties = getPropertiesForItem(selectedItems[i]);
			properties = properties.filter(p => moreProperties.some(p2 => p2.key === p.key));
		}
		if (properties.length === 0) {
			addPropertiesMessage("Keine gemeinsamen Eigenschaften");
			return;
		}

		// Object path of current selection
		const propTitle = F.c("div");
		propTitle.classList.add("properties-title");
		propertiesDiv.append(propTitle);
		const propTitleInner = F.c("div");
		propTitle.append(propTitleInner);

		let itemEntry = F.c("span");
		if (selectedItems.length === 1)
			itemEntry.textContent = selectedItems[0]._isRootLayout ? "Dashboard" : getItemTypeName(selectedItems[0].type);
		else
			itemEntry.textContent = selectedItems.length + " Objekte";
		propTitleInner.append(itemEntry);

		editObjects = selectedItems;
		parentObjects = [];
		const separatorSvg = '<svg><polyline points="1,1 4.5,4.5 1,8" fill="none"/></svg>';
		// Go through all levels of sub-objects (keys)
		for (let keyIndex = 0; keyIndex < propKeys.length; keyIndex++) {
			const localKeyIndex = keyIndex;
			itemEntry.classList.add("link");
			itemEntry.F.on("click", () => {
				propKeys.length = localKeyIndex;
				propIndices.length = localKeyIndex;
				updateProperties();
			});

			let separator = F.c("span");
			separator.classList.add("properties-path-separator");
			separator.innerHTML = separatorSvg;
			propTitleInner.append(separator);

			const keyProp = properties.find(p => p.key === propKeys[keyIndex]);
			const listEntry = F.c("span");
			listEntry.textContent = keyProp.name;
			propTitleInner.append(listEntry);

			let list = keyProp.getter(editObjects[0]);
			if (propIndices.length <= keyIndex) {
				// Show a list of sub-objects, not properties
				const buttonsPanel = F.c("div");
				buttonsPanel.classList.add("sub-objects-list-buttons");
				propertiesDiv.append(buttonsPanel);

				const addButton = F.c("button");
				addButton.innerHTML = '<svg><path d="M4,0 L6,0 6,4 10,4 10,6 6,6 6,10 4,10 4,6 0,6 0,4 4,4Z"/></svg>Neu';
				buttonsPanel.append(addButton);

				addButton.F.on("click", () => {
					if (!list) {
						list = [];
						keyProp.setter(editObjects[0], list);
					}
					list.push({});
					propIndices.push(list.length - 1);
					inactiveProperties.length = 0;
					applyValue(keyProp, list);
					updateProperties(true);
				});

				const listPanel = F.c("div");
				listPanel.classList.add("sub-objects-list", "sortable", "thin-scrollbar");
				propertiesDiv.append(listPanel);

				listPanel.F.wheelScrolling({ step: 3 * 26 });

				if (list && list.length > 0) {
					// Provide services to the summary functions so that they can make better descriptions
					let services = {
						sourceDescriptionProvider: sourceDescriptionProvider,
						dashboardDescriptionProvider: dashboardDescriptionProvider,
						isDark: dashboard.isDark()
					};

					for (let index = 0; index < list.length; index++) {
						const listEntry = list[index];

						// Add sub-object entry row
						const objElement = F.c("div");
						objElement.classList.add("sub-object");
						listPanel.append(objElement);

						// Add sub-object label
						const objLabel = F.c("div");
						let summaryText, labelText, labelText2;
						let setLabelTexts = () => {
							labelText = (index + 1) + (summaryText !== undefined ? ":\xA0 " + summaryText : "");   // additional space (NBSP)
							labelText2 = (index + 1) + (summaryText !== undefined ? ": " + summaryText : "");
						};
						if (keyProp.itemSummary) {
							summaryText = keyProp.itemSummary(listEntry, services);
							if (summaryText && typeof summaryText.then === "function") {
								// The summary is being determined, update the label when the result is available
								let promise = summaryText;
								promise.then(value => {
									summaryText = value;
									setLabelTexts();
									objLabel.textContent = labelText;
								});
								// Show an intermediate text meanwhile
								summaryText = "…";
							}
						}
						setLabelTexts();
						objLabel.classList.add("label", "link");
						objLabel.textContent = labelText;
						if (keyProp.itemTooltip) {
							let tooltip = keyProp.itemTooltip(listEntry, services);
							if (tooltip && typeof tooltip.then === "function") {
								// The tooltip is being determined, update it when the result is available
								let promise = tooltip;
								promise.then(value => {
									objLabel.title = value;
								});
								// Show an intermediate text meanwhile
								tooltip = "…";
							}
							objLabel.title = tooltip;
						}
						objElement.append(objLabel);

						objLabel.F.on("click", () => {
							propIndices.push(index);
							updateProperties();
						});

						// Add delete button
						const deleteButton = F.c("button");
						deleteButton.classList.add("delete-object");
						deleteButton.title = "Löschen";
						deleteButton.innerHTML = '<svg><path d="M5,3.654L1.346,0L0,1.346L3.654,5L0,8.654L1.346,10L5,6.346L8.654,10L10,8.654L6.346,5L10,1.346L8.654,0L5,3.654Z"/></svg>';
						objElement.append(deleteButton);

						deleteButton.F.on("click", async () => {
							let result = await F.modal({
								text: "Wollen Sie den Eintrag „" + labelText2 + "“ löschen?",
								buttons: [
									{ text: "Ja", icon: "fas fa-trash", className: "caution", result: true },   // TODO: Font Awesome dependency
									{ text: "Nein", icon: "", className: "", result: false }
								]
							});

							if (result) {
								const index = list.indexOf(listEntry);
								list.splice(index, 1);
								objElement.remove();
								applyValue(keyProp, list);
								updateProperties();
							}
						});
					}

					listPanel.F.sortable({
						axis: "y",
						containment: "parent",
						dragCursor: "grabbing",
						scroll: true
					});
					listPanel.F.on("sortableend", event => {
						// Update list from reordered elements
						const movedEntry = list.splice(event.initialIndex, 1)[0];
						list.splice(event.newIndex, 0, movedEntry);
						updateProperties();

						// Update dashboard
						let needRelayout = false;
						selectedItems.forEach(i => {
							if (i._redraw)
								i._redraw();
							else
								needRelayout = true;
						});
						if (needRelayout)
							dashboard.relayout();
					});
				}
				else {
					let message = F.c("div");
					message.textContent = "Keine Einträge vorhanden. Zum Hinzufügen auf „Neu“ klicken.";
					message.style.padding = "8px";
					message.style.fontStyle = "italic";
					message.style.textAlign = "center";
					message.style.opacity = "0.667";
					listPanel.append(message);
				}
				return;
			}
			else {
				// A sub-object is selected, continue with its properties
				listEntry.classList.add("link");
				listEntry.F.on("click", () => {
					propKeys.length = localKeyIndex + 1;
					propIndices.length = localKeyIndex;
					updateProperties();
				});

				separator = F.c("span");
				separator.classList.add("properties-path-separator");
				separator.innerHTML = separatorSvg;
				propTitleInner.append(separator);

				itemEntry = F.c("span");
				itemEntry.textContent = (propIndices[keyIndex] + 1) + "";
				propTitleInner.append(itemEntry);

				// Only show quick switch buttons for the last level
				if (keyIndex === propKeys.length - 1) {
					const prevButton = F.c("button");
					prevButton.style.marginLeft = "4px";
					prevButton.innerHTML = '<svg><path d="M9,2 L1,5 L9,9Z"/></svg>';   // Triangle to left
					prevButton.title = "Vorheriger Eintrag";
					propTitleInner.append(prevButton);
					if (propIndices[keyIndex] > 0) {
						prevButton.F.on("click", () => {
							propIndices[localKeyIndex]--;
							updateProperties();
						});
					}
					else {
						prevButton.disabled = true;
					}
					const nextButton = F.c("button");
					nextButton.innerHTML = '<svg><path d="M1,2 L9,5 L1,9Z"/></svg>';   // Triangle to right
					nextButton.title = "Nächster Eintrag";
					propTitleInner.append(nextButton);
					if (propIndices[keyIndex] < list.length - 1) {
						nextButton.F.on("click", () => {
							propIndices[localKeyIndex]++;
							updateProperties();
						});
					}
					else {
						nextButton.disabled = true;
					}
				}

				// Show properties and values for sub-object at index instead of the item itself
				parentObjects.splice(0, 0, editObjects[0]);
				editObjects = [list[propIndices[keyIndex]]];
				const type = selectedItems[0].type;
				const keyPath = propKeys.slice(0, keyIndex + 1).join(".");
				properties = getPropertiesForItem(editObjects[0], type, keyPath);
			}
		}
		parentObjects.splice(0, 0, editObjects[0]);

		// Property groups
		let myActiveGroup = activePropertiesGroups[propKeys.length];
		if (!properties.some(p => p.group === myActiveGroup))
			myActiveGroup = properties[0].group;
		activePropertiesGroups[propKeys.length] = myActiveGroup;

		let lastGroup, lastGroupHeader;
		let currentGroupPanel;
		let isAdvanced;
		let advancedSetCount, advancedPropSetToggles;
		const groupTexts = { layout: "Layout", appearance: "Darstellung", content: "Inhalt", behavior: "Verhalten", data: "Daten" };
		inactiveProperties.length = 0;
		dynamicDefaultProperties.length = 0;
		propertyUpdaters.length = 0;

		// Set active group to last autofocus property if any exists, to prevent multiple groups open and animations of a former one closing
		properties.forEach(prop => {
			if (prop.type === "dashboard" && !dashboardHandler && !getSameValueOrDefault(prop, null, "~"))
				return;
			if (isNewItem && prop.autofocus) {
				activePropertiesGroups[propKeys.length] = myActiveGroup = prop.group;
			}
		});

		properties.forEach(prop => {
			// Skip dashboard property if no editor support is available and the value is unset
			if (prop.type === "dashboard" && !dashboardHandler && !getSameValueOrDefault(prop, null, "~"))
				return;

			// Add group header for new groups
			if (prop.group !== lastGroup) {
				const groupHeader = F.c("div");
				groupHeader.classList.add("properties-group-header");
				groupHeader.textContent = groupTexts[prop.group] || prop.group;
				if (prop.group === myActiveGroup)
					groupHeader.classList.add("active");
				propertiesDiv.append(groupHeader);
				lastGroup = prop.group;
				lastGroupHeader = groupHeader;
				isAdvanced = false;
				advancedPropSetToggles = undefined;

				const groupIcon = F(groupSvg[prop.group]).first;
				groupIcon.F.style = {
					width: "16px",
					height: "16px",
					verticalAlign: "-3px",
					marginRight: "6px"
				};
				groupHeader.prepend(groupIcon);

				currentGroupPanel = F.c("div");
				currentGroupPanel.classList.add("properties-group", "thin-scrollbar");
				if (prop.group === myActiveGroup)
					currentGroupPanel.classList.add("expanded");
				propertiesDiv.append(currentGroupPanel);

				const thisGroupPanel = currentGroupPanel;
				groupHeader.F.on("click", () => {
					propertiesDiv.querySelectorAll("div.properties-group-header").forEach(n => n.classList.remove("active"));
					propertiesDiv.querySelectorAll("div.properties-group").forEach(n => n.classList.remove("expanded"));
					groupHeader.classList.add("active");
					thisGroupPanel.classList.add("expanded");
					activePropertiesGroups[propKeys.length] = prop.group;
				});

				thisGroupPanel.F.wheelScrolling({ step: 3 * 26 });
			}

			// Start an initially collapsed section of advanced properties
			if (prop.advanced && !isAdvanced) {
				const advancedRow = F.c("div");
				advancedRow.classList.add("advanced-toggle");
				const advancedButton = F.c("a");

				const expander = F.c("span");
				const expanderIcon = F.c("span");
				expander.classList.add("expander");
				expanderIcon.classList.add("expander-icon");
				expander.appendChild(expanderIcon);
				advancedButton.appendChild(expander);

				advancedButton.append("Weitere Einstellungen");
				advancedSetCount = F.c("span");
				advancedSetCount.classList.add("advanced-set-count");
				advancedSetCount.textContent = "";
				advancedButton.append(advancedSetCount);
				advancedRow.append(advancedButton);
				currentGroupPanel.append(advancedRow);

				const localCurrentGroupPanel = currentGroupPanel;
				advancedButton.F.on("click", () => {
					// The "expanded" CSS class controls all other elements (count, following
					// properties, expander icon) via style rules
					const expanded = advancedRow.classList.toggle("expanded");
					// Scroll advanced properties into view when expanded
					// (offsetTop needs the scrolling panel to have position: relative)
					if (expanded)
						localCurrentGroupPanel.scroll({ top: advancedRow.offsetTop, behavior: "smooth" });
				});

				isAdvanced = true;
				advancedPropSetToggles = [];
			}

			// Add property entry row
			const propElement = F.c("div");
			propElement.classList.add("property");
			if (prop.advanced) {
				propElement.classList.add("advanced");
			}
			if (prop.experimental) {
				propElement.classList.add("experimental");
			}
			currentGroupPanel.append(propElement);

			if (prop.type === "button") {
				propElement.classList.remove("property");
				propElement.classList.add("button-property");

				const propButton = F.c("button");
				propButton.textContent = prop.name;
				propButton.title = prop.name + (prop.description ? "\n" + prop.description : "");
				propElement.append(propButton);

				propButton.F.on("click", () => {
					editObjects.forEach(o => prop.action(o));

					// The action may change other property values which need to be updated in the
					// view. The only way to do this is to recreate all properties. The current
					// group should still be active after this. We just restore its scroll position.
					const scroll = currentGroupPanel.scrollTop;
					updateProperties();
					// The properties groups have been recreated, find the new current group
					const thisGroup = propertiesDiv.querySelector(".properties-group.expanded");
					thisGroup.scrollTop = scroll;
				});

				if (isNewItem && prop.autofocus) {
					activePropertiesGroups[propKeys.length] = myActiveGroup = prop.group;
					lastGroupHeader.click();
				}
			}
			else {
				// Create property label
				const propLabel = F.c("div");
				propLabel.classList.add("label");
				propLabel.textContent = prop.name;
				if (prop.type === "source" && !prop.name)
					propLabel.textContent = dataSourceLabel;
				propLabel.title = prop.name +
					(prop.description ? "\n" + prop.description : "") +
					(prop.experimental ? "\n⚠️ Experimentell" : "") +
					"\n[" + prop.getter.path + "]";
				if (prop.isInactive) {
					let baseTitle = propLabel.title;
					let updateLabel = () => {
						let isInactive;
						if (parentObjects.length > 1) {
							// We're in a subobject path, only one item can be selected
							isInactive = prop.isInactive.apply(null, parentObjects);
						}
						else {
							// Main level, multiple items can be selected, there are no parents
							isInactive = editObjects.every(o => prop.isInactive.apply(null, [o]));
						}
						if (isInactive) {
							propElement.classList.add("inactive");
							if (prop.inactiveDescription)
								propLabel.title = baseTitle + "\n\n" + prop.inactiveDescription;
						}
						else {
							propElement.classList.remove("inactive");
							if (prop.inactiveDescription)
								propLabel.title = baseTitle;
						}
					}
					updateLabel();
					inactiveProperties.push(updateLabel);
				}

				// Create default/set toggle button
				const propSetButton = F.c("button");
				propSetButton.classList.add("set-toggle");
				propSetButton.innerHTML = propResetSvg;
				propSetButton.disabled = true;   // will be enabled by calling addHandlers once

				const updateTitle = () => {
					propSetButton.title =
						propSetButton.disabled ? "Einstellung erforderlich" :
						propSetButton.classList.contains("active") ? "Einstellung auf Vorgabe zurücksetzen" :
						"";
				};

				// Pack up button for easy use in property editors
				const localAdvancedSetCount = advancedSetCount;
				const localAdvancedPropSetToggles = advancedPropSetToggles;
				const propSetToggle = {
					button: propSetButton,
					state: newState => {
						if (newState === undefined)
							return propSetButton.classList.contains("active");
						// Reject new toggle state while the toggle button click is handled
						if (propSetToggle.lockState)
							return;
						propSetButton.classList.toggle("active", newState);
						updateTitle();
						// Update advanced section toggle counter
						if (localAdvancedPropSetToggles) {
							const setCount = localAdvancedPropSetToggles.filter(p => p.state()).length;
							if (setCount > 0)
								localAdvancedSetCount.innerHTML = " (" + setCount /*+ " " + propResetSvg*/ + ")";
							else
								localAdvancedSetCount.textContent = "";
						}
						return newState;
					},
					addHandlers: (activate, deactivate, confirm) => {
						propertyUpdaters.push([prop.getter.path, deactivate]);
						propSetButton.disabled = prop.required;
						updateTitle();
						propSetButton.F.on("click", async () => {
							const state = !propSetToggle.state();
							if (!state && prop.required)
								return;   // Cannot unset required value
							if (state) {
								propSetToggle.state(state);
								applyValue(prop, obj => {
									let newValue = getDefaultValue(prop, obj);
									// Fix some unset defaults to match the current property editor view
									if (prop.type === "color" && newValue === undefined)
										newValue = "";
									return newValue;
								});
								propSetToggle.lockState = true;
								activate && activate();
								delete propSetToggle.lockState;
							}
							else {
								if (confirm && confirm()) {
									let result = await F.modal({
										text: "Wollen Sie alle Einträge in der Liste löschen?",
										buttons: [
											{ text: "Ja", icon: "fas fa-trash", className: "caution", result: true },   // TODO: Font Awesome dependency
											{ text: "Nein", icon: "", className: "", result: false }
										]
									});

									if (result) {
										propSetToggle.state(state);
										applyValue(prop, undefined);
										propSetToggle.lockState = true;
										deactivate && deactivate();
										delete propSetToggle.lockState;
									}
								}
								else {
									propSetToggle.state(state);
									applyValue(prop, undefined);
									propSetToggle.lockState = true;
									deactivate && deactivate();
									delete propSetToggle.lockState;
								}
							}
						});

						// Add an update function for properties with a dynamic default value
						if (typeof prop.defaultValue === "function" && deactivate) {
							dynamicDefaultProperties.push(() => {
								if (!propSetToggle.state()) {
									propSetToggle.lockState = true;
									deactivate();
									delete propSetToggle.lockState;
								}
							});
						}
					}
				};
				propSetToggle.state(false);
				if (advancedPropSetToggles)
					advancedPropSetToggles.push(propSetToggle);

				// Create property editor
				const propEdit = F.c("div");
				propEdit.classList.add("value");
				propEdit.append(createPropertyEditView(prop, propSetToggle));

				// Add the property elements
				propElement.append(propLabel);
				propElement.append(propEdit);
				propElement.append(propSetButton);

				if (isNewItem && prop.autofocus) {
					activePropertiesGroups[propKeys.length] = myActiveGroup = prop.group;
					lastGroupHeader.click();
					let focusable = propEdit.F.queryFocusable().first;
					focusable?.focus();
				}
			}
		});
	}

	// Returns the display name for a dashboard item type.
	function getItemTypeName(type) {
		const plugin = dashboard.getPlugin(type);
		if (plugin && plugin.name)
			return plugin.name;
		switch (type) {
			case "placeholder": return "Platzhalter";
			default: return type;
		}
	}

	// Returns all property definitions for the item, sorted by display order.
	function getPropertiesForItem(item, type, key) {
		// Get properties defined by item plugin type
		if (!type)
			type = item.type;
		if (!type && item && item._isRootLayout)
			type = "vertical";
		const plugin = dashboard.getPlugin(type);
		let properties;
		if (plugin && plugin.getProperties)
			properties = plugin.getProperties(key);
		if (!properties)
			properties = [];
		let addFunctions = dashboardPluginProperties[type];
		if (addFunctions) {
			addFunctions.forEach(fn => {
				let addProperties = fn(key);
				if (addProperties)
					properties.splice(properties.length, 0, ...addProperties);
			});
		}

		if (!key) {
			// Add inherited properties from layout parent(s)
			let parentItem = item._parent;
			let isRecursive = false;
			const recursiveKeys = new Set();
			while (parentItem) {
				const parentPlugin = getItemPlugin(parentItem);
				if (parentPlugin && parentPlugin.getChildProperties) {
					let childProps = parentPlugin.getChildProperties();
					if (isRecursive)
						childProps = childProps.filter(p => p.recursive && !recursiveKeys.has(p.key));
					properties.splice(0, 0, ...childProps);
					childProps.forEach(p => recursiveKeys.add(p.key));
				}
				parentItem = parentItem._parent;
				isRecursive = true;
			}

			// Add standard properties
			if (plugin && plugin.isLayoutType) {
				properties.push({
					key: "options:itemSpacing",
					group: "layout",
					advanced: true,
					sortPrio: 1000,
					name: "Abstand",
					description: "Abstand zwischen den Objekten und dem Rand in diesem und darunterliegenden Layouts",
					type: "number",
					unit: "px",
					min: 0,
					defaultValue: (item, dashboard) => {
						if (!item._isRootLayout) {
							for (let parent = item._parent; parent; parent = parent._parent) {
								if (parent.overrideOptions && parent.overrideOptions.itemSpacing !== undefined)
									return parent.overrideOptions.itemSpacing;
							}
						}
						return 8;
					},
					getter: Dashboard.defaultPropertyGetter("overrideOptions", "itemSpacing"),
					setter: Dashboard.defaultPropertySetter("overrideOptions", "itemSpacing")
				});
				properties.push({
					key: "options:betweenItemSpacing",
					group: "layout",
					advanced: true,
					sortPrio: 1001,
					name: "Zwischenabstand",
					description: "Abstand nur zwischen den Objekten in diesem und darunterliegenden Layouts",
					type: "number",
					unit: "px",
					min: 0,
					defaultValue: (item, dashboard) => {
						if (!item._isRootLayout) {
							for (let parent = item._parent; parent; parent = parent._parent) {
								if (parent.overrideOptions && parent.overrideOptions.betweenItemSpacing !== undefined)
									return parent.overrideOptions.betweenItemSpacing;
								// Fall back to the more general setting that overrides both
								if (parent.overrideOptions && parent.overrideOptions.itemSpacing !== undefined)
									return parent.overrideOptions.itemSpacing;
							}
						}
						return 12;
					},
					getter: Dashboard.defaultPropertyGetter("overrideOptions", "betweenItemSpacing"),
					setter: Dashboard.defaultPropertySetter("overrideOptions", "betweenItemSpacing")
				});
				properties.push({
					key: "options:defaultItemBackground",
					group: "appearance",
					advanced: true,
					sortPrio: 1000,
					name: "Hintergrund-Vorgabe",
					description: "Standard-Hintergrundfarbe der Objekte in diesem und darunterliegenden Layouts",
					type: "color",
					allowEmpty: true,
					defaultValue: (item, dashboard) => {
						if (!item._isRootLayout) {
							for (let parent = item._parent; parent; parent = parent._parent) {
								if (parent.overrideOptions && parent.overrideOptions.defaultItemBackground !== undefined)
									return parent.overrideOptions.defaultItemBackground;
							}
						}
						return "";
					},
					getter: Dashboard.defaultPropertyGetter("overrideOptions", "defaultItemBackground"),
					setter: Dashboard.defaultPropertySetter("overrideOptions", "defaultItemBackground")
				});
				// When changing these "options:" property keys, also update dashboard.js:cleanJSON()
			}
			if (!item._isRootLayout) {
				properties.push({
					key: "hidden",
					group: "layout",
					advanced: true,
					sortPrio: -9,
					name: "Sichtbar",
					description: "Zeigt das Objekt im Dashboard an (ausgeblendete Objekte werden bei der Anordnung nicht berücksichtigt)",
					type: "boolean",
					defaultValue: true,
					getter: Dashboard.negatingPropertyGetter("hidden"),
					setter: Dashboard.negatingPropertySetter("hidden")
				});
				properties.push({
					key: "background",
					group: "appearance",
					sortPrio: -9,
					name: "Hintergrund",
					description: "Hintergrundfarbe des Objekts",
					type: "color",
					allowEmpty: true,
					defaultValue: (item, dashboard) => {
						if (!item._isRootLayout) {
							for (let parent = item._parent; parent; parent = parent._parent) {
								if (parent.overrideOptions && parent.overrideOptions.defaultItemBackground !== undefined)
									return parent.overrideOptions.defaultItemBackground;
							}
						}
						return "";
					},
					getter: Dashboard.defaultPropertyGetter("background"),
					setter: Dashboard.defaultPropertySetter("background")
				});
			}
			else {
				properties.push({
					key: "page:background",
					group: "appearance",
					sortPrio: -9,
					name: "Seitenhintergrund",
					description: "Hintergrundfarbe der Seite",
					type: "color",
					allowEmpty: true,
					getter: Dashboard.defaultPropertyGetter("pageOptions", "background"),
					setter: Dashboard.defaultPropertySetter("pageOptions", "background")
				});
				// When changing these "page:" property keys, also update dashboard.js:cleanJSON()

				// Remove title property for root layout
				const titleIndex = properties.findIndex(p => p.key === "title");
				if (titleIndex !== -1)
					properties.splice(titleIndex, 1);
			}
		}

		// Sort all properties by display order
		const groupOrder = ["layout", "appearance", "content", "behavior", "data"];
		groupOrder.reverse();   // Unknown groups come at the end
		properties.sort((a, b) => {
			// Sort by known group order. Reversed array, index -1 comes last
			if (groupOrder.indexOf(a.group) < groupOrder.indexOf(b.group)) return 1;
			if (groupOrder.indexOf(a.group) > groupOrder.indexOf(b.group)) return -1;
			// Sort unknown groups by name
			if (a.group < b.group) return -1;
			if (a.group > b.group) return 1;
			// Advanced properties come last within a group
			if (!!a.advanced < !!b.advanced) return -1;
			if (!!a.advanced > !!b.advanced) return 1;
			// Sort properties by their sort priority (normal/advanced separately)
			if (a.sortPrio < b.sortPrio) return -1;
			if (a.sortPrio > b.sortPrio) return 1;
			// Sort properties of equal priority by name
			if (a.name < b.name) return -1;
			if (a.name > b.name) return 1;
			// Must be equal
			return 0;
		});

		if (hiddenProperties.size > 0)
			properties = properties.filter(prop => !hiddenProperties.has(type + "/" + (key ? key + "." : "") + prop.key));

		return properties;
	}

	// Creates the editor part of a property row.
	//
	// propSetToggle: The toggle button that indicates whether a value has been set for this
	//   property. The button is configured to work with this editor view.
	function createPropertyEditView(prop, propSetToggle) {
		propSetToggle.state(isAnyValueSet(prop));

		if (prop.type === "string" || prop.type === "formatted-string") {
			const el = F.c("div");
			el.style.display = "flex";
			el.style.alignItems = "center";
			const input = F.c("input");
			input.classList.add("no-border", "transparent");
			input.setAttribute("type", "text");
			input.style.flexGrow = "1";
			input.style.minWidth = "0";   // Compensate input default width, let it shrink to fit
			input.style.outline = "none";   // Compensate browser default focus style
			el.append(input);
			input.F.on("input", () => {
				propSetToggle.state(true);
				applyValue(prop, input.value);
			});
			input.F.on("keydown", event => {
				if (event.key === "Enter")
					input.blur();
			});

			let zoomButton = F.c("button");
			zoomButton.innerHTML = '<svg><path d="M0,8 L2,8 2,10 0,10Z M4,8 L6,8 6,10 4,10Z M8,8 L10,8 10,10 8,10Z"/></svg>';   // Ellipsis
			zoomButton.title = "Größeres Eingabefeld";
			el.append(zoomButton);

			zoomButton.F.on("click", async () => {
				let content = F.c("div");
				let label = F.c("div");
				label.textContent = "Text eingeben:";
				label.style.marginBottom = "4px";
				content.append(label);

				let textarea = F.c("textarea");
				textarea.value = getSameValueOrDefault(prop, "", "~");
				textarea.F.style = {
					width: "500px",
					maxWidth: "85vw",
					height: "250px",
					resize: "none"
				};
				textarea.autofocus = true;

				if (prop.type === "formatted-string") {
					textarea.classList.add("monospace");

					// Add buttons row for text formatting support
					let formatRow = F.c("div");
					formatRow.classList.add("buttons", "group", "no-top-margin");
					formatRow.style.justifyContent = "left";   // override modal's .buttons style (center)
					content.append(formatRow);

					// Inserts value at the index into a string.
					function strInsert(string, index, value) {
						return string.substring(0, index) + value + string.substring(index);
					}

					// Removes count characters at the index from a string.
					function strRemove(string, index, count) {
						return string.substring(0, index) + string.substring(index + count);
					}

					function addButton(tag, defaultParam) {
						let button = F.c("button");
						button.classList.add("narrow");
						switch (tag) {
							case "b":
								button.textContent = "F";
								button.style.fontWeight = "bold";
								button.title = "Fett";
								break;
							case "i":
								button.textContent = "K";
								button.style.fontStyle = "italic";
								button.title = "Kursiv";
								break;
							case "m":
								button.innerHTML = "<tt>M</tt>";
								button.title = "Festbreite";
								break;
							case "sub":
								button.textContent = "x₂";
								button.title = "Tiefgestellt";
								break;
							case "sup":
								button.textContent = "x²";
								button.title = "Hochgestellt";
								break;
							case "c":
								button.innerHTML = "<span style='color: #ff2200;'>A</span>";
								button.title = "Schriftfarbe";
								break;
							case "bg":
								button.innerHTML = "<span style='background: #fff000; display: inline-block; line-height: 1.25; padding: 0 3px;'>A</span>";
								button.title = "Hintergrundfarbe";
								break;
							case "s":
								button.innerHTML = "<span style='font-size: 0.7em;'>A</span>A";
								button.title = "Schriftgröße";
								break;
							case "l":
								button.textContent = "L";
								button.title = "Hyperlink";
								break;
						}
						formatRow.append(button);

						button.F.on("click", async () => {
							let selectionStart = textarea.selectionStart;
							let selectionEnd = textarea.selectionEnd;
							let beforeSelection = textarea.value.substring(0, selectionStart);
							let afterSelection = textarea.value.substring(selectionEnd);
							let beforeMatch = beforeSelection.match(new RegExp("<" + tag + "(?: ([^>]*))?>$"));
							let afterMatch = afterSelection.match(new RegExp("^</" + tag + ">"));
							let isActive = !!beforeMatch && !!afterMatch;
							let currentParam = beforeMatch ? beforeMatch[1] : null;
							let newParam;
							let removeTag = false, addTag = false;

							if (tag === "c" || tag === "bg") {
								// Color formats add or remove the tag depending on the selection of
								// a color in the color picker.
								let colorUse = tag === "bg" ? "background" : "foreground";
								let result = await F.colorPickerModal({ color: currentParam ?? defaultParam, colorUse: colorUse, allowEmpty: true });
								// Don't add or remove if the color picker was cancelled
								if (result !== undefined) {
									if (DataColor.parse(result)) {
										newParam = result;   // use the selected DataColor specification
									}
									else {
										newParam = Color(result).toHTML();   // use the selected color
									}
									removeTag = isActive;   // remove when it's there
									addTag = result !== "";   // add when a color is selected
								}
							}
							else {
								// Other formats add or remove the tag depending on whether the tag
								// is already there (no dialog appears).
								removeTag = isActive;
								addTag = !isActive;
								newParam = defaultParam;   // always use the default parameter
							}

							if (removeTag) {
								// Remove the matched tag
								textarea.value = strRemove(textarea.value, selectionEnd, afterMatch[0].length);
								textarea.value = strRemove(textarea.value, selectionStart - beforeMatch[0].length, beforeMatch[0].length);
								// Update selection indices, also for following adding of tags
								selectionStart -= beforeMatch[0].length;
								selectionEnd -= beforeMatch[0].length;
							}
							if (addTag) {
								// Add a new tag (with parameter)
								let openTag = "<" + tag + (newParam ? " " + newParam : "") + ">";
								let closeTag = "</" + tag + ">";
								textarea.value = strInsert(textarea.value, selectionEnd, closeTag);
								textarea.value = strInsert(textarea.value, selectionStart, openTag);
								// Update selection indices
								selectionStart += openTag.length;
								selectionEnd += openTag.length;
							}
							// Apply new selection after adding/removing tags
							textarea.setSelectionRange(selectionStart, selectionEnd);
							textarea.focus();
						});
					}

					addButton("b");
					addButton("i");
					addButton("m");
					addButton("sub");
					addButton("sup");
					addButton("c", "red");
					addButton("bg", "yellow");
					addButton("s", "1.8");
					addButton("l", "https://");
				}

				content.append(textarea);

				let modalPromise = F.modal({
					content: content,
					buttons: [
						{ text: "OK", icon: "fas fa-check", className: "default", result: true },   // TODO: Font Awesome dependency
						{ text: "Abbrechen", className: "transparent", result: false }
					]
				});
				let resultOverride;
				textarea.F.on("keydown", event => {
					if (event.key === "Enter" && event.ctrlKey && !event.shiftKey) {
						resultOverride = true;
						modalPromise.cancel();
					}
				});
				let result = await modalPromise;

				if (result || resultOverride) {
					let val = textarea.value;
					if (val.match(/^ +$/))
						val = " ";
					else
						val = val.trim();
					applyValue(prop, val);
					updateInput();
				}
			});

			const updateInput = () => {
				propSetToggle.state(isAnyValueSet(prop));
				const val = getSameValueOrDefault(prop, "", "~");
				input.value = val;
				if (val.includes("\n")) {
					input.readonly = true;
					input.title = "Mehrzeiliger Text";
					input.F.on("click.multiline", () => zoomButton.click());
				}
				else {
					input.readonly = false;
					input.title = "";
					input.F.off("click.multiline");
				}
			};
			updateInput();
			propSetToggle.addHandlers(() => input.focus(), updateInput);
			return el;
		}
		else if (prop.type === "number" || prop.type === "timespan-seconds") {
			const correctValue = value => {
				if (prop.integer)
					value = Math.round(value);
				else
					value = parseFloat(value.toFixed(10));   // Correct rounding errors
				if (prop.min !== undefined && value < prop.min)
					value = prop.min;
				if (prop.max !== undefined && value > prop.max)
					value = prop.max;
				if (prop.type === "timespan-seconds" && value <= 0)
					value = 1;
				return value;
			};

			let unitButton, unitFactor = 1;
			const el = F.c("div");
			el.style.display = "flex";
			el.style.alignItems = "center";
			const input = F.c("input");
			input.classList.add("no-border", "transparent");
			input.setAttribute("type", "text");
			input.style.flexGrow = "1";
			input.style.minWidth = "0";   // Compensate input default width, let it shrink to fit
			input.style.outline = "none";   // Compensate browser default focus style
			el.append(input);
			input.F.on("input", () => {
				updateButtons();
				propSetToggle.state(true);
				if (input.value)
					applyValue(prop, correctValue(GraphicTools.parseNumber(input.value)) * unitFactor);
				else
					applyValue(prop, undefined);
			});
			input.F.on("blur", () => {
				if (input.value && input.value !== "~") {
					let value = GraphicTools.parseNumber(input.value);
					if (!isNaN(value)) {
						let newValue = correctValue(value);
						if (newValue !== value) {
							input.value = GraphicTools.formatNumber(newValue, -15);
							propSetToggle.state(true);
							applyValue(prop, newValue * unitFactor);
						}
					}
				}
			});

			// Add unit display/selection
			if (prop.type === "timespan-seconds") {
				unitButton = F.c("button");
				unitButton.title = "Anklicken zum Erhöhen, mit Umschalt-Taste zum Verringern";
				el.append(unitButton);
				unitButton.F.on("click", event => {
					// Cycle through all time units
					let index = timeUnits.findIndex(u => u[0] === unitFactor);
					if (event.shiftKey) {
						index--;
						if (index < 0)
							index = timeUnits.length - 1;
					}
					else {
						index++;
						if (index >= timeUnits.length)
							index = 0;
					}
					// Update the button and value
					unitButton.textContent = timeUnits[index][1];
					unitFactor = timeUnits[index][0];
					propSetToggle.state(true);
					let value = GraphicTools.parseNumber(input.value);
					applyValue(prop, value * unitFactor);
				});
			}
			else if (prop.unit) {
				const unitSpan = F.c("span");
				unitSpan.style.marginRight = "4px";
				unitSpan.textContent = prop.unit;
				el.append(unitSpan);
			}

			const decButton = F.c("button");
			//decButton.innerHTML = '<svg><path d="M1,2 L5,9 L9,2Z"/></svg>';   // Triangle upwards
			decButton.innerHTML = '<svg><path d="M1,4 L9,4 9,6 1,6Z"/></svg>';   // Minus
			decButton.tabIndex = "-1";
			el.append(decButton);
			const incButton = F.c("button");
			//incButton.innerHTML = '<svg><path d="M1,8 L5,1 L9,8Z"/></svg>';   // Triangle downwards
			incButton.innerHTML = '<svg><path d="M4,1 L6,1 6,4 9,4 9,6 6,6 6,9 4,9 4,6 1,6 1,4 4,4Z"/></svg>';   // Plus
			incButton.tabIndex = "-1";
			el.append(incButton);

			let buttonInterval, buttonCount;
			const step = offset => {
				buttonCount++;
				let value = GraphicTools.parseNumber(input.value);
				if (isNaN(value))
					value = offset < 0 ? prop.min : prop.max;
				if (value === undefined)
					value = 0;
				if (prop.factor > 1) {
					if (offset > 0)
						value *= prop.factor;
					else if (offset < 0)
						value /= prop.factor;
					if (!isNaN(prop.factorDecimals)) {
						const roundFactor = Math.pow(10, prop.factorDecimals);
						value = Math.round(value * roundFactor) / roundFactor;

						// Since we round each step, the factors might not add up well.
						// If we're only off by 1 in the last decimal, round to integers to fix this.
						let value2 = Math.round(value);
						if (Math.abs(value - value2) <= Math.pow(10, -prop.factorDecimals) * 1.01)
							value = value2;
					}
				}
				else {
					let baseStep = prop.step || 1;
					let largeStep = (prop.largeStep || 10 * baseStep);
					if (buttonCount <= 5)   // perform single step
						value += baseStep * offset;
					else if (buttonCount === 6)   // jump to first complete large step
						value += (largeStep - (5 * baseStep)) * offset;
					else   // perform large step
						value += largeStep * offset;
				}
				value = correctValue(value);
				input.value = GraphicTools.formatNumber(value, -10);
				propSetToggle.state(true);   // new state required in updateButtons()
				updateButtons();
				applyValue(prop, value * unitFactor);
			};
			decButton.F.on("pointerdown", event => {
				event.preventDefault();
				buttonCount = 0;
				step(-1);
				buttonInterval = setInterval(() => step(-1), 400);
			});
			decButton.F.on("pointerup", () => {
				clearInterval(buttonInterval);
			});
			decButton.F.on("pointerleave", () => {
				clearInterval(buttonInterval);
			});
			incButton.F.on("pointerdown", event => {
				event.preventDefault();
				buttonCount = 0;
				step(1);
				buttonInterval = setInterval(() => step(1), 400);
			});
			incButton.F.on("pointerup", () => {
				clearInterval(buttonInterval);
			});
			incButton.F.on("pointerleave", () => {
				clearInterval(buttonInterval);
			});

			const updateButtons = () => {
				if (propSetToggle.state()) {
					let value = GraphicTools.parseNumber(input.value);
					if (prop.min !== undefined)
						decButton.disabled = value <= prop.min;
					if (prop.max !== undefined)
						incButton.disabled = value >= prop.max;
					// If a button became disabled while pressed, it won't send a release event, so we
					// have to stop the timer here. If a button is disabled from another event, no
					// button was pressed, so stopping the timer doesn't hurt here.
					if (decButton.disabled || incButton.disabled)
						clearInterval(buttonInterval);
				}
				else {
					decButton.disabled = false;
					incButton.disabled = false;
				}
			};
			const updateInput = () => {
				propSetToggle.state(isAnyValueSet(prop));
				let value = getSameValueOrDefault(prop, "", "~");
				if (prop.type === "timespan-seconds") {
					let index = 0;
					if (value > 0) {
						// Find the last unit index that fits the value
						for (index = timeUnits.length - 1; index >= 0; index--) {
							if (value % timeUnits[index][0] === 0)
								break;
						}
						if (index < 0)
							index = 0;   // No match, not a full second, show as fractional seconds
					}
					unitButton.textContent = timeUnits[index][1];
					unitFactor = timeUnits[index][0];
					input.value = GraphicTools.formatNumber(value / unitFactor, -10);
				}
				else {
					input.value = GraphicTools.formatNumber(value, -10);
				}
			};
			updateInput();
			updateButtons();   // needs input.value
			input.F.on("keydown", event => {
				if (event.key === "Enter") {
					input.blur();
				}
				if (event.key === "ArrowUp") {
					event.preventDefault();
					buttonCount = 0;
					step(1);
				}
				if (event.key === "ArrowDown") {
					event.preventDefault();
					buttonCount = 0;
					step(-1);
				}
			});
			propSetToggle.addHandlers(
				() => { input.focus(); updateButtons(); },
				() => { updateInput(); updateButtons(); });
			return el;
		}
		else if (prop.type === "color") {
			const el = F.c("div");
			el.F.style = {
				display: "flex",
				alignItems: "center",
				cursor: "pointer"
			};
			el.title = "Zum Ändern anklicken";

			const preview = F.c("span");
			preview.F.style = {
				flexShrink: "0",
				display: "inline-block",
				width: "16px",
				height: "16px",
				marginRight: "6px",
				border: "1px solid black"
			};
			el.append(preview);

			const label = F.c("span");
			label.F.style = {
				flexGrow: "1",
				overflow: "hidden",
				textOverflow: "ellipsis"
			};
			el.append(label);

			const colorUse = prop.key.toLowerCase().includes("background") ? "background" : "foreground";

			el.F.on("click", async () => {
				// Remember dark theme now, it may change during colour selection
				const isDark = dashboard.prefersDark();
				let [lightColor, darkColor] = preview.dataset.color.split(";").map(c => c.trim().toLowerCase());
				let color = isDark && darkColor !== undefined ? darkColor : lightColor;

				let result = await F.colorPickerModal({
					color: color,
					colorUse: colorUse,
					withAlpha: true,
					allowEmpty: prop.allowEmpty,
					separateDark: isDark || darkColor !== undefined,
					separateDarkChecked: darkColor !== undefined
				});
				let useSeparateDark = false;
				if (typeof result === "object") {
					useSeparateDark = !!result.separateDark;
					result = result.color;
				}

				if (result !== undefined) {
					if (useSeparateDark) {
						// Separate colours shall be used.
						// Only update one colour if two are already set, or add the new dark colour.
						if (isDark) {
							darkColor = result;
						}
						else {
							lightColor = result;
						}
						result = lightColor + ";" + darkColor;
					}
					// Else, only keep the selected colour for light and dark theme.

					applyValue(prop, result);
					updateEditor();
				}
			});

			const updateEditor = () => {
				propSetToggle.state(isAnyValueSet(prop));
				const value = getSameValueOrDefault(prop, "", null);
				if (value === null) {
					preview.dataset.color = "";
					preview.style.backgroundColor = "";
					label.textContent = "Mehrere Werte";
				}
				else {
					preview.dataset.color = value;

					let [lightColor, darkColor] = value.split(";").map(c => c.trim().toLowerCase());
					let color = dashboard.isDark() && darkColor !== undefined ? darkColor : lightColor;
					// TODO: Update editor on darkthemechange but avoid keeping too many forwarded events that may never be used
					// - Also affects itemSummary for list views, when they contain a colour value

					if (color === "") {
						preview.style.backgroundColor = "";
					}
					else {
						let dc = DataColor.parseGetColor(color, colorUse.substring(0, 1), dashboard.isDark());
						if (dc) {
							preview.style.backgroundColor = dc;
						}
						else {
							preview.style.backgroundColor = color;
						}
					}
					label.textContent = GraphicTools.describeColor(color);
				}
			};
			updateEditor();
			propSetToggle.addHandlers(null, updateEditor);
			return el;
		}
		else if (prop.type === "boolean") {
			const el = F.c("div");
			const toggleContainer = F.c("div");
			el.append(toggleContainer);
			toggleContainer.F.toggleSwitch();
			const toggle = toggleContainer.F.toggleSwitch;
			let updatingToggle = false;
			toggleContainer.F.on("change", () => {
				if (!updatingToggle) {
					propSetToggle.state(true);
					applyValue(prop, toggle.state);
				}
			});

			const updateToggle = () => {
				propSetToggle.state(isAnyValueSet(prop));
				toggle.state = getSameValueOrDefault(prop, false, null);
			};
			updatingToggle = true;
			updateToggle();
			updatingToggle = false;
			propSetToggle.addHandlers(null, updateToggle);
			return el;
		}
		else if (prop.type === "enum") {
			const el = F.c("div");
			el.classList.add("enum-buttons");
			const updateButtons = () => {
				propSetToggle.state(isAnyValueSet(prop));
				for (let button of el.children) {
					const value = getSameValueOrDefault(prop, null, null);
					button.classList.toggle("active", button.dataset.value === value);
				}
			};
			prop.options.forEach(opt => {
				const button = F.c("button");
				if (opt.imageSVG) {
					let svg = F(opt.imageSVG).first;
					svg.classList.add("option-icon");
					svg.F.style = {
						width: "16px",
						height: "16px",
						verticalAlign: "-3px"
					};
					button.append(svg);
				}
				else {
					button.textContent = opt.label;
				}
				if (opt.description)
					button.title = opt.description;
				button.dataset.value = opt.value;
				el.append(button);
				button.F.on("click", () => {
					applyValue(prop, opt.value);
					updateButtons();
				});
			});
			updateButtons();
			propSetToggle.addHandlers(null, updateButtons);
			return el;
		}
		else if (prop.type === "source") {
			const el = F.c("div");
			let baseTitle;
			if (sourceHandler) {
				el.F.style = {
					cursor: "pointer"
				};
				baseTitle = "Zum Ändern anklicken";

				el.F.on("click", async () => {
					if (sourceHandler) {
						let result = await sourceHandler(editObjects, prop.key);
						if (result) {
							applyValue(prop, result);
							updateEditor();
						}
					}
				});
			}
			else {
				baseTitle = "Änderung nicht unterstützt";
			}

			const updateEditor = async () => {
				propSetToggle.state(isAnyValueSet(prop));
				let value = getSameValueOrDefault(prop, null, "~");
				let title = baseTitle;
				if (value && value !== "~") {
					// Use value as ID and show it in the tooltip
					title = "ID: " + value + "\n" + title;
					if (sourceDescriptionProvider) {
						let promise = sourceDescriptionProvider(value);
						el.textContent = "Aktualisiere …";
						let name = await promise;
						if (name)
							value = name;
						// Prepend ID with description name in the tooltip
						title = value + "\n" + title;
					}
				}
				if (!value)
					value = prop.emptyDisplayValue ?? "(Keine Auswahl)";
				el.title = title;
				el.textContent = value;
			};
			updateEditor();
			propSetToggle.addHandlers(null, updateEditor);
			return el;
		}
		else if (prop.type === "dashboard") {
			const el = F.c("div");
			if (dashboardHandler) {
				el.F.style = {
					cursor: "pointer"
				};
				el.title = "Zum Ändern anklicken";

				el.F.on("click", async () => {
					if (dashboardHandler) {
						let result = await dashboardHandler(editObjects, prop.key);
						if (result) {
							applyValue(prop, result);
							updateEditor();
						}
					}
				});
			}
			else {
				el.title = "Änderung nicht unterstützt";
			}

			const updateEditor = async () => {
				propSetToggle.state(isAnyValueSet(prop));
				let value = getSameValueOrDefault(prop, null, "~");
				if (value && value !== "~" && dashboardDescriptionProvider) {
					let promise = dashboardDescriptionProvider(value);
					el.textContent = "Aktualisiere …";
					let name = await promise;
					if (name)
						value = name;
				}
				if (!value)
					value = prop.emptyDisplayValue ?? "(Keine Auswahl)";
				el.textContent = value;
			};
			updateEditor();
			propSetToggle.addHandlers(null, updateEditor);
			return el;
		}
		else if (prop.type === "custom") {
			const el = F.c("div");
			if (prop.editor) {
				el.F.style = {
					cursor: "pointer"
				};
				el.title = "Zum Ändern anklicken";

				el.F.on("click", async () => {
					if (prop.editor) {
						let result = await prop.editor(dashboard, editObjects, prop);
						if (result !== null) {
							applyValue(prop, result);
							updateEditor();
						}
					}
				});
			}
			else {
				el.title = "Änderung nicht unterstützt";
			}

			const updateEditor = async () => {
				propSetToggle.state(isAnyValueSet(prop));
				let value = getSameValueOrDefault(prop, null, "~");
				if (value && value !== "~" && prop.displayValue) {
					let promise = prop.displayValue(dashboard, value);
					el.textContent = "Aktualisiere …";
					let name = await promise;
					if (name)
						value = name;
				}
				if (!value)
					value = prop.emptyDisplayValue ?? "(Keine Auswahl)";
				el.textContent = value;
			};
			updateEditor();
			propSetToggle.addHandlers(null, updateEditor);
			return el;
		}
		else if (prop.type === "array") {
			if (editObjects.length > 1) {
				const el = F.c("div");
				el.textContent = "~";
				return el;
			}
			const el = F.c("div");
			const updateView = () => {
				const value = prop.getter(editObjects[0]);
				const svg = '<svg width="13" height="10"><path d="M0,4 L4,4 4,2 8,5 4,8 4,6 0,6Z" fill="#c0c0c0"/></svg>';
				if (value)
					el.innerHTML = svg + value.length + (value.length === 1 ? " Element" : " Elemente");
				else
					el.innerHTML = svg + "0 Elemente";
			};
			updateView();

			el.style.cursor = "pointer";
			el.F.on("click", () => {
				propKeys.push(prop.key);
				updateProperties();
			});
			propSetToggle.addHandlers(
				null,
				updateView,
				// Confirm only if there is a list and it has items
				() => { let list = prop.getter(editObjects[0]); return !!(list && list.length); });
			return el;
		}
		else {
			// Unknown property type
			const el = F.c("div");
			el.textContent = getSameValueOrDefault(prop, "", "~");
			return el;
		}
	}

	// Determines the real default value of a property for a specific item.
	function getDefaultValue(prop, item) {
		if (typeof prop.defaultValue === "function") {
			return prop.defaultValue(item, dashboard);
		}
		return prop.defaultValue;
	}

	// Determines whether any selected item has the property value set.
	function isAnyValueSet(prop) {
		return editObjects.some(o => prop.getter(o) !== undefined);
	}

	// Determines whether all selected items have the same property value (set or default).
	function isSameValue(prop) {
		let value = prop.getter(editObjects[0]);
		if (value === undefined)
			value = getDefaultValue(prop, editObjects[0]);
		for (let i = 1; i < editObjects.length; i++) {
			let otherValue = prop.getter(editObjects[i]);
			if (otherValue === undefined)
				otherValue = getDefaultValue(prop, editObjects[i]);
			if (otherValue !== value)
				return false;
		}
		return true;
	}

	// Returns the same set or default value of all selected items, or a replacement value for
	// inconsistent values among the items.
	function getSameValueOrDefault(prop, unsetValue, multiValue) {
		if (!isSameValue(prop))
			return multiValue;

		let value = prop.getter(editObjects[0]);
		if (value === undefined)
			value = getDefaultValue(prop, editObjects[0]);
		if (value === undefined)
			value = unsetValue;
		return value;
	}

	// Applies a property value to all selected items.
	function applyValue(prop, value) {
		//console.log("applyValue", prop, "=", value);
		let needRelayout =
			prop.key === "hidden" ||
			prop.key.includes(":") ||
			selectedItems.some(i => !i._redraw);
		editObjects.forEach(o => {
			const val = typeof value === "function" ? value(o) : value;
			prop.setter(o, val);
			if (parentObjects.length > 1) {
				// We're in a subobject path, only one item can be selected
				changeHandlers.forEach(handler => handler(parentObjects, prop.key, val));
			}
			else {
				// Main level, multiple items can be selected, there are no parents
				changeHandlers.forEach(handler => handler([o], prop.key, val));
			}
		});
		let didRelayout = false;
		const redrawRecursive = prop.key.substring(0, 8) === "options:";
		if (needRelayout) {
			if (redrawRecursive)
				dashboard.setOptions();   // Re-apply existing options, also considers root layout override options
			dashboard.relayout();
			didRelayout = true;
		}
		needRelayout = false;
		selectedItems.forEach(i => {
			if (i._redraw)
				needRelayout |= i._redraw(redrawRecursive) === false;
			tree.updateItem(i);
		});
		if (needRelayout) {
			dashboard.relayout();
			didRelayout = true;
		}
		if (prop.affectsData && !didRelayout) {
			selectedItems.forEach(i => {
				i._clearData?.();
			});
			dashboard.updateData();
		}

		// Update properties, some might now be inactive/active
		inactiveProperties.forEach(update => update());

		// Update default values for unset properties.
		// Don't update properties if we came here from updating a property already. This would
		// result in an endless recursion (even across at least 2 properties with a dynamic default
		// value). And it's totally unnecessary because default value functions are never affected
		// by the output of another such function but only from actually set values.
		if (!isUpdatingDynamicDefaults) {
			isUpdatingDynamicDefaults = true;
			dynamicDefaultProperties.forEach(update => update());
			isUpdatingDynamicDefaults = false;
		}
	}
}

// Formats a timespan value in seconds to longer intervals.
DashboardEditor.formatTimeSpan = seconds => {
	let index = 0;
	if (seconds > 0) {
		// Find the last unit index that fits the value
		for (index = timeUnits.length - 1; index >= 0; index--) {
			if (seconds % timeUnits[index][0] === 0)
				break;
		}
		if (index < 0)
			index = 0;   // No match, not a full second, show as fractional seconds
	}
	return (seconds / timeUnits[index][0]) + " " + timeUnits[index][1];
};

// Adds a function that returns editor properties for a plugin. If a function has already been added
// for the plugin, the new function is added and all of them will be called.
//
// pluginType: The plugin type name.
// getProperties: The function that returns properties. It is called with the parent property keys
//   concatenated with a ".".
DashboardEditor.addPluginProperties = (pluginType, getProperties) => {
	if (!dashboardPluginProperties[pluginType]) {
		dashboardPluginProperties[pluginType] = [];
	}
	dashboardPluginProperties[pluginType].push(getProperties);
};
