import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DesignerComponent, provideDocumentBuilder } from 'document-builder';
import { DEMO_TEMPLATE_STORE } from '../../data/demo-template-store.data';
import { DesignerDemoPageComponent } from './designer-demo-page.component';

describe('DesignerDemoPageComponent', () => {
	let harness: RouterTestingHarness;

	beforeAll(() => {
		// jsdom has no layout: the canvas measures itself and new elements scroll into view.
		globalThis.ResizeObserver ??= class {
			observe(): void {}
			unobserve(): void {}
			disconnect(): void {}
		};
		Element.prototype.scrollIntoView ??= function (): void {};
	});

	beforeEach(async () => {
		TestBed.configureTestingModule({
			providers: [
				provideRouter([{ path: 'designer', component: DesignerDemoPageComponent }]),
				provideDocumentBuilder({ templateStore: DEMO_TEMPLATE_STORE }),
			],
		});
		harness = await RouterTestingHarness.create('/designer');
	});

	function designer(): DesignerComponent {
		const found = harness.routeDebugElement?.query(By.directive(DesignerComponent));

		if (!found) {
			throw new Error('Expected the designer.');
		}

		return found.injector.get(DesignerComponent);
	}

	function picker(): HTMLSelectElement {
		const select = harness.routeNativeElement?.querySelector('select');

		if (!select) {
			throw new Error('Expected the template picker.');
		}

		return select;
	}

	/** Saves the open template through the designer's Save button. */
	async function save(): Promise<void> {
		const button = harness.routeNativeElement?.querySelector<HTMLButtonElement>(
			'doc-designer-toolbar button.save',
		);

		button?.click();
		// Saving, then the page's navigation and template list refresh.
		await harness.fixture.whenStable();
		await new Promise((resolve) => setTimeout(resolve));
		await harness.fixture.whenStable();
	}

	it('starts a new template without a template in the URL', () => {
		expect(TestBed.inject(Router).url).toBe('/designer');
		expect(picker().value).toBe('');
	});

	it('puts a newly saved template in the URL without a new history entry', async () => {
		const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

		await save();
		const url = TestBed.inject(Router).url;

		expect(url).toMatch(/^\/designer\?template=.+/);
		expect(navigate.mock.calls.at(-1)?.[1]).toMatchObject({ replaceUrl: true });
		expect(picker().value).toBe(url.split('=')[1]);
	});

	it('opens the template named in the URL, and a new one without it', async () => {
		await save();
		const url = TestBed.inject(Router).url;

		await harness.navigateByUrl('/designer');
		expect(picker().value).toBe('');
		expect(designer().hasUnsavedChanges()).toBe(false);

		await harness.navigateByUrl(url);
		expect(picker().value).toBe(url.split('=')[1]);
	});

	it('changes the URL when another template is picked', async () => {
		await save();
		const id = TestBed.inject(Router).url.split('=')[1];

		await harness.navigateByUrl('/designer');
		picker().value = id;
		picker().dispatchEvent(new Event('change'));
		await harness.fixture.whenStable();

		expect(TestBed.inject(Router).url).toBe(`/designer?template=${id}`);

		picker().value = '';
		picker().dispatchEvent(new Event('change'));
		await harness.fixture.whenStable();

		expect(TestBed.inject(Router).url).toBe('/designer');
	});
});
