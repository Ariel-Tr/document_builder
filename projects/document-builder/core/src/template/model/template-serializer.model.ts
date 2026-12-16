import { ElementRegistry } from '../../elements/model/element-registry.model';
import { DocumentElement } from '../../elements/model/document-element.model';
import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { TEMPLATE_MIGRATIONS } from '../../migrations/data/template-migrations.data';
import { MigrationRunner } from '../../migrations/model/migration-runner.model';
import { JsonFormatError } from '../../shared/model/json-format-error.model';
import { JsonReader } from '../../shared/model/json-reader.model';
import { PAGE_FORMATS } from '../data/page-formats.data';
import { PAGE_ORIENTATIONS } from '../data/page-orientations.data';
import { IPageDimensions } from '../interfaces/page-dimensions.interface';
import { ITemplateData } from '../interfaces/template-data.interface';
import { DocumentPage } from './document-page.model';
import { DocumentTemplate } from './document-template.model';

/**
 * Saves templates to JSON and loads them back. Loading migrates older schema
 * versions first, then checks every value, so stored data can't create an invalid template.
 */
export class TemplateSerializer {
	constructor(
		private readonly registry: ElementRegistry,
		private readonly migrations = new MigrationRunner(TEMPLATE_MIGRATIONS),
	) {}

	toData(template: DocumentTemplate): ITemplateData {
		return template.toData();
	}

	toJson(template: DocumentTemplate): string {
		return JSON.stringify(template.toData());
	}

	/** Throws `TemplateMigrationError`, `JsonFormatError` or `UnknownElementTypeError` for bad input. */
	fromData(raw: unknown): DocumentTemplate {
		const data = new JsonReader(this.migrations.run(raw));

		return new DocumentTemplate({
			id: data.string('id'),
			name: data.string('name'),
			version: data.number('version'),
			pageLimit: data.nullableNumber('pageLimit'),
			pages: data.objects('pages').map((page) => this.readPage(page)),
			watermarks: data.objects('watermarks').map((item) => this.readWatermark(item)),
		});
	}

	fromJson(json: string): DocumentTemplate {
		return this.fromData(JSON.parse(json));
	}

	private readPage(page: JsonReader): DocumentPage {
		return new DocumentPage({
			id: page.string('id'),
			format: page.option('format', PAGE_FORMATS),
			orientation: page.option('orientation', PAGE_ORIENTATIONS),
			customSize: TemplateSerializer.readSize(page),
			backgroundAssetId: page.nullableString('backgroundAssetId'),
			elements: page.objects('elements').map((item) => this.readPageElement(item)),
		});
	}

	private readPageElement(item: JsonReader): DocumentElement {
		const element = this.readElement(item);

		if (this.registry.get(element.type).placement !== 'page') {
			throw new JsonFormatError(`element ${element.id}`, 'an element that belongs on a page');
		}

		return element;
	}

	private readWatermark(item: JsonReader): WatermarkElement {
		const element = this.readElement(item);

		if (!(element instanceof WatermarkElement)) {
			throw new JsonFormatError(`element ${element.id}`, 'a watermark');
		}

		return element;
	}

	private readElement(item: JsonReader): DocumentElement {
		let props = {};

		if (item.has('props')) {
			props = item.object('props').raw;
		}

		return this.registry.fromData({
			...item.raw,
			id: item.string('id'),
			type: item.string('type'),
			props,
		});
	}

	private static readSize(page: JsonReader): IPageDimensions | null {
		const size = page.nullableObject('customSize');

		if (!size) {
			return null;
		}

		return { widthMm: size.number('widthMm'), heightMm: size.number('heightMm') };
	}
}
