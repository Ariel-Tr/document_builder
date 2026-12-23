import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { TestFile } from '../../testing/model/test-file.model';
import { UploadPolicyService } from './upload-policy.service';

describe('UploadPolicyService', () => {
	function create(maxSizeMb?: number): UploadPolicyService {
		TestBed.configureTestingModule({
			providers: [provideDocumentBuilder({ uploads: { maxSizeMb } })],
		});

		return TestBed.inject(UploadPolicyService);
	}

	it('allows 10 MB unless the host sets a limit', () => {
		expect(create().maxSizeMb).toBe(10);
		TestBed.resetTestingModule();
		const policy = create(2);

		expect(policy.maxSizeMb).toBe(2);
		expect(policy.maxSizeKb).toBe(2048);
		expect(policy.maxBytes).toBe(2 * 1024 * 1024);
	});

	it('checks files against the host limit', async () => {
		const policy = create(1);
		const check = await policy.check(
			[
				TestFile.of('png', 'ok.png', 'image/png', 1024 * 1024),
				TestFile.of('png', 'big.png', 'image/png', 1024 * 1024 + 1),
			],
			['png'],
		);

		expect(check.accepted.map((item) => item.file.name)).toEqual(['ok.png']);
		expect(check.rejections).toEqual([{ reason: 'size', names: ['big.png'] }]);
	});

	it('lists MIME types and extensions for a file input', () => {
		expect(create().accept(['png', 'pdf'])).toBe('image/png,.png,application/pdf,.pdf');
	});

	it('names the formats', () => {
		const policy = create();

		expect(policy.labels(['png'])).toBe('PNG');
		expect(policy.labels(['png', 'jpeg'])).toBe('PNG or JPG');
		expect(policy.labels(['png', 'jpeg', 'webp'])).toBe('PNG, JPG or WebP');
	});

	it('describes refused files, one message per reason', () => {
		const messages = create(5).describe(
			[
				{ reason: 'type', names: ['a.gif', 'b.bmp'] },
				{ reason: 'size', names: ['c.png'] },
			],
			['png', 'jpeg'],
		);

		expect(messages).toEqual([
			'Not a PNG or JPG file: a.gif, b.bmp.',
			'Larger than 5 MB: c.png.',
		]);
	});
});
