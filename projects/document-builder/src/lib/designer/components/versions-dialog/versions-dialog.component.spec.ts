import { ComponentFixture } from '@angular/core/testing';
import { ITemplateVersionInfo } from 'document-builder/core';
import { BrowserStubs } from '../../../testing/model/browser-stubs.model';
import { DesignerTestBed } from '../../../testing/model/designer-test-bed.model';
import { VersionsDialogComponent } from './versions-dialog.component';

describe('VersionsDialogComponent', () => {
	let bed: DesignerTestBed;

	beforeAll(() => {
		BrowserStubs.install();
	});

	async function open(): Promise<ComponentFixture<VersionsDialogComponent>> {
		const fixture = await bed.render(VersionsDialogComponent, { open: true });
		await new Promise((resolve) => setTimeout(resolve));
		await fixture.whenStable();

		return fixture;
	}

	beforeEach(async () => {
		bed = await DesignerTestBed.create();
	});

	it('says when there are no saved versions', async () => {
		const host: HTMLElement = (await open()).nativeElement;

		expect(host.textContent).toContain('No saved versions yet.');
	});

	it('lists versions newest first, marking the current one', async () => {
		await bed.editor.save();
		await bed.editor.save();
		const host: HTMLElement = (await open()).nativeElement;
		const rows = [...host.querySelectorAll('.version')];

		expect(rows.map((row) => row.querySelector('.name')?.textContent?.trim())).toEqual([
			'Version 2 Current',
			'Version 1',
		]);
		expect(rows[0].querySelector('button')).toBeNull();
	});

	it('restores an older version, then reports it and closes', async () => {
		bed.actions.addElement('text');
		await bed.editor.save();
		bed.actions.addElement('ellipse');
		await bed.editor.save();
		const fixture = await open();
		const events: (ITemplateVersionInfo | 'closed')[] = [];
		fixture.componentInstance.restored.subscribe((info) => events.push(info));
		fixture.componentInstance.closed.subscribe(() => events.push('closed'));

		(fixture.nativeElement as HTMLElement)
			.querySelector<HTMLButtonElement>('.version button')
			?.click();
		await new Promise((resolve) => setTimeout(resolve));

		expect(bed.template.elements()).toHaveLength(1);
		expect(events).toEqual([expect.objectContaining({ version: 3 }), 'closed']);
	});

	it('warns that restoring replaces unsaved changes', async () => {
		await bed.editor.save();
		bed.actions.addElement('text');
		const host: HTMLElement = (await open()).nativeElement;

		expect(host.textContent).toContain('Restoring replaces your unsaved changes.');
	});
});
