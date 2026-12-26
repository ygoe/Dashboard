let localTimeFormat = new TimeFormat("yyyy-MM-dd HH:mm");

// Returns the local times as text, with the UTC offset where a DST transition makes them ambiguous.
function formatLocal(times, useOffset) {
	let format = useOffset ? new TimeFormat("HH:mm K") : localTimeFormat;
	return times.map(time => format(time));
}

// Fails if the DST transitions of the local time zone are not those of Central Europe.
function requireCentralEuropeanTime() {
	let beforeTransition = new Date("2024-10-27T00:59:00Z").getTimezoneOffset();
	let afterTransition = new Date("2024-10-27T01:00:00Z").getTimezoneOffset();
	if (beforeTransition !== -120 || afterTransition !== -60) {
		throw new Error("This test needs a system time zone with Central European Time.");
	}
}

describe("TimeInterval", () => {
	test("converts seconds to the largest unit", () => {
		const day = 86400;
		let convert = seconds => new TimeInterval(seconds).toString();

		assert.equal(convert(0), "0 sec", "zero");
		assert.equal(convert(90), "90 sec", "no full minutes");
		assert.equal(convert(120), "2 min", "minutes");
		assert.equal(convert(2 * 3600), "2 hr", "hours");
		assert.equal(convert(2 * day), "2 d", "days");
		assert.equal(convert(14 * day), "2 wk", "weeks");
		assert.equal(convert(90 * day), "3 mon", "30 days are a month");
		assert.equal(convert(360 * day), "1 yr", "12 months are a year");
	});

	test("rejects a negative interval", () => {
		assert.throws(() => new TimeInterval(-1), /Invalid TimeInterval value/);
	});
});

describe("getOffset", () => {
	test("aligns a time in local time or UTC", () => {
		let getOffset = (interval, time, count) =>
			localTimeFormat(interval.getOffset(new Date(time), count, false));
		let getUtcOffset = (interval, time, count) =>
			interval.getOffset(new Date(time), count, true).toISOString().substring(0, 16);

		assert.equal(getOffset(TimeInterval.minutes(15), "2024-07-10 14:37"), "2024-07-10 14:30", "minutes");
		assert.equal(getOffset(TimeInterval.minutes(15), "2024-07-10 14:37", 2), "2024-07-10 15:00", "next hour");
		assert.equal(getOffset(TimeInterval.minutes(15), "2024-07-10 14:37", -1), "2024-07-10 14:15", "backwards");
		assert.equal(getOffset(TimeInterval.hours(6), "2024-07-10 14:37"), "2024-07-10 12:00", "hours");
		assert.equal(getOffset(TimeInterval.days(), "2024-07-31 14:37", 1), "2024-08-01 00:00", "next month");
		assert.equal(getOffset(TimeInterval.weeks(), "2024-07-10 14:37"), "2024-07-08 00:00", "Wednesday");
		assert.equal(getOffset(TimeInterval.weeks(), "2024-07-14 14:37"), "2024-07-08 00:00", "Sunday");
		assert.equal(getOffset(TimeInterval.weeks(), "2024-07-08 00:00"), "2024-07-08 00:00", "Monday");
		assert.equal(getOffset(TimeInterval.months(3), "2024-05-20 14:37"), "2024-04-01 00:00", "quarter");
		assert.equal(getOffset(TimeInterval.months(), "2024-12-20 14:37", 1), "2025-01-01 00:00", "next year");
		assert.equal(getOffset(TimeInterval.years(10), "2024-07-10 14:37"), "2020-01-01 00:00", "decade");
		assert.equal(getUtcOffset(TimeInterval.hours(6), "2024-07-10T23:37Z"), "2024-07-10T18:00", "UTC hours");
		assert.equal(getUtcOffset(TimeInterval.days(), "2024-07-10T23:37Z"), "2024-07-10T00:00", "UTC days");
		assert.equal(getUtcOffset(TimeInterval.weeks(), "2024-07-10T12:00Z"), "2024-07-08T00:00", "UTC Wednesday");
		assert.equal(getUtcOffset(TimeInterval.weeks(), "2024-07-14T23:37Z"), "2024-07-08T00:00", "UTC Sunday");
		assert.equal(getUtcOffset(TimeInterval.weeks(), "2024-07-10T12:00Z", 1), "2024-07-15T00:00", "UTC next week");
		assert.equal(getUtcOffset(TimeInterval.months(), "2024-07-31T23:37Z", 1), "2024-08-01T00:00", "UTC months");
		assert.equal(getUtcOffset(TimeInterval.years(), "2024-12-31T23:37Z"), "2024-01-01T00:00", "UTC years");
	});
});

describe("isOffset", () => {
	test("detects aligned times", () => {
		let interval = TimeInterval.hours(6);

		assert.equal(interval.isOffset(new Date("2024-07-10 12:00")), true, "aligned");
		assert.equal(interval.isOffset(new Date("2024-07-10 13:00")), false, "not aligned");
	});
});

describe("getOffsetUnaligned", () => {
	test("keeps the time of day", () => {
		let time = TimeInterval.days(2).getOffsetUnaligned(new Date("2024-07-10 14:37"), -1);

		assert.equal(localTimeFormat(time), "2024-07-08 14:37");
	});

	test("moves a missing day to the next month", () => {
		let time = TimeInterval.months().getOffsetUnaligned(new Date("2024-01-31 14:37"), 1);

		assert.equal(localTimeFormat(time), "2024-03-02 14:37");
	});

	for (let [unit, start, expected] of [
		["months", "2024-01-31 14:37", "2024-02-29 14:37"],
		["years", "2024-02-29 14:37", "2025-02-28 14:37"]
	]) {
		test(`uses the last day of the month for ${unit} with keepMonth`, () => {
			let time = TimeInterval[unit]().getOffsetUnaligned(new Date(start), 1, true);

			assert.equal(localTimeFormat(time), expected);
		});
	}
});

describe("getDifference", () => {
	test("counts the intervals between two times", () => {
		let first = new Date("2024-07-01 00:00");
		let second = new Date("2024-07-04 00:00");

		assert.equal(TimeInterval.days().getDifference(first, second), 3, "forwards");
		assert.equal(TimeInterval.days().getDifference(second, first), -3, "backwards");
		assert.equal(TimeInterval.days().getDifference(first, first), 0, "same time");
	});
});

describe("getTimes", () => {
	for (let [title, start, end, expected] of [
		["includes aligned start and end times", "10:05", "10:15", ["10:05", "10:10", "10:15"]],
		["excludes the time before an unaligned start", "10:07", "10:17", ["10:10", "10:15"]],
		["returns descending times if the end is before the start", "10:17", "10:05",
			["10:15", "10:10", "10:05"]]
	]) {
		test(title, () => {
			let times = TimeInterval.minutes(5).getTimes(
				new Date("2024-07-10 " + start),
				new Date("2024-07-10 " + end));

			assert.deepEqual(formatLocal(times), expected.map(time => "2024-07-10 " + time));
		});
	}

	test("returns no times for a zero interval", () => {
		let times = new TimeInterval(0).getTimes(new Date("2024-07-10"), new Date("2024-07-11"));

		assert.deepEqual(times, []);
	});

	test("aligns 2 hours to local time after the start of DST", () => {
		requireCentralEuropeanTime();

		let times = TimeInterval.hours(2).getTimes(
			new Date("2024-03-31 04:00"),
			new Date("2024-03-31 08:00"),
			false);

		assert.deepEqual(formatLocal(times, true), ["04:00 +02:00", "06:00 +02:00", "08:00 +02:00"]);
	});

	test("aligns 2 hours to local time across the end of DST", () => {
		requireCentralEuropeanTime();

		let times = TimeInterval.hours(2).getTimes(
			new Date("2024-10-27 00:00"),
			new Date("2024-10-27 06:00"),
			false);

		// Date uses the first occurrence of an ambiguous local time
		assert.deepEqual(
			formatLocal(times, true),
			["00:00 +02:00", "02:00 +02:00", "04:00 +01:00", "06:00 +01:00"]);
	});

	test("returns both occurrences of the repeated hour at the end of DST", () => {
		requireCentralEuropeanTime();

		let times = TimeInterval.hours().getTimes(
			new Date("2024-10-27 01:00"),
			new Date("2024-10-27 03:00"),
			false);

		assert.deepEqual(
			formatLocal(times, true),
			["01:00 +02:00", "02:00 +02:00", "02:00 +01:00", "03:00 +01:00"]);
	});

	test("skips the missing hour at the start of DST", () => {
		requireCentralEuropeanTime();

		let times = TimeInterval.hours().getTimes(
			new Date("2024-03-31 01:00"),
			new Date("2024-03-31 04:00"),
			false);

		assert.deepEqual(formatLocal(times, true), ["01:00 +01:00", "03:00 +02:00", "04:00 +02:00"]);
	});

	test("returns local midnights for days across the end of DST", () => {
		requireCentralEuropeanTime();

		let times = TimeInterval.days().getTimes(
			new Date("2024-10-26 00:00"),
			new Date("2024-10-28 12:00"),
			false);

		assert.deepEqual(
			formatLocal(times),
			["2024-10-26 00:00", "2024-10-27 00:00", "2024-10-28 00:00"]);
	});
});
