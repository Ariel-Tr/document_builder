import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { BottomSheetComponent } from './bottom-sheet.component';

describe('BottomSheetComponent', () => {
	let fixture: ComponentFixture<BottomSheetComponent>;
	let sheet: HTMLDialogElement;
	let closes: number;

	beforeAll(() => {
		BrowserStubs.install();
	});

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
		fixture = TestBed.createComponent(BottomSheetComponent);
		closes = 0;
		fixture.componentRef.setInput('open', true);
		fixture.componentRef.setInput('heading', 'Client name');
		fixture.componentInstance.closed.subscribe(() => closes++);
		await fixture.whenStable();

		const found = (fixture.nativeElement as HTMLElement).querySelector('dialog');

		if (!found) {
			throw new Error('Expected the sheet.');
		}

		sheet = found;
	});

	it('opens and closes with its input, named by its heading', async () => {
		expect(sheet.open).toBe(true);
		expect(sheet.querySelector('h2')?.textContent).toBe('Client name');
		expect(sheet.querySelector('h2')?.id).toBe(sheet.getAttribute('aria-labelledby'));

		fixture.componentRef.setInput('open', false);
		await fixture.whenStable();

		expect(sheet.open).toBe(false);
	});

	it('asks to close on Escape, the close button or the backdrop, but not inside', () => {
		const cancel = new Event('cancel', { cancelable: true });

		sheet.dispatchEvent(cancel);
		sheet.querySelector<HTMLButtonElement>('header button')?.click();
		sheet.dispatchEvent(new MouseEvent('click'));
		sheet.querySelector<HTMLElement>('.body')?.click();

		expect(cancel.defaultPrevented).toBe(true);
		expect(closes).toBe(3);
	});
});
