import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { FillerComponent, provideDocumentBuilder } from 'document-builder';
import {
	DocumentPage,
	DocumentTemplate,
	ElementRegistry,
	FilledDocument,
	RandomIdGenerator,
	TemplateRepository,
	TemplateSerializer,
} from 'document-builder/core';
import { DEMO_CREDENTIAL_KEY } from '../../data/demo-credential-key.data';
import { DEMO_DOCUMENT_STORE } from '../../data/demo-document-store.data';
import { DEMO_TEMPLATE_STORE } from '../../data/demo-template-store.data';
import { FillerDemoPageComponent } from './filler-demo-page.component';

describe('FillerDemoPageComponent', () => {
	let harness: RouterTestingHarness;
	let templateId: string;

	beforeAll(async () => {
		// jsdom has no layout or modal dialogs.
		globalThis.ResizeObserver ??= class {
			observe(): void {}
			unobserve(): void {}
			disconnect(): void {}
		};
		HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement): void {
			this.setAttribute('open', '');
		};
		HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement): void {
			this.removeAttribute('open');
		};

		const registry = ElementRegistry.withBuiltIns();
		const template = new DocumentTemplate({
			id: 'filler-demo-lease',
			name: 'Lease',
			pages: [
				new DocumentPage({
					id: 'p-1',
					elements: [registry.create('boundField', { props: { path: 'client.name' } })],
				}),
			],
		});

		templateId = (
			await DEMO_TEMPLATE_STORE.save(new TemplateSerializer(registry).toData(template))
		).templateId;
	});

	beforeEach(async () => {
		TestBed.configureTestingModule({
			providers: [
				provideRouter([{ path: 'filler', component: FillerDemoPageComponent }]),
				provideDocumentBuilder({
					templateStore: DEMO_TEMPLATE_STORE,
					documentStore: DEMO_DOCUMENT_STORE,
				}),
			],
		});
	});

	afterEach(() => {
		localStorage.removeItem(DEMO_CREDENTIAL_KEY);
	});

	async function open(url: string): Promise<HTMLElement> {
		harness = await RouterTestingHarness.create(url);
		await settle();

		const element = harness.routeNativeElement;

		if (!element) {
			throw new Error('Expected the page.');
		}

		return element;
	}

	async function settle(): Promise<void> {
		await harness.fixture.whenStable();
		await new Promise((resolve) => setTimeout(resolve));
		await harness.fixture.whenStable();
	}

	function query(): URLSearchParams {
		return new URLSearchParams(TestBed.inject(Router).url.split('?')[1] ?? '');
	}

	function forgetButton(page: HTMLElement): HTMLButtonElement | undefined {
		return [...page.querySelectorAll('button')].find(
			(button) => button.textContent?.trim() === 'Forget this device',
		);
	}

	function selects(page: HTMLElement): HTMLSelectElement[] {
		return [...page.querySelectorAll<HTMLSelectElement>('.host-bar select')];
	}

	it('asks for a template while nothing is open', async () => {
		const page = await open('/filler');

		expect(page.querySelector('doc-filler')).toBeNull();
		expect(page.textContent).toContain('Choose a template');
	});

	it('starts a new document from the picked template', async () => {
		const page = await open('/filler');
		const [templates] = selects(page);

		templates.value = templateId;
		templates.dispatchEvent(new Event('change'));
		await settle();

		expect(query().get('template')).toBe(templateId);
		expect(page.querySelector('doc-filler')).toBeTruthy();
		expect(page.textContent).toContain('Lease');
	});

	it('fills new documents with the sample data', async () => {
		const page = await open(`/filler?template=${templateId}`);

		expect(page.querySelector('doc-filler-page')?.textContent).toContain('Ada Mokoena');
	});

	it('keeps a saved draft in the URL and lists it', async () => {
		const page = await open(`/filler?template=${templateId}`);
		const filler = harness.routeDebugElement?.query(By.directive(FillerComponent));
		const save = [...page.querySelectorAll('button')].find((button) =>
			button.textContent?.includes('Save draft'),
		);

		save?.click();
		await vi.waitFor(() => expect(query().get('document')).not.toBeNull());
		await settle();

		const documentId = query().get('document');

		expect(query().get('template')).toBeNull();
		expect(filler?.componentInstance).toBeInstanceOf(FillerComponent);
		expect(page.textContent).toContain('Draft saved.');
		expect(
			[...selects(page)[1].options].some(
				(option) => option.value === documentId && option.selected,
			),
		).toBe(true);
	});

	it('opens a saved document from the URL', async () => {
		const registry = ElementRegistry.withBuiltIns();
		const repository = new TemplateRepository(
			DEMO_TEMPLATE_STORE,
			new TemplateSerializer(registry),
		);
		const document = FilledDocument.start(
			await repository.load(templateId),
			{},
			new RandomIdGenerator(),
		);
		const saved = await DEMO_DOCUMENT_STORE.save(document.toData());
		const page = await open(`/filler?document=${saved.id}`);

		expect(page.querySelector('doc-filler-toolbar')).toBeTruthy();
		expect(page.textContent).toContain('draft, saved');
	});

	it('offers nothing to forget before this device registers', async () => {
		const page = await open('/filler');

		expect(forgetButton(page)).toBeUndefined();
	});

	it('forgets a registered device, so the next signature registers it again', async () => {
		localStorage.setItem(DEMO_CREDENTIAL_KEY, 'AQID');
		const page = await open('/filler');

		forgetButton(page)?.click();
		await settle();

		expect(localStorage.getItem(DEMO_CREDENTIAL_KEY)).toBeNull();
		expect(forgetButton(page)).toBeUndefined();
		expect(page.querySelector('[role=status]')?.textContent).toContain(
			'This device is forgotten',
		);
	});
});
