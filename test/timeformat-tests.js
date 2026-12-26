describe("TimeFormat", () => {
	test("formats a time", () => {
		let afternoon = new Date(2024, 2, 5, 14, 7, 9, 45);   // Tuesday
		let noon = new Date(2024, 10, 25, 12, 30, 0, 120);
		let midnight = new Date(2024, 10, 25, 0, 30);
		let withOffset =offsetMinutes => {
			let time = new Date(2024, 2, 5);
			time.getTimezoneOffset = () => offsetMinutes;
			return time;
		};

		assert.equal(TimeFormat("yyyy-MM-dd")(afternoon), "2024-03-05", "date with leading zeros");
		assert.equal(TimeFormat("d.M.yy")(afternoon), "5.3.24", "date without leading zeros");
		assert.equal(TimeFormat("HH:mm:ss.fff")(afternoon), "14:07:09.045", "time with leading zeros");
		assert.equal(TimeFormat("H:m:s")(afternoon), "14:7:9", "time without leading zeros");
		assert.equal(TimeFormat("hh:mm tt")(afternoon), "02:07 PM", "12 hours with leading zero");
		assert.equal(TimeFormat("h:mm tt")(noon), "12:30 PM", "12 hours at noon");
		assert.equal(TimeFormat("hh:mm tt")(midnight), "12:30 AM", "12 hours at midnight");
		assert.equal(TimeFormat("h t")(midnight), "12 A", "short 12 hours at midnight");
		assert.equal(TimeFormat("s.FFF")(noon), "0.12", "fraction without trailing zeros");
		assert.equal(TimeFormat("dddd, d. MMMM")(afternoon), "Tuesday, 5. March", "long names");
		assert.equal(TimeFormat("ddd, d. MMM")(afternoon), "Tu, 5. Mar", "short names");
		assert.equal(TimeFormat("yyyy'yyyy'")(afternoon), "2024yyyy", "literal in single quotes");
		assert.equal(TimeFormat("H\"h\"mm")(afternoon), "14h07", "literal in double quotes");
		assert.equal(TimeFormat("H|mm")(afternoon), "14|07", "unknown character");
		assert.equal(TimeFormat("")(afternoon), "", "empty format");
		assert.equal(TimeFormat("WWWW-ww")(new Date(2021, 0, 3)), "2020-53", "January in the last week");
		assert.equal(TimeFormat("WWWW-ww")(new Date(2021, 0, 4)), "2021-01", "first Monday of the year");
		assert.equal(TimeFormat("WWWW-ww")(new Date(2024, 11, 30)), "2025-01", "December in week 1");
		assert.equal(TimeFormat("K")(withOffset(0)), "Z", "UTC");
		assert.equal(TimeFormat("K")(withOffset(-60)), "+01:00", "east of UTC");
		assert.equal(TimeFormat("K")(withOffset(300)), "-05:00", "west of UTC");
		assert.equal(TimeFormat("K")(withOffset(-330)), "+05:30", "east of UTC with half hour");
		assert.equal(TimeFormat("K")(withOffset(210)), "-03:30", "west of UTC with half hour");
		assert.equal(TimeFormat("z zz zzz")(withOffset(0)), "+0 +00 +00:00", "offset for UTC");
		assert.equal(TimeFormat("z zz zzz")(withOffset(-60)), "+1 +01 +01:00", "offset east of UTC");
		assert.equal(TimeFormat("z zz zzz")(withOffset(210)), "-3 -03 -03:30", "offset west of UTC");
	});
});

describe("TimeFormat.setNames", () => {
	test("sets the names by language code", () => {
		let format = TimeFormat("dddd, ddd, MMMM, MMM");
		try {
			TimeFormat.setNames("de");

			assert.equal(format(new Date(2024, 2, 5)), "Dienstag, Di, März, Mär");
		}
		finally {
			TimeFormat.setNames();
		}
	});
});
