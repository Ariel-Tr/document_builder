import { BoundFieldElement, DateElement } from 'document-builder/core';
import { FillerTestBed } from '../../testing/model/filler-test-bed.model';

describe('FillerInputService', () => {
	async function setup(): Promise<FillerTestBed> {
		const bed = FillerTestBed.create();

		await bed.saveTemplate([
			bed.element('boundField', { id: 'name', props: { path: 'name', editable: true } }),
			bed.element('date', { id: 'date', props: { source: 'filler' } }),
		]);
		await bed.open({ data: { name: 'Ada' } });

		return bed;
	}

	function field(bed: FillerTestBed): BoundFieldElement {
		const element = bed.find('name');

		if (!(element instanceof BoundFieldElement)) {
			throw new Error('Expected a bound field.');
		}

		return element;
	}

	function date(bed: FillerTestBed): DateElement {
		const element = bed.find('date');

		if (!(element instanceof DateElement)) {
			throw new Error('Expected a date.');
		}

		return element;
	}

	it("shows the data value until the filler types, then the filler's text", async () => {
		const bed = await setup();

		expect(bed.inputs.text(field(bed))).toBe('Ada');

		bed.inputs.setText(field(bed), 'Grace');

		expect(bed.inputs.text(field(bed))).toBe('Grace');
	});

	it('keeps an emptied field empty', async () => {
		const bed = await setup();

		bed.inputs.setText(field(bed), '');

		expect(bed.inputs.text(field(bed))).toBe('');
		expect(bed.session.input('name')).toEqual({ kind: 'text', value: '' });
	});

	it('sets and clears a date', async () => {
		const bed = await setup();

		expect(bed.inputs.date(date(bed))).toBe('');

		bed.inputs.setDate(date(bed), '2026-12-23');
		expect(bed.inputs.date(date(bed))).toBe('2026-12-23');

		bed.inputs.setDate(date(bed), '');
		expect(bed.session.input('date')).toBeNull();
	});

	it('clears a date the document refuses, such as a five-digit year', async () => {
		const bed = await setup();

		bed.inputs.setDate(date(bed), '2026-12-23');
		bed.inputs.setDate(date(bed), '11520-02-07');

		expect(bed.session.input('date')).toBeNull();
	});

	it('says why a date was refused, until a date is set', async () => {
		const bed = await setup();

		bed.inputs.setDate(date(bed), '11520-02-07');
		bed.inputs.setDate(date(bed), '11520-02-08');

		expect(bed.overlay.notices()).toEqual([
			"That date can't be used. Check that the year has four digits.",
		]);

		bed.inputs.setDate(date(bed), '2026-12-23');

		expect(bed.overlay.notices()).toEqual([]);
	});
});
