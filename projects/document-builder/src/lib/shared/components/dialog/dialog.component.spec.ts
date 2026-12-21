import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { DialogComponent } from './dialog.component';

describe('DialogComponent', () => {
	let fixture: ComponentFixture<DialogComponent>;
	let dialog: HTMLDialogElement;
	let closes: number;

	beforeAll(() => {
		BrowserStubs.install();
	});

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
		fixture = TestBed.createComponent(DialogComponent);
		closes = 0;
		fixture.componentRef.setInput('open', true);
		fixture.componentRef.setInput('heading', 'Saved versions');
		fixture.componentInstance.closed.subscribe(() => closes++);
		await fixture.whenStable();

		const found = (fixture.nativeElement as HTMLElement).querySelector('dialog');

		if (!found) {
			throw new Error('Expected the dialog.');
		}

		dialog = found;
	});

	it('opens and closes with its input, named by its heading', async () => {
		expect(dialog.open).toBe(true);
		expect(dialog.querySelector('h2')?.textContent).toBe('Saved versions');
		expect(dialog.querySelector('h2')?.id).toBe(dialog.getAttribute('aria-labelledby'));

		fixture.componentRef.setInput('open', false);
		await fixture.whenStable();

		expect(dialog.open).toBe(false);
	});

	it('asks to close on Escape, the close button or the backdrop, but not inside', () => {
		const cancel = new Event('cancel', { cancelable: true });

		dialog.dispatchEvent(cancel);
		dialog.querySelector<HTMLButtonElement>('header button')?.click();
		dialog.dispatchEvent(new MouseEvent('click'));
		dialog.querySelector<HTMLElement>('.body')?.click();

		expect(cancel.defaultPrevented).toBe(true);
		expect(closes).toBe(3);
	});
});
