/** `Page.printToPDF` options: each page at its own CSS `@page` size, nothing added around it. */
export const PRINT_OPTIONS: Readonly<Record<string, unknown>> = {
	printBackground: true,
	preferCSSPageSize: true,
	displayHeaderFooter: false,
	marginTop: 0,
	marginBottom: 0,
	marginLeft: 0,
	marginRight: 0,
	generateTaggedPDF: true,
};
