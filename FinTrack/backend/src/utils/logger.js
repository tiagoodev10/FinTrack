const formatDetails = (details) => {
	if (details == null) return "";
	if (details instanceof Error) return ` ${details.stack || details.message}`;

	try {
		return ` ${JSON.stringify(details)}`;
	} catch {
		return "";
	}
};

const write = (level, message, details) => {
	const timestamp = new Date().toISOString();
	const output = `[${timestamp}] [${level.toUpperCase()}] ${message}${formatDetails(details)}`;

	if (level === "error") {
		console.error(output);
	} else if (level === "warn") {
		console.warn(output);
	} else {
		console.log(output);
	}
};

const logger = {
	info: (message, details) => write("info", message, details),
	warn: (message, details) => write("warn", message, details),
	error: (message, details) => write("error", message, details)
};

module.exports = logger;