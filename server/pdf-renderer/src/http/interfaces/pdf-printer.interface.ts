/** Turns print HTML into a PDF. */
export interface IPdfPrinter {
	print(html: string): Promise<Buffer>;
	close(): Promise<void>;
}
