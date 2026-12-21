import { ComponentFixture } from '@angular/core/testing';
import { IDocumentBuilderConfig } from '../../../config/interfaces/document-builder-config.interface';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { TestAssetStore } from '../../../testing/model/test-asset-store.model';
import { TestFile } from '../../../testing/model/test-file.model';
import { DesignerCanvasComponent } from './designer-canvas.component';

/** Calls back when asked, so a spec can report a new size. */
class ManualResizeObserver {
	static last: ManualResizeObserver | null = null;

	constructor(private readonly callback: ResizeObserverCallback) {
		ManualResizeObserver.last = this;
	}

	observe(): void {}
	unobserve(): void {}
	disconnect(): void {}

	trigger(): void {
		this.callback([], this);
	}
}

describe('DesignerCanvasComponent', () => {
	let bed: DesignerTestBed;
	let fixture: ComponentFixture<DesignerCanvasComponent>;
	let host: HTMLElement;

	beforeAll(() => {
		BrowserStubs.install();
		vi.stubGlobal('ResizeObserver', ManualResizeObserver);
	});

	afterAll(() => {
		vi.unstubAllGlobals();
	});

	async function render(config: IDocumentBuilderConfig = {}): Promise<void> {
		bed = await DesignerTestBed.create({ config });
		fixture = await bed.render(DesignerCanvasComponent);
		host = fixture.nativeElement;
	}

	async function changed(): Promise<void> {
		await fixture.whenStable();
	}

	function blocks(): HTMLElement[] {
		return [...host.querySelectorAll<HTMLElement>('.page-block')];
	}

	function pageButton(block: HTMLElement, label: string): HTMLButtonElement {
		const found = block.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

		if (!found) {
			throw new Error(`No "${label}" button.`);
		}

		return found;
	}

	function button(text: string): HTMLButtonElement {
		const found = [...host.querySelectorAll<HTMLButtonElement>('.page-actions button')].find(
			(item) => item.textContent?.includes(text),
		);

		if (!found) {
			throw new Error(`No "${text}" button.`);
		}

		return found;
	}

	it('tells the viewport the size of the canvas', async () => {
		await render();
		const scroll = host.querySelector('.scroll');

		if (!scroll) {
			throw new Error('Expected the scroll area.');
		}

		Object.defineProperty(scroll, 'clientWidth', { value: 800 });
		Object.defineProperty(scroll, 'clientHeight', { value: 600 });
		ManualResizeObserver.last?.trigger();

		expect(bed.viewport.area()).toEqual({ width: 800, height: 600 });
	});

	it('draws each page with its number and marks the active one', async () => {
		await render();
		button('Add page').click();
		await changed();

		expect(blocks().map((block) => block.getAttribute('aria-label'))).toEqual([
			'Page 1 of 2',
			'Page 2 of 2',
		]);
		expect(blocks()[1].classList).toContain('active');
	});

	it('moves, adds after and deletes pages, within the ends', async () => {
		await render();
		const [only] = blocks();

		expect(pageButton(only, 'Move page up').disabled).toBe(true);
		expect(pageButton(only, 'Move page down').disabled).toBe(true);
		expect(pageButton(only, 'Delete page').disabled).toBe(true);

		pageButton(only, 'Add page after this one').click();
		await changed();
		const first = bed.page(0);
		pageButton(blocks()[0], 'Move page down').click();
		await changed();

		expect(bed.page(1)).toBe(first);

		pageButton(blocks()[1], 'Delete page').click();
		await changed();

		expect(bed.template.pages).toHaveLength(1);
	});

	it('stops adding pages at the page limit and says so', async () => {
		await render({ pageLimit: 1 });

		expect(button('Add page').disabled).toBe(true);
		expect(pageButton(blocks()[0], 'Add page after this one').disabled).toBe(true);
		expect(host.textContent).toContain('The page limit is reached.');
	});

	it('needs an asset store to import pages', async () => {
		await render();

		expect(button('Import').disabled).toBe(true);
		expect(host.querySelector('.page-actions')?.textContent).toContain('asset');
	});

	it('imports the chosen files after the active page and lists refused ones', async () => {
		await render({ assetStore: new TestAssetStore() });
		const imported = vi.spyOn(bed.pageImport, 'import');
		const input = host.querySelector<HTMLInputElement>('input[type="file"]');

		if (!input) {
			throw new Error('Expected the file input.');
		}

		const file = TestFile.of('gif', 'logo.gif', 'image/gif');
		Object.defineProperty(input, 'files', { value: [file], configurable: true });
		input.dispatchEvent(new Event('change'));
		await new Promise((resolve) => setTimeout(resolve));
		await changed();

		expect(imported).toHaveBeenCalledWith([file], bed.page().id);
		expect(host.querySelector('[role="alert"]')?.textContent).toBe(
			'Not a PNG or JPG file: logo.gif.',
		);
	});

	it('notes that an imported page is an image', async () => {
		await render();
		bed.actions.updatePage(bed.page().id, { backgroundAssetId: 'asset-1' });
		await changed();

		expect(blocks()[0].querySelector('.note')?.textContent).toContain(
			'Imported pages become images',
		);
	});
});
