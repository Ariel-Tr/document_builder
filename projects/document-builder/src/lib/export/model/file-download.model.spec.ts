import { FileDownload } from './file-download.model';

describe('FileDownload', () => {
	afterEach(() => vi.useRealTimers());

	it('makes a file name from a title', () => {
		expect(FileDownload.fileName(' Invoice: 12/2026 ', 'pdf', 'document')).toBe(
			'Invoice 12 2026.pdf',
		);
		expect(FileDownload.fileName('<>', 'pdf', 'document')).toBe('document.pdf');
	});

	it('follows a download link to the file, then lets the URL go', () => {
		vi.useFakeTimers();
		URL.createObjectURL = (): string => 'blob:test/pdf';
		URL.revokeObjectURL = vi.fn();
		const clicked: { href: string; download: string; attached: boolean }[] = [];
		const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
			this: HTMLAnchorElement,
		) {
			clicked.push({ href: this.href, download: this.download, attached: this.isConnected });
		});

		new FileDownload(document).save(new Blob(['%PDF']), 'Invoice.pdf');

		expect(clicked).toEqual([
			{ href: 'blob:test/pdf', download: 'Invoice.pdf', attached: true },
		]);
		expect(document.querySelector('a')).toBeNull();
		expect(URL.revokeObjectURL).not.toHaveBeenCalled();

		vi.runAllTimers();

		expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test/pdf');
		click.mockRestore();
	});
});
