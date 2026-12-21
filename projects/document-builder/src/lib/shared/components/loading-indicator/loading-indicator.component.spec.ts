import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../../config/provide-document-builder';
import { LoadingIndicatorComponent } from './loading-indicator.component';

describe('LoadingIndicatorComponent', () => {
	it('is a status with a translated label', async () => {
		TestBed.configureTestingModule({ providers: [provideDocumentBuilder()] });
		const fixture = TestBed.createComponent(LoadingIndicatorComponent);
		await fixture.whenStable();
		const host: HTMLElement = fixture.nativeElement;

		expect(host.getAttribute('role')).toBe('status');
		expect(host.querySelector('.label')?.textContent).toBe('Loading…');

		fixture.componentRef.setInput('labelKey', 'designer.toolbar.saving');
		await fixture.whenStable();

		expect(host.querySelector('.label')?.textContent).toBe('Saving…');
	});
});
