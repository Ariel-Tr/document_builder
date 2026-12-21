import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
	BindingResolver,
	DocumentElement,
	ElementInput,
	ElementProps,
	IElementCommon,
	ValueFormatter,
} from 'document-builder/core';
import { ElementCatalogService } from '../../elements/services/element-catalog.service';
import { ElementViewMode } from '../../elements/types/element-view-mode.type';
import { IElementViewOptions } from '../interfaces/element-view-options.interface';

/**
 * Draws one element with its registered view, the way the designer, the filler and the
 * print HTML do. Configure `TestBed` (with `provideDocumentBuilder()`) first.
 */
export class ElementViewHarness {
	private constructor(
		readonly fixture: ComponentFixture<object>,
		readonly element: DocumentElement,
	) {}

	static async render(
		type: string,
		options: IElementViewOptions = {},
	): Promise<ElementViewHarness> {
		const catalog = TestBed.inject(ElementCatalogService);
		const element = catalog.registry.create(type, options.init ?? {});
		const view = catalog.view(type);

		if (!view) {
			throw new Error(`No view for "${type}".`);
		}

		const harness = new ElementViewHarness(TestBed.createComponent(view), element);
		const ref = harness.fixture.componentRef;

		ref.setInput('element', element);
		ref.setInput('common', element.common);
		ref.setInput('props', element.props);
		ref.setInput('context', {
			resolver: new BindingResolver(options.data ?? {}),
			formatter: new ValueFormatter('en'),
		});
		ref.setInput('mode', options.mode ?? 'design');
		ref.setInput('value', options.value ?? null);
		await harness.fixture.whenStable();

		return harness;
	}

	get host(): HTMLElement {
		return this.fixture.nativeElement;
	}

	get text(): string {
		return this.host.textContent?.replace(/\s+/g, ' ').trim() ?? '';
	}

	/** Changes props and redraws. */
	async props(patch: Partial<ElementProps>): Promise<void> {
		this.element.updateProps(patch);
		this.fixture.componentRef.setInput('props', this.element.props);
		await this.fixture.whenStable();
	}

	/** Changes common state and redraws. */
	async common(patch: Partial<IElementCommon>): Promise<void> {
		this.element.updateCommon(patch);
		this.fixture.componentRef.setInput('common', this.element.common);
		await this.fixture.whenStable();
	}

	async mode(mode: ElementViewMode): Promise<void> {
		this.fixture.componentRef.setInput('mode', mode);
		await this.fixture.whenStable();
	}

	async value(value: ElementInput | null): Promise<void> {
		this.fixture.componentRef.setInput('value', value);
		await this.fixture.whenStable();
	}

	/** The inline style of the first element matching `selector`. */
	style(selector: string): CSSStyleDeclaration {
		const found = this.host.querySelector<HTMLElement>(selector);

		if (!found) {
			throw new Error(`Nothing matches "${selector}".`);
		}

		return found.style;
	}
}
