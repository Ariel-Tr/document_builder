/** Chrome flags for printing headless with nothing from the user's own profile. */
export const CHROME_ARGUMENTS: readonly string[] = [
	'--headless',
	'--remote-debugging-port=0',
	'--no-first-run',
	'--no-default-browser-check',
	'--disable-extensions',
	'--disable-background-networking',
	'--disable-sync',
	'--disable-gpu',
	'--hide-scrollbars',
	'--mute-audio',
];
