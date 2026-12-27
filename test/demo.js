// Reference for the integration into a host page, with generated data from a fake RMP client. Add
// the parameter "rmp=1" to the page URL to use RMPv1 instead of RMPv2.

let isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
document.documentElement.classList.toggle("dark", isDark);

// ==================== Dashboard ====================

let dashboardOptions = {
	defaultItemBackground: "rgb(0, 0, 0, 0.05);rgb(255, 255, 255, 0.08)",
	dark: isDark,
	// The header height is measured before an image is loaded, so its size must be specified. The
	// pages are created right before printing, so the image must already be used in the page, too.
	firstPageHeader:
		"<img src=\"../dashboard.svg\" width=\"64\" height=\"64\" alt=\"\">" +
		"<h1 style=\"color: black; margin-top: 10px\">Dashboard-Demo</h1>",
	pageHeader: "<h1 style=\"color: black; margin-top: 0\">Dashboard-Demo</h1>",
	pageFooter: "{TIME}",
	pageFooterRight: "{PAGENO} / {PAGECOUNT}"
};
let dashboard = new Dashboard(
	document.getElementById("dashboard"),
	demoLayout,
	dashboardOptions);

// ==================== Data connection ====================

let useRmp1 = new URLSearchParams(location.search).get("rmp") === "1";
let dataManager = connect();

// Connects the dashboard to a fake client. The same code works with the real clients, which need to
// connect to a router first.
function connect() {
	if (useRmp1) {
		let manager = new Rmp1DataManager(dashboard);
		manager.setDebugLog(false);
		manager.setRmpClient(new FakeRmp1Client(demoTopics));
		return manager;
	}

	let manager = new Rmp2DataManager(dashboard);
	manager.setDebugLog(false);
	let client = new FakeRmp2Client(demoTopics);
	client.onPost = (topic, itemOrItems) => manager.rmpOnPost(topic, itemOrItems);
	client.onConnect = event => manager.rmpConnected(client, event);
	client.connect();
	return manager;
}

let versionButton = document.getElementById("version-button");
versionButton.textContent = useRmp1 ? "RMPv1 (zu v2 wechseln)" : "RMPv2 (zu v1 wechseln)";
versionButton.addEventListener("click", () => {
	location.search = useRmp1 ? "" : "?rmp=1";
});

let pauseButton = document.getElementById("pause-button");
pauseButton.addEventListener("click", () => {
	dataManager.paused = !dataManager.paused;
	pauseButton.textContent = dataManager.paused ? "Fortsetzen" : "Pause";
});

// ==================== Display ====================

document.getElementById("theme-button").addEventListener("click", () => {
	isDark = !isDark;
	updateDisplay();
});

document.getElementById("preview-button").addEventListener("click", () => {
	dashboardOptions.printPreview = !dashboardOptions.printPreview;
	updateDisplay();
});

function updateDisplay() {
	document.documentElement.classList.toggle("dark", isDark);
	document.documentElement.F.trigger("darkthemechange");
	document.querySelector(".dashboard-container")
		.classList.toggle("print-preview", !!dashboardOptions.printPreview);
	// The preview pages are always white
	dashboardOptions.dark = isDark && !dashboardOptions.printPreview;
	dashboard.setOptions(dashboardOptions);
	dashboard.relayout(true);
}

// ==================== Editor ====================

let editor;
let editButton = document.getElementById("edit-button");
editButton.addEventListener("click", () => {
	if (!editor) {
		startEditing();
	}
	else {
		finishEditing();
	}
	dashboard.relayout();
});

function startEditing() {
	let editPanel = document.createElement("div");
	editPanel.className = "dashboard-edit-panel";
	document.querySelector("aside").append(editPanel);
	dashboard.setEditMode(true);
	editor = new DashboardEditor(dashboard, editPanel);
	editor.setSourceHandler(async () => {
		let topics = Object.keys(demoTopics);
		return prompt("Datenquelle:\n" + topics.join("\n"), topics[0]);
	});
	editButton.textContent = "Fertig";
}

// Ends the edit mode and writes the layout to the console, where an application would store it.
function finishEditing() {
	editor.close();
	editor = undefined;
	dashboard.setEditMode(false);
	document.querySelector("aside").replaceChildren();
	editButton.textContent = "Bearbeiten";
	console.log(Dashboard.cleanJSON(dashboard.getRootLayout(), "\t"));
}
