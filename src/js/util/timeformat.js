// Publish functions
window.TimeFormat = TimeFormat;

let longWeekDays;
let shortWeekDays;
let longMonths;
let shortMonths;

// Time format documentation: https://docs.microsoft.com/en-us/dotnet/standard/base-types/custom-date-and-time-format-strings
// Extensions:
// - w/ww: Week number.
// - W/WW/WWW/WWWW: Week year.
function TimeFormat(format) {
	// Allow calling without "new" keyword
	if (!(this instanceof TimeFormat))
		return new TimeFormat(format);

	let parts = [];
	let i = 0;
	let literal = "";
	let literal1 = false;
	let literal2 = false;

	while (i < format.length) {
		let s1 = format.substring(i, i + 1);
		if (literal1 && s1 === "'" ||
			literal2 && s1 === '"') {
			literal1 = literal2 = false;
			parts.push(literal);
			literal = "";
			i++;
			continue;
		}
		if (literal1 || literal2) {
			literal += s1;
			i++;
			continue;
		}

		switch (format.substring(i, i + 4)) {
			case "dddd":
				parts.push(date => longWeekDays[date.getDay()]);
				i += 4;
				continue;
			case "MMMM":
				parts.push(date => longMonths[date.getMonth()]);
				i += 4;
				continue;
			case "WWWW":
				parts.push(date => (getWeekYear(date) + "").padStart(4, "0"));
				i += 4;
				continue;
			case "yyyy":
				parts.push(date => (date.getFullYear() + "").padStart(4, "0"));
				i += 4;
				continue;
		}
		switch (format.substring(i, i + 3)) {
			case "ddd":
				parts.push(date => shortWeekDays[date.getDay()]);
				i += 3;
				continue;
			case "fff":
				parts.push(date => (date.getMilliseconds() + "").padStart(3, "0"));
				i += 3;
				continue;
			case "FFF":
				parts.push(date => (date.getMilliseconds() + "").padStart(3, "0").replace(/0+$/, ""));
				i += 3;
				continue;
			case "MMM":
				parts.push(date => shortMonths[date.getMonth()]);
				i += 3;
				continue;
			case "WWW":
				parts.push(date => (getWeekYear(date) + "").padStart(3, "0"));
				i += 3;
				continue;
			case "yyy":
				parts.push(date => (date.getFullYear() % 1000 + "").padStart(3, "0"));
				i += 3;
				continue;
			case "zzz":
				parts.push(date => {
					let o = date.getTimezoneOffset();
					let h = Math.trunc(o / 60);
					let m = ":" + (o % 60 + "").padStart(2, "0");
					if (h <= -10) return h + m;
					if (h < 0) return "-0" + (-h) + m;
					if (h < 10) return "+0" + h + m;
					return "+" + h + m;
				});
				i += 3;
				continue;
		}
		switch (format.substring(i, i + 2)) {
			case "dd":
				parts.push(date => (date.getDate() + "").padStart(2, "0"));
				i += 2;
				continue;
			case "ff":
				parts.push(date => (Math.trunc(date.getMilliseconds() / 10) + "").padStart(2, "0"));
				i += 2;
				continue;
			case "FF":
				parts.push(date => (Math.trunc(date.getMilliseconds() / 10) + "").padStart(2, "0").replace(/0+$/, ""));
				i += 2;
				continue;
			case "hh":
				parts.push(date => ((date.getHours() - 1) % 12 + 1 + "").padStart(2, "0"));
				i += 2;
				continue;
			case "HH":
				parts.push(date => (date.getHours() + "").padStart(2, "0"));
				i += 2;
				continue;
			case "mm":
				parts.push(date => (date.getMinutes() + "").padStart(2, "0"));
				i += 2;
				continue;
			case "MM":
				parts.push(date => (date.getMonth() + 1 + "").padStart(2, "0"));
				i += 2;
				continue;
			case "ss":
				parts.push(date => (date.getSeconds() + "").padStart(2, "0"));
				i += 2;
				continue;
			case "tt":
				parts.push(date => date.getHours() >= 12 ? "PM" : "AM");
				i += 2;
				continue;
			case "ww":
				parts.push(date => (getWeekNumber(date) + "").padStart(2, "0"));
				i += 2;
				continue;
			case "WW":
				parts.push(date => (getWeekYear(date) % 100 + "").padStart(2, "0"));
				i += 2;
				continue;
			case "yy":
				parts.push(date => (date.getFullYear() % 100 + "").padStart(2, "0"));
				i += 2;
				continue;
			case "zz":
				parts.push(date => {
					let h = Math.trunc(date.getTimezoneOffset() / 60);
					if (h <= -10) return h + "";
					if (h < 0) return "-0" + (-h);
					if (h < 10) return "+0" + h;
					return "+" + h;
				});
				i += 2;
				continue;
		}
		switch (s1) {
			case "d":
				parts.push(date => date.getDate() + "");
				i++;
				continue;
			case "f":
				parts.push(date => Math.trunc(date.getMilliseconds() / 100) + "");
				i++;
				continue;
			case "F":
				parts.push(date => (Math.trunc(date.getMilliseconds() / 100) + "").replace(/0+$/, ""));
				i++;
				continue;
			case "h":
				parts.push(date => (date.getHours() - 1) % 12 + 1 + "");
				i++;
				continue;
			case "H":
				parts.push(date => date.getHours() + "");
				i++;
				continue;
			case "K":
				parts.push(date => {
					let offset = -date.getTimezoneOffset();   // inverse value
					if (offset === 0)
						return "Z";
					let sign = offset >= 0 ? "+" : "-";
					offset = Math.abs(offset);
					return sign + String(offset / 60).padStart(2, "0") + ":" + String(offset % 60).padStart(2, "0");
				});
				i++;
				continue;
			case "m":
				parts.push(date => date.getMinutes() + "");
				i++;
				continue;
			case "M":
				parts.push(date => date.getMonth() + 1 + "");
				i++;
				continue;
			case "s":
				parts.push(date => date.getSeconds() + "");
				i++;
				continue;
			case "t":
				parts.push(date => date.getHours() >= 12 ? "P" : "A");
				i++;
				continue;
			case "w":
				parts.push(date => getWeekNumber(date) + "");
				i++;
				continue;
			case "W":
				parts.push(date => getWeekYear(date) % 100 + "");
				i++;
				continue;
			case "y":
				parts.push(date => date.getFullYear() % 100 + "");
				i++;
				continue;
			case "z":
				parts.push(date => {
					let h = Math.trunc(date.getTimezoneOffset() / 60);
					if (h < 0) return h + "";
					return "+" + h;
				});
				i++;
				continue;
			case "'":
				literal1 = true;
				i++;
				continue;
			case '"':
				literal2 = true;
				i++;
				continue;
		}

		// Leave unknown characters unchanged
		parts.push(s1);
		i++;
	}

	return date => {
		let string = "";
		for (let part of parts) {
			if (typeof part === "string")
				string += part;
			else if (typeof part === "function")
				string += part(date);
		}
		return string;
	};
}

TimeFormat.setNames = names => {
	if (names === undefined) {
		// Set from <html lang> attribute
		names = document.documentElement.getAttribute("lang");
		if (!names)
			names = document.body.getAttribute("lang");
		if (!names)
			names = "";
	}
	if (typeof names === "string") {
		// Set by language code
		switch (names) {
			case "de":
				longWeekDays = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
				shortWeekDays = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
				longMonths = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
				shortMonths = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
				break;
			case "en":
			default:
				// Reset to defaults
				longWeekDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
				shortWeekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
				longMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
				shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
				break;
		}
	}
	else {
		longWeekDays = names.longWeekDays;
		shortWeekDays = names.shortWeekDays;
		longMonths = names.longMonths;
		shortMonths = names.shortMonths;
	}
};

// Set default names from page language
TimeFormat.setNames();

TimeFormat.getLongWeekDays = () => longWeekDays;
TimeFormat.getShortWeekDays = () => shortWeekDays;
TimeFormat.getLongMonths = () => longMonths;
TimeFormat.getShortMonths = () => shortMonths;

// Source of week calculations: https://weeknumber.net/how-to/javascript

// Returns the ISO week number of the date.
function getWeekNumber(date) {
	date = new Date(date.getTime());
	date.setHours(0, 0, 0, 0);
	// Thursday in current week decides the year.
	date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
	// January 4 is always in week 1.
	let week1 = new Date(date.getFullYear(), 0, 4);
	// Adjust to Thursday in week 1 and count number of weeks from date to week1.
	return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
}

// Returns the year corresponding to the ISO week of the date.
function getWeekYear(date) {
	date = new Date(date.getTime());
	date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
	return date.getFullYear();
}
