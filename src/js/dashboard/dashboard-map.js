//const defaultMapStyle = "mapbox://styles/mapbox/streets-v11";
//const defaultMapStyle = "mapbox://styles/ygoe/cknkuudni0z4q17pmz4qp8pvt";
const defaultMapStyle = "mapbox://styles/mapbox/light-v11";
const defaultDarkMapStyle = "mapbox://styles/mapbox/dark-v11";
const mapboxVersion = "3.9.3";

const itemType = "map";

// Items within a map layout have the following additional keys:
// - _updateLayout: This is set to a function to call when the map position has changed and the element should be updated on the map.
let mapDashboardPlugin = {
	// Gets the dashboard item type.
	type: itemType,

	// Gets a value indicating whether the item is a dashboard layout.
	isLayoutType: true,

	// Adds a new dashboard item to a container element.
	//
	// container: The HTML element.
	// item: The item definition. An object with the following keys, in addition to the default dashboard keys:
	// - lat: The view's initial latitude.
	// - lng: The view's initial longitude.
	// - zoom: The map initial zoom value.
	// - style: The map style name.
	// options: The current dashboard options.
	// dashboard: The managing Dashboard instance.
	addItem: (container, item, options, dashboard) => {
		container.classList.add("no-frontfire");

		// Create copy of options object
		const newOptions = Object.assign({}, options, item.overrideOptions, { hideLinkIcons: true });

		// Create outer border
		let padding = 0;
		let titleBox;
		let innerContainer, isNewInnerContainer;
		if (item._innerContainer) {
			innerContainer = item._innerContainer;
			isNewInnerContainer = false;
		}
		else {
			innerContainer = document.createElement("div");
			item._innerContainer = innerContainer;
			isNewInnerContainer = true;
		}
		innerContainer.classList.add("map-item-inner");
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
			titleBox = document.createElement("div");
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
			padding = newOptions.itemSpacing + (item.border ? 1 : 0);
		}
		else {
			innerContainer.style.padding = "";
		}
		container.appendChild(innerContainer);

		let mapContainer, map;
		item._setMap = theMap => {
			map = theMap;
		};

		if (isNewInnerContainer) {
			mapContainer = document.createElement("div");
			mapContainer.classList.add("map-container", "no-dark-class");
			mapContainer.style.height = (container.offsetHeight - (titleBox ? titleBox.offsetHeight : 0) - 2 * padding) + "px";
			innerContainer.appendChild(mapContainer);

			loadScript(`https://api.mapbox.com/mapbox-gl-js/v${mapboxVersion}/mapbox-gl.js`, `https://api.mapbox.com/mapbox-gl-js/v${mapboxVersion}/mapbox-gl.css`)
				.then(() => {
					createMap(item, mapContainer, newOptions, dashboard);
				})
				.catch(error => {
					// Already logged
				});
		}
		else {
			// Find previously created elements and update them
			mapContainer = innerContainer.querySelector("div.map-container");
			mapContainer.style.height = (container.offsetHeight - (titleBox ? titleBox.offsetHeight : 0) - 2 * padding) + "px";
			mapContainer._isMouseButtonPressed = false;

			map = item._map;
			map?.resize();
			setupMap(item, newOptions, dashboard);
		}

		item._setOptions = newOptions => {
			options = newOptions;
		};
		item._resize = () => {
			mapContainer.style.height = (container.offsetHeight - (titleBox ? titleBox.offsetHeight : 0) - 2 * padding) + "px";
			map?.resize();
		};
		item._releaseItems = () => {
			// Map markers are recreated each time the map is added to the layout. Markers for
			// removed child items are cleared that way. Since that also removes the content element
			// from the document, it must be done before a child item might have been added in
			// another layout (before this map) so that it won't be deleted from its new parent
			// again.
			if (item._mapMarkers) {
				item._mapMarkers.forEach(m => m.remove());
			}
			for (let child of item.items) {
				child._releaseItems && child._releaseItems();
			}
		};
		item._remove = () => {
			for (let child of item.items) {
				child._remove && child._remove();
			}
			map?.remove();
		};
		item._redraw = recursive => {
			map?.flyTo({
				center: [item.lng !== undefined ? item.lng : 11, item.lat !== undefined ? item.lat : 49.5],
				zoom: item.zoom || 9,
			});
			map?.setStyle(options.dark ? item.darkStyle || defaultDarkMapStyle : item.style || defaultMapStyle);
			map?.setProjection(item.globeProjection ? "globe" : "mercator");
			fixMapStyles(mapContainer, options);

			if (recursive) {
				for (let child of item.items) {
					child._redraw && child._redraw(recursive);
				}
			}
			return false;   // Request additional dashboard relayout
		};
		item._setEditMode = editMode => {
			item._editMode = editMode;
		};
		item._onDrag = (draggedItems, x, y) => {
			if (!map) return;
			const mapRect = mapContainer.getBoundingClientRect();
			const point = map.unproject([x - mapRect.left - window.scrollX, y - mapRect.top - window.scrollY]);
			draggedItems.forEach(child => {
				child[itemType + ":lng"] = point.lng;
				child[itemType + ":lat"] = point.lat;
			});
			return {
				top: y - 10,
				height: 20,
				left: x - 10,
				width: 20,
				opacity: 0.4,
				borderRadius: "10px"
			};
		};
		item._initItemProperties = child => {
			if (!map) return;
			//console.debug("DashboardMap _initItemProperties child:", child);
			const mapCenter = map.getCenter();
			child[itemType + ":lng"] = mapCenter.lng;
			child[itemType + ":lat"] = mapCenter.lat;
		};
		item._forgetItem = child => {
			const node = child._node;
			if (node) {
				node.removeEventListener("pointerdown", markerPointerDown);
				node.removeEventListener("pointerup", markerPointerUp);
				node.removeEventListener("pointercancel", markerPointerUp);
				node.removeAttribute("title");
			}
			child._mapMarker && child._mapMarker.remove();
			delete child._mapMarker;
			delete child._updateLayout;
			delete child._parent;
		};
		dashboard.addDefaultEditModeBehavior(item, container);
	}
};

function isNumber(x) {
	return typeof x === "number" && !isNaN(x);
}

function createMap(item, mapContainer, newOptions, dashboard) {
	// See also: https://github.com/mapbox/mapbox-gl-js/pull/11733
	let mapLocale = {
		//"ScrollZoomBlocker.CtrlMessage": "Hold the Ctrl key while scrolling to zoom the map",
		//"ScrollZoomBlocker.CmdMessage": "Hold the ⌘ key while scrolling to zoom the map",
		"ScrollZoomBlocker.CtrlMessage": "Zoomen der Karte mit gedrückter Strg-Taste",
		"ScrollZoomBlocker.CmdMessage": "Zoomen der Karte mit gedrückter ⌘-Taste",
		"TouchPanBlocker.Message": "Verschieben der Karte mit zwei Fingern",
		"NavigationControl.ZoomIn": "Vergrößern",
		"NavigationControl.ZoomOut": "Verkleinern",
		"AttributionControl.ToggleAttribution": "Copyright zeigen"
	};

	let map;
	try {
		mapboxgl.accessToken = Dashboard.mapboxAccessToken;

		// Create the map
		map = new mapboxgl.Map({
			container: mapContainer,
			locale: mapLocale,
			style: newOptions.dark ? item.darkStyle || defaultDarkMapStyle : item.style || defaultMapStyle,
			center: [item.lng !== undefined ? item.lng : 11, item.lat !== undefined ? item.lat : 49.5],
			zoom: item.zoom || 9,
			touchPitch: false,
			dragRotate: false,
			attributionControl: false,
			projection: item.globeProjection ? "globe" : "mercator",
			cooperativeGestures: true,
			testMode: !mapboxgl.accessToken,
			//preserveDrawingBuffer: true
		});
	}
	catch (error) {
		// Already logged, also show a message to the user
		mapContainer.style.padding = "10px";
		mapContainer.style.display = "flex";
		mapContainer.style.justifyContent = "center";
		mapContainer.style.alignItems = "center";
		mapContainer.style.textAlign = "center";
		mapContainer.style.whiteSpace = "pre-wrap";
		mapContainer.textContent = "❌\nDie Kartenansicht konnte nicht geladen werden.\n" + error.message;
		return;
	}
	try {
		item._setMap(map);
		map.touchZoomRotate.disableRotation();
		map.addControl(new mapboxgl.NavigationControl({
			showCompass: false
		}));
		map.addControl(new mapboxgl.ScaleControl(), "bottom-right");
		map.addControl(new mapboxgl.AttributionControl({
			compact: true
		}));
		item._map = map;

		fixMapStyles(mapContainer, newOptions);

		// Stop click events on a map control from propagating to avoid item selection in the
		// dashboard editor
		mapContainer.addEventListener("click", e => {
			if (e.target.closest(".mapboxgl-control-container"))
				e.stopPropagation();
		});

		// Don't show a color outline around the map after tapping on it (Chrome/Android)
		const noFocusOutlineStyle = "canvas.mapboxgl-canvas:focus { outline: none !important; }";
		let styleElement = document.getElementById("mapbox-focus-style");
		if (!styleElement) {
			styleElement = document.createElement("style");
			styleElement.appendChild(document.createTextNode(noFocusOutlineStyle));
			document.getElementsByTagName("head")[0].appendChild(styleElement);
		}

		setupMap(item, newOptions, dashboard);
	}
	catch (error) {
		console.error(error);
	}
}

function fixMapStyles(mapContainer, newOptions) {
	// Fix for global box-sizing: border-box (mapbox/mapbox-gl-js#10585)
	mapContainer.querySelector("div.mapboxgl-ctrl-attrib.mapboxgl-compact").style.boxSizing = "content-box";
	// Make scale control more compact
	mapContainer.querySelector("div.mapboxgl-ctrl-scale").style.lineHeight = "130%";
	mapContainer.querySelector("div.mapboxgl-ctrl-scale").style.paddingBottom = "1.5px";
	// Decrease map logo and scale opacity a bit
	mapContainer.querySelector("div.mapboxgl-ctrl a.mapboxgl-ctrl-logo").style.opacity = newOptions.dark ? "0.2" : "0.6";
	mapContainer.querySelector("div.mapboxgl-ctrl-scale").style.backgroundColor = newOptions.dark ? "rgb(0, 0, 0, 0.5)" : "rgb(255, 255, 255, 0.65)";
	mapContainer.querySelector("div.mapboxgl-ctrl-scale").style.borderColor = newOptions.dark ? "rgb(255, 255, 255, 0.4)" : "rgb(0, 0, 0, 0.7)";
	mapContainer.querySelector("div.mapboxgl-ctrl-scale").style.color = newOptions.dark ? "rgb(255, 255, 255, 0.7)" : "black";
	// Improve touch-pan and scroll-zoom blocker messages
	let modifyBlocker = name => {
		let element = mapContainer.querySelector("div.mapboxgl-" + name + "-blocker");
		element.style.background = "rgb(0, 0, 0, 0.4)";
		element.style.padding = "0 2rem";
		element.style.fontSize = "1.6em";
		element.style.lineHeight = "1.3";
		element.style.textShadow = "0 0 0.25em black";
	};
	modifyBlocker("touch-pan");
	modifyBlocker("scroll-zoom");
	// Invert zoom buttons in dark theme
	mapContainer.querySelector("div.mapboxgl-ctrl-group").style.filter = newOptions.dark ? "invert(1)" : "";
	mapContainer.querySelector("button.mapboxgl-ctrl-zoom-out").style.borderTopColor = newOptions.dark ? "#999" : "";   // will be inverted by filter, see above
	// Remove contrast of attribution in dark theme
	mapContainer.querySelector("div.mapboxgl-ctrl-attrib").style.opacity = newOptions.dark ? "0.6" : "";
}

function setupMap(item, newOptions, dashboard) {
	const markerPointerDown = e => {
		if (item._editMode) {
			e.stopPropagation();   // Don't trigger this event for parent items/elements also
			item._isMarkerPointerDown = true;
			item._map.dragPan.disable();
		}
	};
	const markerPointerUp = e => {
		if (item._editMode) {
			item._isMarkerPointerDown = false;
			item._map.dragPan.enable();
		}
	};

	item._mapMarkers = [];
	let map = item._map;
	if (map) {
		for (let child of item.items || []) {
			//console.debug("DashboardMap addItem child:", child);
			let isNewChild = false;
			if (child._parent && child._parent !== item) {
				child._parent._forgetItem && child._parent._forgetItem(child);
				isNewChild = true;
			}
			child._parent = item;

			if (child.hidden)
				continue;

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
			//console.debug("DashboardMap addItem isNewNode:", isNewNode, "isNewChild:", isNewChild);
			if (isNewNode || isNewChild) {
				node.addEventListener("pointerdown", markerPointerDown);
				node.addEventListener("pointerup", markerPointerUp);
				node.addEventListener("pointercancel", markerPointerUp);
			}
			node.classList.add("map-item-child");
			node.style.width = (child[itemType + ":width"] || 50) + "px";
			node.style.height = (child[itemType + ":height"] || 50) + "px";
			const tooltip = child[itemType + ":tooltip"];
			if (tooltip)
				node.setAttribute("title", tooltip);
			else
				node.removeAttribute("title");
			node.dashboardItem = child;
			child._node = node;

			const marker = new mapboxgl.Marker({
				element: node,
				rotationAlignment: child[itemType + ":horizonAlignment"] ? 'horizon' : 'viewport',
			});
			if (isNumber(child[itemType + ":lng"]) && isNumber(child[itemType + ":lat"])) {
				marker.setLngLat([child[itemType + ":lng"], child[itemType + ":lat"]]);
				marker.addTo(map);
			}
			if (isNumber(child._lng) && isNumber(child._lat)) {
				marker.setLngLat([child._lng, child._lat]);
				marker.addTo(map);
			}
			item._mapMarkers.push(marker);
			child._mapMarker = marker;
			child._updateLayout = () => {
				if (isNumber(child._lng) && isNumber(child._lat)) {
					marker.setLngLat([child._lng, child._lat]);
					marker.addTo(map);

					if (item._history && item._history.length > 0) {
						// TODO: Add line to map, remove existing line
						// Animate GeoJSON data: https://docs.mapbox.com/mapbox-gl-js/example/animate-point-along-line/
						// Color gradient: https://docs.mapbox.com/mapbox-gl-js/example/line-gradient/
					}
				}
				else {
					marker.remove();
				}

				// Remove the highlighting because the item could have been moved away from the
				// pointer. If it's still under the pointer, it will be highlighted automatically
				// again.
				dashboard.highlightItem(child, false);
			};
			// TODO: Add popup to marker and show details instead of link: https://docs.mapbox.com/mapbox-gl-js/example/set-popup/

			if (isNewNode) {
				//console.debug("DashboardMap addItem dashboard.addItem container:", node, "item:", child, "options:", newOptions);
				dashboard.addItem(node, child, newOptions);
			}
			else {
				child._setOptions && child._setOptions(newOptions);
				child._resize && child._resize();
			}

			if (child._anchor) {
				marker.setOffset(child._anchor.map(x => -x));   // Mirror anchor to offset
			}
		}
	}
}

async function loadScript(jsURL, cssURL) {
	const headElement = document.getElementsByTagName("head")[0];
	const jsPromise = new Promise(resolve => {
		const scriptElement = document.createElement("script");
		scriptElement.onload = () => resolve();
		scriptElement.src = jsURL;
		headElement.appendChild(scriptElement);
	});
	const cssPromise = new Promise(resolve => {
		const styleElement = document.createElement("link");
		styleElement.onload = () => resolve();
		styleElement.rel = "stylesheet";
		styleElement.href = cssURL;
		headElement.appendChild(styleElement);
	});
	return Promise.all([jsPromise, cssPromise]);
}

Dashboard.addPlugin(mapDashboardPlugin);
