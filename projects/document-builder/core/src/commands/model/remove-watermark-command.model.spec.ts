import { ElementRegistry } from '../../elements/model/element-registry.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { RemoveWatermarkCommand } from './remove-watermark-command.model';

describe('RemoveWatermarkCommand', () => {
	it('removes a watermark and puts it back in its place on undo', () => {
		const ids = new SequentialIdGenerator('id');
		const registry = ElementRegistry.withBuiltIns(ids);
		const template = DocumentTemplate.blank(ids, 'Invoice');
		const watermarks = [0, 1, 2].map(() => registry.create('watermark'));

		for (const watermark of watermarks) {
			if (!(watermark instanceof WatermarkElement)) {
				throw new Error('Expected a watermark.');
			}

			template.insertWatermark(watermark);
		}

		const remove = new RemoveWatermarkCommand(template, watermarks[1].id);

		remove.execute();
		expect(template.watermarks).toEqual([watermarks[0], watermarks[2]]);

		remove.undo();
		expect(template.watermarks).toEqual(watermarks);
		expect(remove.labelKey).toBe('command.removeWatermark');
	});
});
