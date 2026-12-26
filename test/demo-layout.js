// The generated data for the demo, see the constructor of FakeRmpClient for all keys.
let demoTopics = {
	"demo.energy.electricity": { interval: 3600, min: 0.2, max: 2.5, period: 86400, noise: 0.4 },
	"demo.energy.gas": { interval: 3600, min: 0.1, max: 1.8, period: 86400, noise: 0.4 },
	"demo.humidity": { interval: 5, min: 35, max: 65, period: 300 },
	"demo.machine.speed": { interval: 1, min: 20, max: 110, period: 60 },
	"demo.machine.state": { interval: 4, values: [0, 0, 1, 2, 1] },
	"demo.power.consumption": { interval: 10, min: 200, max: 3200, period: 1800, noise: 0.3 },
	"demo.power.solar": { interval: 10, min: 0, max: 2800, period: 2400 },
	"demo.temperature": { interval: 60, min: 14, max: 26, period: 7200, withMinMax: true },
	"demo.usage": { interval: 3600, min: 0, max: 100, period: 86400, noise: 0.3 },
	"demo.weather": { interval: 6, values: [0, 1, 2] }
};

let demoLayout = {
	items: [
		{
			type: "horizontal",
			title: "Aktuelle Werte",
			background: "#e8f0f8;#203040",
			border: true,
			items: [
				{
					type: "value",
					title: "Raumklima",
					"horizontal:minWidth": 160,
					"horizontal:minHeight": 170,
					values: [
						{ sourceId: "demo.temperature", unit: "°C", decimals: 1, color: "#d04010;#ff9060" },
						{ sourceId: "demo.humidity", unit: "%", fontSize: 1.4, description: "Luftfeuchte" }
					]
				},
				{
					type: "gauge",
					title: "Drehzahl",
					"horizontal:minWidth": 160,
					"horizontal:minHeight": 170,
					sourceId: "demo.machine.speed",
					options: {
						minValue: 0,
						maxValue: 120,
						unit: "U/min",
						markers: [
							{ type: "range", min: 100, color: "#ff4040" },
							{ type: "triangle", min: 80, color: "#40c000" }
						]
					}
				},
				{
					type: "symbol",
					title: "Zustand",
					"horizontal:minWidth": 100,
					"horizontal:minHeight": 170,
					sourceId: "demo.machine.state",
					options: {
						map: [
							{ max: 0, symbolName: "traffic-lights-green" },
							{ min: 1, max: 1, symbolName: "traffic-lights-yellow" },
							{ min: 2, symbolName: "traffic-lights-red" }
						]
					}
				},
				{
					type: "image",
					title: "Wetter",
					"horizontal:minWidth": 100,
					"horizontal:minHeight": 170,
					sourceId: "demo.weather",
					map: [
						{ max: 0, src: getWeatherImage('<circle cx="16" cy="16" r="9" fill="#ffb000"/>') },
						{ min: 1, max: 1, src: getWeatherImage('<path d="M8 22a5 5 0 0 1 0-10a7 7 0 0 1 13-2a6 6 0 0 1 3 12z" fill="#90a0b0"/>') },
						{ min: 2, src: getWeatherImage('<path d="M8 18a5 5 0 0 1 0-10a7 7 0 0 1 13-2a6 6 0 0 1 3 12z" fill="#708090"/><path d="M10 21l-2 6M16 21l-2 6M22 21l-2 6" stroke="#2080e0" stroke-width="2"/>') }
					]
				},
				{
					type: "piechart",
					title: "Energiemix",
					"horizontal:minWidth": 200,
					"horizontal:minHeight": 170,
					options: {
						values: [
							{ label: "Strom", color: "#ee6a36", sourceId: "demo.energy.electricity" },
							{ label: "Gas", color: "#f0c010", sourceId: "demo.energy.gas" }
						]
					}
				}
			]
		},
		{
			type: "horizontal",
			items: [
				{
					type: "plot",
					title: "Leistung, letzte Stunde",
					"horizontal:minWidth": 400,
					"horizontal:minHeight": 300,
					options: {
						timeSpanSeconds: 3600,
						unit: "W",
						seriesList: [
							{
								label: "Verbrauch",
								color: "#2c8dd4",
								lineWidth: 2,
								interval: 10,
								sourceId: "demo.power.consumption"
							},
							{
								label: "Solar",
								color: "#f0a000",
								lineWidth: 2,
								filled: true,
								interval: 10,
								sourceId: "demo.power.solar"
							}
						]
					}
				},
				{
					type: "plot",
					title: "Temperatur, letzter Tag",
					"horizontal:minWidth": 400,
					"horizontal:minHeight": 300,
					options: {
						timeSpanSeconds: 86400,
						unit: "°C",
						markers: [{ type: "line", minValue: 20, color: "#40c000" }],
						seriesList: [
							{
								label: "Raum",
								color: "#d04010",
								lineType: "smooth",
								lineWidth: 2,
								interval: 60,
								sourceId: "demo.temperature"
							}
						]
					}
				}
			]
		},
		{
			type: "horizontal",
			items: [
				{
					type: "plot",
					title: "Energie pro Stunde",
					"horizontal:minWidth": 400,
					"horizontal:minHeight": 300,
					options: {
						timeSpanSeconds: 86400,
						unit: "kWh",
						stackSeries: true,
						seriesList: [
							{
								label: "Strom",
								color: "#ee6a36",
								bar: true,
								interval: 3600,
								sourceId: "demo.energy.electricity"
							},
							{
								label: "Gas",
								color: "#f0c010",
								bar: true,
								interval: 3600,
								sourceId: "demo.energy.gas"
							}
						]
					}
				},
				{
					type: "heatmap",
					title: "Auslastung, letzte Woche",
					"horizontal:minWidth": 400,
					"horizontal:minHeight": 300,
					options: {
						rowCount: 7,
						rowInterval: 86400,
						columnInterval: 3600,
						minValue: 0,
						maxValue: 100,
						minColor: "#20e020",
						maxColor: "#ff2020",
						unit: "%",
						seriesList: [{ sourceId: "demo.usage" }]
					}
				}
			]
		},
		{
			type: "text",
			"vertical:viewHeight": 0,
			"vertical:minHeight": 40,
			content: "Alle Daten sind <b>simuliert</b> und werden im Browser erzeugt."
		}
	]
};

// Returns the URL of an image with the specified SVG content.
function getWeatherImage(content) {
	return "data:image/svg+xml," + encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${content}</svg>`);
}
