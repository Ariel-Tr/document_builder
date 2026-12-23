/**
 * Browser APIs that jsdom lacks, for specs that draw components: layout measuring,
 * scrolling, hit testing, modal dialogs and popovers. Each stub is only added when missing.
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
		// jsdom's own stylesheet hides every popover, so a shown one is displayed here, which
		// also lets focus into it.
		HTMLElement.prototype.showPopover ??= function (this: HTMLElement): void {
			this.setAttribute('data-popover-open', '');
			this.style.setProperty('display', 'block');
		};
		HTMLElement.prototype.hidePopover ??= function (this: HTMLElement): void {
			this.removeAttribute('data-popover-open');
			this.style.removeProperty('display');
		};
	}
}
