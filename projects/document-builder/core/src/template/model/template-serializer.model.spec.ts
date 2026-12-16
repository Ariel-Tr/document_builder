import { ElementRegistry } from '../../elements/model/element-registry.model';
import { UnknownElementTypeError } from '../../elements/model/unknown-element-type-error.model';
import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { TemplateMigrationError } from '../../migrations/model/template-migration-error.model';
import { JsonFormatError } from '../../shared/model/json-format-error.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from './document-page.model';
import { DocumentTemplate } from './document-template.model';
import { TemplateSerializer } from './template-serializer.model';

describe('TemplateSerializer', () => {
	const ids = new SequentialIdGenerator('id');
	const registry = ElementRegistry.withBuiltIns(ids);
	const serializer = new TemplateSerializer(registry);

	function sample(): DocumentTemplate {
		const watermark = registry.create('watermark', { props: { text: 'DRAFT' } });

		if (!(watermark instanceof WatermarkElement)) {
			throw new Error('Expected a watermark.');
		}

		return new DocumentTemplate({
			id: 'tpl',
			name: 'Invoice',
			version: 3,
			pageLimit: 4,
			pages: [
				new DocumentPage({
					id: 'p-1',
					orientation: 'landscape',
					elements: [
						registry.create('text', { props: { text: 'Hello {{client.name}}' } }),
						registry.create('barcode', {
							props: { format: 'code128', value: 'INV-1' },
						}),
					],
				}),
				new DocumentPage({
					id: 'p-2',
					format: 'custom',
					customSize: { widthMm: 100, heightMm: 150 },
					backgroundAssetId: 'scan-1',
					elements: [registry.create('signature', { required: true })],
				}),
			],
			watermarks: [watermark],
		});
	}

	it('round-trips a template through JSON', () => {
		const template = sample();
		const loaded = serializer.fromJson(serializer.toJson(template));

		expect(loaded.toData()).toEqual(template.toData());
		expect(loaded.toData().schemaVersion).toBe(1);
	});

	it('repairs invalid values inside elements instead of failing', () => {
		const data = structuredClone(sample().toData());
		const raw = {
			...data,
			pages: [
				{
					...data.pages[0],
					elements: [
						{
							id: 'e',
							type: 'text',
							opacity: 9,
							box: 'nonsense',
							props: { fontSize: 'big' },
						},
					],
				},
			],
		};
		const element = serializer.fromData(raw).pages[0].elements[0];

		expect(element.common.opacity).toBe(1);
		expect(element.common.box).toEqual({ x: 10, y: 10, width: 40, height: 6 });
		expect(element.props['fontSize']).toBe(11);
	});

	it('rejects structural problems with the exact path', () => {
		const data = sample().toData();

		expect(() => serializer.fromData({ ...data, name: 4 })).toThrow(
			new JsonFormatError('$.name', 'a string'),
		);
		expect(() =>
			serializer.fromData({ ...data, pages: [{ ...data.pages[0], format: 'a3' }] }),
		).toThrow(JsonFormatError);
		expect(() =>
			serializer.fromData({
				...data,
				pages: [{ ...data.pages[0], elements: [{ id: 'e', type: 'hologram', props: {} }] }],
			}),
		).toThrow(UnknownElementTypeError);
	});

	it('keeps watermarks off pages and page elements out of watermarks', () => {
		const data = sample().toData();

		expect(() =>
			serializer.fromData({
				...data,
				pages: [{ ...data.pages[0], elements: [data.watermarks[0]] }],
				watermarks: [],
			}),
		).toThrow('belongs on a page');
		expect(() =>
			serializer.fromData({ ...data, watermarks: [data.pages[0].elements[0]] }),
		).toThrow('a watermark');
	});

	it('refuses templates from a newer plugin and non-objects', () => {
		expect(() => serializer.fromData({ ...sample().toData(), schemaVersion: 99 })).toThrow(
			TemplateMigrationError,
		);
		expect(() => serializer.fromJson('[]')).toThrow(TemplateMigrationError);
	});
});
