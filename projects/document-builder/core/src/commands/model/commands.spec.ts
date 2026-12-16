import { DocumentElement } from '../../elements/model/document-element.model';
import { ElementRegistry } from '../../elements/model/element-registry.model';
import { WatermarkElement } from '../../elements/model/watermark-element.model';
import { SequentialIdGenerator } from '../../shared/model/sequential-id-generator.model';
import { DocumentPage } from '../../template/model/document-page.model';
import { DocumentTemplate } from '../../template/model/document-template.model';
import { LastPageError } from '../../template/model/last-page-error.model';
import { PageLimitExceededError } from '../../template/model/page-limit-exceeded-error.model';
import { AddElementCommand } from './add-element-command.model';
import { AddPageCommand } from './add-page-command.model';
import { AddWatermarkCommand } from './add-watermark-command.model';
import { CommandHistory } from './command-history.model';
import { CompositeCommand } from './composite-command.model';
import { MovePageCommand } from './move-page-command.model';
import { RemoveElementCommand } from './remove-element-command.model';
import { RemovePageCommand } from './remove-page-command.model';
import { RemoveWatermarkCommand } from './remove-watermark-command.model';
import { ReorderElementCommand } from './reorder-element-command.model';
import { UpdateElementCommand } from './update-element-command.model';
import { UpdatePageCommand } from './update-page-command.model';
import { UpdateTemplateCommand } from './update-template-command.model';

describe('template commands', () => {
	let registry: ElementRegistry;
	let template: DocumentTemplate;
	let page: DocumentPage;
	let history: CommandHistory;

	beforeEach(() => {
		const ids = new SequentialIdGenerator('id');
		registry = ElementRegistry.withBuiltIns(ids);
		template = DocumentTemplate.blank(ids, 'Invoice');
		page = template.pages[0];
		history = new CommandHistory();
	});

	function add(id: string): DocumentElement {
		const element = registry.create('rectangle', { id });
		history.execute(new AddElementCommand(template, page.id, element));
		history.seal();

		return element;
	}

	function ids(): string[] {
		return page.elements.map((element) => element.id);
	}

	it('adds and removes elements, restoring their position', () => {
		add('a');
		add('b');
		add('c');
		history.execute(new RemoveElementCommand(template, 'b'));

		expect(ids()).toEqual(['a', 'c']);
		history.undo();
		expect(ids()).toEqual(['a', 'b', 'c']);
		history.undo();
		expect(ids()).toEqual(['a', 'b']);
	});

	it('reorders elements and undoes it', () => {
		add('a');
		add('b');
		history.execute(new ReorderElementCommand(page, 'a', 1));

		expect(ids()).toEqual(['b', 'a']);
		history.undo();
		expect(ids()).toEqual(['a', 'b']);
	});

	it('merges one drag into a single undo step', () => {
		const element = add('a');

		for (const x of [11, 12, 13]) {
			history.execute(
				new UpdateElementCommand(
					element,
					{ common: { box: { ...element.common.box, x } } },
					'drag',
				),
			);
		}

		history.seal();

		expect(element.common.box.x).toBe(13);
		history.undo();
		expect(element.common.box.x).toBe(10);
		history.redo();
		expect(element.common.box.x).toBe(13);
	});

	it('keeps separate gestures and sealed steps apart', () => {
		const element = add('a');

		history.execute(new UpdateElementCommand(element, { common: { opacity: 0.5 } }, 'drag'));
		history.seal();
		history.execute(new UpdateElementCommand(element, { common: { opacity: 0.2 } }, 'drag'));
		history.execute(new UpdateElementCommand(element, { props: { cornerRadius: 4 } }));

		history.undo();
		expect(element.props['cornerRadius']).toBe(0);
		expect(element.common.opacity).toBe(0.2);
		history.undo();
		expect(element.common.opacity).toBe(0.5);
		history.undo();
		expect(element.common.opacity).toBe(1);
	});

	it('groups several changes into one step', () => {
		const a = add('a');
		const b = add('b');

		history.execute(
			new CompositeCommand([
				new UpdateElementCommand(a, { common: { rotation: 45 } }),
				new UpdateElementCommand(b, { common: { rotation: 90 } }),
			]),
		);

		expect([a.common.rotation, b.common.rotation]).toEqual([45, 90]);
		history.undo();
		expect([a.common.rotation, b.common.rotation]).toEqual([0, 0]);
	});

	it('merges a dragged multi-selection into one step', () => {
		const a = add('a');
		const b = add('b');

		for (const y of [20, 30]) {
			history.execute(
				new CompositeCommand([
					new UpdateElementCommand(
						a,
						{ common: { box: { ...a.common.box, y } } },
						'group-drag',
					),
					new UpdateElementCommand(
						b,
						{ common: { box: { ...b.common.box, y } } },
						'group-drag',
					),
				]),
			);
		}

		history.undo();
		expect([a.common.box.y, b.common.box.y]).toEqual([10, 10]);
	});

	it('adds, moves, updates and removes pages', () => {
		const second = new DocumentPage({ id: 'p-2' });

		history.execute(new AddPageCommand(template, second, 1, null));
		history.execute(new MovePageCommand(template, 'p-2', 0));
		history.execute(
			new UpdatePageCommand(second, { orientation: 'landscape', backgroundAssetId: 'scan' }),
		);

		expect(template.pages.map((item) => item.id)).toEqual(['p-2', page.id]);
		expect(second.orientation).toBe('landscape');

		history.execute(new RemovePageCommand(template, 'p-2'));
		expect(template.pages).toHaveLength(1);

		history.undo();
		history.undo();
		expect(template.pages.map((item) => item.id)).toEqual(['p-2', page.id]);
		expect(second.orientation).toBe('portrait');
		expect(second.backgroundAssetId).toBeNull();
		history.undo();
		history.undo();
		expect(template.pages).toHaveLength(1);
	});

	it('refuses pages over the limit and removing the last page', () => {
		template.setPageLimit(1);

		expect(() =>
			history.execute(new AddPageCommand(template, new DocumentPage({ id: 'x' }), 1, null)),
		).toThrow(PageLimitExceededError);
		expect(() => history.execute(new RemovePageCommand(template, page.id))).toThrow(
			LastPageError,
		);
		expect(history.canUndo).toBe(false);
	});

	it('adds and removes watermarks', () => {
		const watermark = registry.create('watermark');

		if (!(watermark instanceof WatermarkElement)) {
			throw new Error('Expected a watermark.');
		}

		history.execute(new AddWatermarkCommand(template, watermark));
		history.execute(new RemoveWatermarkCommand(template, watermark.id));
		expect(template.watermarks).toHaveLength(0);
		history.undo();
		expect(template.watermarks).toEqual([watermark]);
		history.undo();
		expect(template.watermarks).toHaveLength(0);
	});

	it('renames the template and changes its page limit', () => {
		history.execute(new UpdateTemplateCommand(template, { name: 'Quote', pageLimit: 3 }));

		expect([template.name, template.pageLimit]).toEqual(['Quote', 3]);
		history.undo();
		expect([template.name, template.pageLimit]).toEqual(['Invoice', null]);
	});
});

describe('CompositeCommand merging', () => {
	it('merges nothing when only some parts belong to the gesture', () => {
		const registry = ElementRegistry.withBuiltIns(new SequentialIdGenerator('id'));
		const a = registry.create('rectangle');
		const b = registry.create('rectangle');
		const history = new CommandHistory();

		history.execute(
			new CompositeCommand([
				new UpdateElementCommand(a, { common: { opacity: 0.5 } }, 'drag'),
				new UpdateElementCommand(b, { common: { opacity: 0.5 } }, 'drag'),
			]),
		);
		history.execute(
			new CompositeCommand([
				new UpdateElementCommand(a, { common: { opacity: 0.2 } }, 'drag'),
				new UpdateElementCommand(b, { common: { opacity: 0.2 } }, 'other'),
			]),
		);

		history.undo();
		expect([a.common.opacity, b.common.opacity]).toEqual([0.5, 0.5]);
		history.undo();
		expect([a.common.opacity, b.common.opacity]).toEqual([1, 1]);
	});
});
