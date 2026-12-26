// Creates a dashboard for a test and removes it afterwards, also if the test fails.
//
// items: (array) The items of the root layout.
// options: (object) The dashboard options.
// callback: (function) The test code. It receives the Dashboard instance and may be async.
async function runWithDashboard(container, items, options, callback) {
	container.style.width = "800px";
	let dashboard = new Dashboard(container, { items }, options);
	try {
		await callback(dashboard);
	}
	finally {
		dashboard.remove();
		// Set by the print preview
		document.documentElement.style.overflowX = "";
	}
}

// Waits until the function returns a truthy value. The timeout of the test ends the waiting.
async function waitUntil(predicate) {
	while (!predicate()) {
		await new Promise(resolve => setTimeout(resolve, 5));
	}
}
