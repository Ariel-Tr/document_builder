/**
 * Browser APIs that jsdom lacks, for specs that draw components: layout measuring,
 * scrolling, hit testing and modal dialogs. Each stub is only added when missing.
 */
export class BrowserStubs {
	static install(): void {
		globalThis.ResizeObserver ??= class {
			observe(): void {}
			unobserve(): void {}
			disconnect(): void {}
		};
		Element.prototype.scrollIntoView ??= function (): void {};
		document.elementsFromPoint ??= (): Element[] => [];
		HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement): void {
			this.setAttribute('open', '');
		};
		HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement): void {
			this.removeAttribute('open');
		};
	}
}
