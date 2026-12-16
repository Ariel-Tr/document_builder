import { BindingResolver } from '../../binding/model/binding-resolver.model';
import { ValueFormatter } from '../../binding/model/value-formatter.model';
import { IValueContext } from '../../elements/interfaces/value-context.interface';
import { DocumentElement } from '../../elements/model/document-element.model';
import { ElementRegistry } from '../../elements/model/element-registry.model';
import { JsonFormatError } from '../../shared/model/json-format-error.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from '../../template/model/document-page.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { CompletedDocumentError } from './completed-document-error.model';
import { DocumentInputError } from './document-input-error.model';
import { FilledDocument } from './filled-document.model';
import { IncompleteDocumentError } from './incomplete-document-error.model';

describe('FilledDocument', () => {
	const data = { client: { name: 'Ada' } };
	const context: IValueContext = {
		resolver: new BindingResolver(data),
		formatter: new ValueFormatter('en-GB'),
	};
	const now = new Date(Date.UTC(2026, 11, 16, 12, 0));
	const signedAt = '2026-12-16T12:00:00.000Z';

	let ids: SequentialIdGenerator;
	let registry: ElementRegistry;

	beforeEach(() => {
		ids = new SequentialIdGenerator('id');
		registry = ElementRegistry.withBuiltIns(ids);
	});

	function setup(elements: DocumentElement[]): {
		template: DocumentTemplate;
		document: FilledDocument;
	} {
		const template = new DocumentTemplate({
			id: 'tpl',
			name: 'Contract',
			version: 2,
			pages: [new DocumentPage({ id: 'p-1', elements })],
		});

		return { template, document: FilledDocument.start(template, data, ids, now) };
	}

	it('starts as a draft pinned to the saved template version', () => {
		const { document } = setup([]);

		expect(document.toData()).toMatchObject({
			templateId: 'tpl',
			templateVersion: 2,
			status: 'draft',
			data,
			createdAt: signedAt,
			completedAt: null,
		});
	});

	it('needs a saved template', () => {
		expect(() => FilledDocument.start(DocumentTemplate.blank(ids), {}, ids)).toThrow(
			DocumentInputError,
		);
	});

	it('accepts only the input kind each element takes', () => {
		const text = registry.create('text');
		const date = registry.create('date', { props: { source: 'filler' } });
		const { document } = setup([text, date]);

		expect(() => document.setInput(text, { kind: 'text', value: 'x' })).toThrow(
			"can't be filled in",
		);
		expect(() => document.setInput(date, { kind: 'text', value: 'x' })).toThrow('takes a date');
		expect(() => document.setInput(date, { kind: 'date', value: '2026-02-30' })).toThrow(
			'is not a date',
		);
		expect(() => document.setInput(date, { kind: 'date', value: '16/12/2026' })).toThrow(
			'is not a date',
		);

		document.setInput(date, { kind: 'date', value: '2026-12-16' });

		expect(document.input(date.id)).toEqual({ kind: 'date', value: '2026-12-16' });
	});

	it('lists required elements that are still empty', () => {
		const name = registry.create('boundField', {
			required: true,
			props: { path: 'client.name', editable: true },
		});
		const phone = registry.create('boundField', {
			required: true,
			props: { path: 'client.phone', editable: true },
		});
		const photo = registry.create('image', { required: true, props: { source: 'filler' } });
		const optional = registry.create('date', { props: { source: 'filler' } });
		const { template, document } = setup([name, phone, photo, optional]);

		expect(document.problems(template, context)).toEqual([
			{ elementId: phone.id, reason: 'missing' },
			{ elementId: photo.id, reason: 'missing' },
		]);

		document.setInput(phone, { kind: 'text', value: '021 555 0100' });
		document.setInput(photo, { kind: 'image', assetId: 'photo-1' });

		expect(document.problems(template, context)).toEqual([]);
	});

	it('requires a confirmed device check when the signature asks for it', () => {
		const signature = registry.create('signature', {
			required: true,
			props: { confirmation: 'required' },
		});
		const { template, document } = setup([signature]);
		const record = { elementId: signature.id, at: signedAt, proof: null };

		expect(() => document.recordConfirmation({ ...record, status: 'confirmed' })).toThrow(
			'no signature',
		);

		document.setInput(signature, { kind: 'signature', assetId: 'sig-1', signedAt });
		expect(document.problems(template, context)).toEqual([
			{ elementId: signature.id, reason: 'unconfirmed' },
		]);

		document.recordConfirmation({ ...record, status: 'unconfirmed' });
		expect(document.problems(template, context)).toHaveLength(1);

		document.recordConfirmation({ ...record, status: 'confirmed' });
		expect(document.problems(template, context)).toEqual([]);

		document.setInput(signature, { kind: 'signature', assetId: 'sig-2', signedAt });
		expect(document.confirmation(signature.id)).toBeNull();
	});

	it('records an unconfirmed signature when confirmation is only preferred', () => {
		const signature = registry.create('signature', { required: true });
		const { template, document } = setup([signature]);

		document.setInput(signature, { kind: 'signature', assetId: 'sig-1', signedAt });
		document.recordConfirmation({
			elementId: signature.id,
			status: 'unconfirmed',
			at: signedAt,
			proof: null,
		});

		expect(document.problems(template, context)).toEqual([]);
		expect(document.confirmations).toHaveLength(1);
	});

	it('moves filler-movable elements only, inside their area', () => {
		const fixed = registry.create('text');
		const movable = registry.create('image', {
			fillerMovable: true,
			movableArea: { x: 50, y: 50, width: 40, height: 40 },
			box: { x: 60, y: 60, width: 20, height: 20 },
		});
		const { document } = setup([fixed, movable]);

		expect(() => document.moveElement(fixed, { x: 0, y: 0, width: 5, height: 5 })).toThrow(
			"can't be moved",
		);
		expect(
			document.moveElement(movable, { x: 0, y: 85, width: 20, height: 20 }).toJSON(),
		).toEqual({
			x: 50,
			y: 70,
			width: 20,
			height: 20,
		});
		expect(document.boxFor(movable).toJSON()).toEqual({ x: 50, y: 70, width: 20, height: 20 });
		expect(document.boxFor(fixed).toJSON()).toEqual(fixed.common.box);
	});

	it('completes once nothing is missing, and never changes after', () => {
		const date = registry.create('date', { required: true, props: { source: 'filler' } });
		const { template, document } = setup([date]);

		expect(() => document.complete(template, context, now)).toThrow(IncompleteDocumentError);

		document.setInput(date, { kind: 'date', value: '2026-12-16' });
		document.complete(template, context, now);

		expect(document.status).toBe('completed');
		expect(document.completedAt).toBe(signedAt);
		expect(() => document.setInput(date, { kind: 'date', value: '2026-12-17' })).toThrow(
			CompletedDocumentError,
		);
		expect(() => document.clearInput(date.id)).toThrow(CompletedDocumentError);
		expect(() => document.complete(template, context)).toThrow(CompletedDocumentError);
	});

	it('only completes against the template version it was filled from', () => {
		const { template, document } = setup([]);

		template.markSaved(3);

		expect(() => document.complete(template, context)).toThrow('different template version');
	});

	it('round-trips through JSON and checks stored values', () => {
		const signature = registry.create('signature');
		const movable = registry.create('rectangle', { fillerMovable: true });
		const { document } = setup([signature, movable]);

		document.setInput(signature, { kind: 'signature', assetId: 'sig-1', signedAt });
		document.recordConfirmation({
			elementId: signature.id,
			status: 'confirmed',
			at: signedAt,
			proof: { id: 'cred' },
		});
		document.moveElement(movable, { x: 5, y: 5, width: 10, height: 10 });

		const stored = JSON.parse(JSON.stringify(document.toData()));

		expect(FilledDocument.fromData(stored).toData()).toEqual(document.toData());
		expect(() => FilledDocument.fromData({ ...stored, status: 'archived' })).toThrow(
			JsonFormatError,
		);
		expect(() => FilledDocument.fromData({ ...stored, schemaVersion: 99 })).toThrow(
			JsonFormatError,
		);
		expect(() =>
			FilledDocument.fromData({ ...stored, inputs: { x: { kind: 'date', value: 'soon' } } }),
		).toThrow(DocumentInputError);
		expect(() => FilledDocument.fromData({ ...stored, boxes: { x: { x: 1 } } })).toThrow(
			JsonFormatError,
		);
	});
});
