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
import { PROPERTY_GROUPS } from '../../designer/data/property-groups.data';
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

/** Option labels are `<labelKey>.<option>`, for every select in the properties panel. */
function optionLabelKeys(): string[] {
	return [
		...BUILT_IN_ELEMENT_DEFINITIONS.flatMap((definition) => definition.schema.descriptors),
		...COMMON_PROPERTY_DESCRIPTORS,
	].flatMap((descriptor) =>
		(descriptor.options ?? []).map((option) => `${descriptor.labelKey}.${option}`),
	);
}

/** Keys the designer builds from a prefix and a value. */
function designerKeys(): string[] {
	const imageSources =
		BUILT_IN_ELEMENT_DEFINITIONS.find(
			(definition) => definition.type === 'image',
		)?.schema.descriptors.find((descriptor) => descriptor.key === 'source')?.options ?? [];

	return [
		...PROPERTY_GROUPS.map((group) => `designer.group.${group}`),
		...imageSources.map((source) => `designer.image.empty.${source}`),
		...['empty', 'invalid'].map((state) => `designer.barcode.${state}`),
		...['a4', 'letter', 'custom'].map((format) => `designer.page.format.${format}`),
		...['portrait', 'landscape'].map((side) => `designer.page.orientation.${side}`),
		...['x', 'y', 'width', 'height'].map((key) => `designer.rect.${key}`),
	];
}

describe('English translations', () => {
	it('have text for every label the core uses', () => {
		const dictionary: Readonly<Record<string, string>> = EN_TRANSLATIONS;
		const missing = coreLabelKeys().filter((key) => !(key in dictionary));

		expect(missing).toEqual([]);
	});

	it('have text for every select option', () => {
		const dictionary: Readonly<Record<string, string>> = EN_TRANSLATIONS;

		expect(optionLabelKeys().filter((key) => !(key in dictionary))).toEqual([]);
	});

	it('have text for the keys the designer builds', () => {
		const dictionary: Readonly<Record<string, string>> = EN_TRANSLATIONS;

		expect(designerKeys().filter((key) => !(key in dictionary))).toEqual([]);
	});

	it('have no empty text', () => {
		expect(Object.values(EN_TRANSLATIONS).filter((text) => text.trim() === '')).toEqual([]);
	});
});
