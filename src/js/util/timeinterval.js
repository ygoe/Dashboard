// Publish functions
window.TimeInterval = TimeInterval;

TimeInterval.SECOND = 1;
TimeInterval.MINUTE = 2;
TimeInterval.HOUR = 3;
TimeInterval.DAY = 4;
TimeInterval.WEEK = 5;
TimeInterval.MONTH = 6;
TimeInterval.YEAR = 7;

// Creates a new TimeInterval object.
//
// interval: The interval in seconds. If type is specified, this is the interval count.
// type: The interval type (optional).
function TimeInterval(interval, type) {
	// Allow calling without "new" keyword
	if (!(this instanceof TimeInterval))
		return new TimeInterval(interval);


	// ==================== Private fields ====================

	let intervalCount;
	let intervalType;
	let weekStart = 1;   // Monday


	// ==================== Object methods ====================

	this.toString = () => {
		let str = intervalCount + " ";
		switch (intervalType) {
			case TimeInterval.SECOND: str += "sec"; break;
			case TimeInterval.MINUTE: str += "min"; break;
			case TimeInterval.HOUR: str += "hr"; break;
			case TimeInterval.DAY: str += "d"; break;
			case TimeInterval.WEEK: str += "wk"; break;
			case TimeInterval.MONTH: str += "mon"; break;
			case TimeInterval.YEAR: str += "yr"; break;
			default: str += "[type=" + intervalType + "]"; break;
		}
		return str;
	};

	// Returns the interval count.
	this.getCount = () => intervalCount;

	// Returns the interval type.
	this.getType = () => intervalType;

	// Returns the begin of the interval, starting at time, offset by count intervals.
	// If count is unset or 0, the time is aligned at the previous interval step.
	// If inUtc is true, the time offsets are aligned in UTC time rather than local time.
	this.getOffset = (time, count, inUtc) => {
		if (intervalCount === 0)
			return time;
		if (count === undefined || count === null)
			count = 0;

		// To account for DST transitions, intervals equal to or shorter than the DST shift must be
		// iterated in continuous UTC time. This is done with the Date.UTC constructor and the
		// getUTC* time component access methods. The UTC iteration must not be used for longer
		// intervals because those need to be aligned at local time. This has been tested with a
		// DST shift of +1 hour only which is by far the most common situation worldwide. It has
		// also only been tested with a DST transition between 2:00 and 3:00 as is used in Europe.

		if (intervalType === TimeInterval.YEAR)
			return inUtc ?
				new Date(Date.UTC(Math.floor(time.getUTCFullYear() / intervalCount + count) * intervalCount, 0)) :
				new Date(Math.floor(time.getFullYear() / intervalCount + count) * intervalCount, 0);
		if (intervalType === TimeInterval.MONTH)
			return inUtc ?
				new Date(Date.UTC(time.getUTCFullYear(), Math.floor(time.getUTCMonth() / intervalCount + count) * intervalCount)) :
				new Date(time.getFullYear(), Math.floor(time.getMonth() / intervalCount + count) * intervalCount);
		if (intervalType === TimeInterval.WEEK) {
			let weekStartTime;
			for (let i = 0; i >= -7; i--) {
				weekStartTime = new Date(time.getFullYear(), time.getMonth(), time.getDate() + i);
				if (weekStartTime.getDay() === weekStart) break;
			}
			return inUtc ?
				new Date(Date.UTC(weekStartTime.getUTCFullYear(), weekStartTime.getUTCMonth(), weekStartTime.getUTCDate() + count * intervalCount * 7)) :
				new Date(weekStartTime.getFullYear(), weekStartTime.getMonth(), weekStartTime.getDate() + count * intervalCount * 7);
		}
		if (intervalType === TimeInterval.DAY)
			return inUtc ?
				new Date(Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), Math.floor((time.getUTCDate() - 1) / intervalCount + count) * intervalCount + 1)) :
				new Date(time.getFullYear(), time.getMonth(), Math.floor((time.getDate() - 1) / intervalCount + count) * intervalCount + 1);
		if (intervalType === TimeInterval.HOUR)
			return inUtc || intervalCount === 1 ?
				new Date(Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate(), Math.floor(time.getUTCHours() / intervalCount + count) * intervalCount)) :
				new Date(time.getFullYear(), time.getMonth(), time.getDate(), Math.floor(time.getHours() / intervalCount + count) * intervalCount);
		if (intervalType === TimeInterval.MINUTE)
			return inUtc !== false ?
				new Date(Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate(), time.getUTCHours(), Math.floor(time.getUTCMinutes() / intervalCount + count) * intervalCount)) :
				new Date(time.getFullYear(), time.getMonth(), time.getDate(), time.getHours(), Math.floor(time.getMinutes() / intervalCount + count) * intervalCount);
		if (intervalType === TimeInterval.SECOND)
			return inUtc !== false ?
				new Date(Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate(), time.getUTCHours(), time.getUTCMinutes(), Math.floor(time.getUTCSeconds() / intervalCount + count) * intervalCount)) :
				new Date(time.getFullYear(), time.getMonth(), time.getDate(), time.getHours(), time.getMinutes(), Math.floor(time.getSeconds() / intervalCount + count) * intervalCount);
	};

	// Determines whether the time is exactly at the specified interval offset.
	// If inUtc is true, the time offsets are aligned in UTC time rather than local time.
	this.isOffset = (time, count, inUtc) => this.getOffset(time, count, inUtc).getTime() === time.getTime();

	// Returns a time that is offset by count intervals.
	this.getOffsetUnaligned = (time, count, keepMonth) => {
		if (intervalCount === 0)
			return time;
		if (count === undefined || count === null)
			return time;

		const year = time.getFullYear();
		const month = time.getMonth();
		const date = time.getDate();
		const hours = time.getHours();
		const minutes = time.getMinutes();
		const seconds = time.getSeconds();
		const milliseconds = time.getMilliseconds();

		if (intervalType === TimeInterval.YEAR) {
			let newTime = new Date(
				year + intervalCount * count,
				month,
				date,
				hours,
				minutes,
				seconds,
				milliseconds);
			if (keepMonth && newTime.getDate() !== time.getDate()) {
				// Fell out of the month, move back to the last day of the target month
				newTime = new Date(
					newTime.getFullYear(),
					newTime.getMonth(),
					0,
					newTime.getHours(),
					newTime.getMinutes(),
					newTime.getSeconds(),
					newTime.getMilliseconds());
			}
			return newTime;
		}
		if (intervalType === TimeInterval.MONTH) {
			let newTime = new Date(
				time.getFullYear(),
				time.getMonth() + intervalCount * count,
				date,
				hours,
				minutes,
				seconds,
				milliseconds);
			if (keepMonth && newTime.getDate() !== time.getDate()) {
				// Fell out of the month, move back to the last day of the target month
				newTime = new Date(
					newTime.getFullYear(),
					newTime.getMonth(),
					0,
					newTime.getHours(),
					newTime.getMinutes(),
					newTime.getSeconds(),
					newTime.getMilliseconds());
			}
			return newTime;
		}
		if (intervalType === TimeInterval.WEEK)
			return new Date(
				year,
				month,
				date + intervalCount * 7 * count,
				hours,
				minutes,
				seconds,
				milliseconds);
		if (intervalType === TimeInterval.DAY)
			return new Date(
				year,
				month,
				date + intervalCount * count,
				hours,
				minutes,
				seconds,
				milliseconds);
		if (intervalType === TimeInterval.HOUR)
			return new Date(
				year,
				month,
				date,
				hours + intervalCount * count,
				minutes,
				seconds,
				milliseconds);
		if (intervalType === TimeInterval.MINUTE)
			return new Date(
				year,
				month,
				date,
				hours,
				minutes + intervalCount * count,
				seconds,
				milliseconds);
		if (intervalType === TimeInterval.SECOND)
			return new Date(
				year,
				month,
				date,
				hours,
				minutes,
				seconds + intervalCount * count,
				milliseconds);
	};

	// Returns the difference of intervals between two times.
	this.getDifference = (a, b, inUtc) => {
		if (intervalCount === 0)
			return NaN;
		if (a.getTime() <= b.getTime()) {
			let t = a, i = 0;
			while (true) {
				if (t.getTime() >= b.getTime())
					return i;
				t = this.getOffset(a, ++i, inUtc);
			}
		}
		else {
			let t = a, i = 0;
			while (true) {
				if (t.getTime() <= b.getTime())
					return i;
				t = this.getOffset(a, --i, inUtc);
			}
		}
	};

	// Returns all times at the interval between minTime and maxTime.
	// The interval is always based at startTime.
	// startTime can be later than endTime, then the result is reversed.
	// If inUtc is true, the time offsets are aligned in UTC time rather than local time.
	this.getTimes = (startTime, endTime, inUtc) => {
		if (intervalCount === 0)
			return [];
		const times = [];
		let offset = 0;
		const dir = startTime.getTime() <= endTime.getTime() ? 1 : -1;
		let time = this.getOffset(startTime, offset, inUtc);
		if ((time.getTime() - startTime.getTime()) * dir >= 0 &&
			(time.getTime() - endTime.getTime()) * dir <= 0) {
			times.push(time);
		}
		while (true) {
			offset += dir;
			time = this.getOffset(startTime, offset, inUtc);
			if ((time.getTime() - endTime.getTime()) * dir > 0)
				break;
			times.push(time);
		}
		return times;
	};


	// ==================== Initialization ====================

	if (interval < 0)
		throw new Error("Invalid TimeInterval value: " + interval);

	if (type !== undefined) {
		// Keep the specified interval type
		intervalCount = interval;
		intervalType = type;
	}
	else {
		// No type specified: interpret value in seconds and convert to an optimal type
		const intervalYears = interval / (360 * 86400);
		const intervalMonths = interval / (30 * 86400);
		const intervalDays = interval / 86400;
		const intervalHours = interval / 3600;
		const intervalMinutes = interval / 60;
		if (interval === 0) {
			intervalCount = interval;
			intervalType = TimeInterval.SECOND;
		}
		else if (Number.isInteger(intervalYears)) {
			intervalCount = intervalYears;
			intervalType = TimeInterval.YEAR;
		}
		else if (Number.isInteger(intervalMonths)) {
			intervalCount = intervalMonths;
			intervalType = TimeInterval.MONTH;
		}
		else if (Number.isInteger(intervalDays / 7)) {
			intervalCount = intervalDays / 7;
			intervalType = TimeInterval.WEEK;
		}
		else if (Number.isInteger(intervalDays)) {
			intervalCount = intervalDays;
			intervalType = TimeInterval.DAY;
		}
		else if (Number.isInteger(intervalHours)) {
			intervalCount = intervalHours;
			intervalType = TimeInterval.HOUR;
		}
		else if (Number.isInteger(intervalMinutes)) {
			intervalCount = intervalMinutes;
			intervalType = TimeInterval.MINUTE;
		}
		else {
			intervalCount = interval;
			intervalType = TimeInterval.SECOND;
		}
	}


	// ==================== Private functions ====================

	// none
}

TimeInterval.seconds = interval => new TimeInterval(interval || 1, TimeInterval.SECOND);
TimeInterval.minutes = interval => new TimeInterval(interval || 1, TimeInterval.MINUTE);
TimeInterval.hours = interval => new TimeInterval(interval || 1, TimeInterval.HOUR);
TimeInterval.days = interval => new TimeInterval(interval || 1, TimeInterval.DAY);
TimeInterval.weeks = interval => new TimeInterval(interval || 1, TimeInterval.WEEK);
TimeInterval.months = interval => new TimeInterval(interval || 1, TimeInterval.MONTH);
TimeInterval.years = interval => new TimeInterval(interval || 1, TimeInterval.YEAR);
