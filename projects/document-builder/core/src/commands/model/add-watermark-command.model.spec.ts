import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { AddWatermarkCommand } from './add-watermark-command.model';

describe('AddWatermarkCommand', () => {
	it('adds a watermark and takes it away on undo', () => {
		const ids = new SequentialIdGenerator('id');
		const template = DocumentTemplate.blank(ids, 'Invoice');
		const watermark = ElementRegistry.withBuiltIns(ids).create('watermark');

		if (!(watermark instanceof WatermarkElement)) {
			throw new Error('Expected a watermark.');
		}

		const add = new AddWatermarkCommand(template, watermark);

		add.execute();
		expect(template.watermarks).toEqual([watermark]);

		add.undo();
		expect(template.watermarks).toEqual([]);
		expect(add.labelKey).toBe('command.addWatermark');
	});
});
