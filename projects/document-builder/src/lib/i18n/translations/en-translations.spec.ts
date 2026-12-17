import {
	AddElementCommand,
	AddPageCommand,
	AddWatermarkCommand,
	BarcodeEncoderRegistry,
	BUILT_IN_ELEMENT_DEFINITIONS,
	COMMON_PROPERTY_DESCRIPTORS,
	Command,
	CompositeCommand,
	DocumentPage,
	DocumentTemplate,
	ElementRegistry,
	MovePageCommand,
	RemoveElementCommand,
	RemovePageCommand,
	RemoveWatermarkCommand,
	ReorderElementCommand,
	SequentialIdGenerator,
	UpdateElementCommand,
	UpdatePageCommand,
	UpdateTemplateCommand,
	WatermarkElement,
} from 'document-builder/core';
import EN_TRANSLATIONS from './en.json';

/** Every label key the core hands to the UI. */
function coreLabelKeys(): string[] {
	const ids = new SequentialIdGenerator('id');
	const template = DocumentTemplate.blank(ids);
	const page = template.pages[0];
	const element = ElementRegistry.withBuiltIns(ids).create('text');
	const watermark = ElementRegistry.withBuiltIns(ids).create('watermark');

	if (!(watermark instanceof WatermarkElement)) {
		throw new Error('Expected a watermark.');
	}

	const commands: Command[] = [
		new AddElementCommand(template, page.id, element),
		new RemoveElementCommand(template, element.id),
		new UpdateElementCommand(element, {}),
		new ReorderElementCommand(page, element.id, 0),
		new CompositeCommand([]),
		new AddPageCommand(template, new DocumentPage({ id: 'p-2' }), 1, null),
		new RemovePageCommand(template, page.id),
		new MovePageCommand(template, page.id, 0),
		new UpdatePageCommand(page, {}),
		new AddWatermarkCommand(template, watermark),
		new RemoveWatermarkCommand(template, watermark.id),
		new UpdateTemplateCommand(template, {}),
	];

	return [
		...BUILT_IN_ELEMENT_DEFINITIONS.flatMap((definition) => [
			definition.labelKey,
			...definition.schema.descriptors.map((descriptor) => descriptor.labelKey),
		]),
		...COMMON_PROPERTY_DESCRIPTORS.map((descriptor) => descriptor.labelKey),
		...BarcodeEncoderRegistry.withBuiltIns()
			.list()
			.map((encoder) => encoder.labelKey),
		...commands.map((command) => command.labelKey),
	];
}

describe('English translations', () => {
	it('have text for every label the core uses', () => {
		const dictionary: Readonly<Record<string, string>> = EN_TRANSLATIONS;
		const missing = coreLabelKeys().filter((key) => !(key in dictionary));

		expect(missing).toEqual([]);
	});

	it('have no empty text', () => {
		expect(Object.values(EN_TRANSLATIONS).filter((text) => text.trim() === '')).toEqual([]);
	});
});
