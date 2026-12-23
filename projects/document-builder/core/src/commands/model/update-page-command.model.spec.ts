import { DocumentPage } from '../../template/model/document-page.model';
import { UpdatePageCommand } from './update-page-command.model';

describe('UpdatePageCommand', () => {
	it('changes the size, orientation and background, and restores them on undo', () => {
		const page = new DocumentPage({ id: 'p-1' });
		const update = new UpdatePageCommand(page, {
			format: 'custom',
			customSize: { widthMm: 100, heightMm: 150 },
			orientation: 'landscape',
			backgroundAssetId: 'scan',
		});

		update.execute();
		expect(page).toMatchObject({
			format: 'custom',
			orientation: 'landscape',
			backgroundAssetId: 'scan',
		});
		expect(page.customSize).toEqual({ widthMm: 100, heightMm: 150 });

		update.undo();
		expect(page).toMatchObject({
			format: 'a4',
			orientation: 'portrait',
			backgroundAssetId: null,
		});
		expect(page.customSize).toBeNull();
		expect(update.labelKey).toBe('command.updatePage');
	});

	it('leaves what the patch does not name', () => {
		const page = new DocumentPage({ id: 'p-1' });
		page.setOrientation('landscape');

		new UpdatePageCommand(page, { format: 'letter' }).execute();

		expect(page).toMatchObject({ format: 'letter', orientation: 'landscape' });
	});
});
