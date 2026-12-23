import { TestFile } from '../../testing/model/test-file.model';
import { FileVerifier } from './file-verifier.model';

const IMAGES = new FileVerifier(['png', 'jpeg', 'webp'], 1024);

describe('FileVerifier', () => {
	it('accepts each format by its content', async () => {
		const files = [
			TestFile.of('png', 'a.png', 'image/png'),
			TestFile.of('jpeg', 'b.jpg', 'image/jpeg'),
			TestFile.of('jpeg', 'c.JPEG', 'image/jpeg'),
			TestFile.of('webp', 'd.webp', 'image/webp'),
		];
		const check = await IMAGES.check(files);

		expect(check.rejections).toEqual([]);
		expect(check.accepted.map((item) => item.kind)).toEqual(['png', 'jpeg', 'jpeg', 'webp']);
	});

	it('refuses a renamed file: its content is another format', async () => {
		const check = await IMAGES.check([TestFile.of('gif', 'photo.png', 'image/png')]);

		expect(check.accepted).toEqual([]);
		expect(check.rejections).toEqual([{ reason: 'type', names: ['photo.png'] }]);
	});

	it('refuses a file whose type or extension names another format', async () => {
		const check = await IMAGES.check([
			TestFile.of('png', 'a.jpg', 'image/png'),
			TestFile.of('png', 'b.png', 'image/jpeg'),
		]);

		expect(check.rejections).toEqual([{ reason: 'type', names: ['a.jpg', 'b.png'] }]);
	});

	it('accepts a file without a type or extension when its content matches', async () => {
		const check = await IMAGES.check([TestFile.of('png', 'pasted', '')]);

		expect(check.accepted.map((item) => item.kind)).toEqual(['png']);
	});

	it('refuses formats that were not asked for', async () => {
		const check = await IMAGES.check([TestFile.of('pdf', 'scan.pdf', 'application/pdf')]);
		const pdf = await new FileVerifier(['pdf'], 1024).check([
			TestFile.of('pdf', 'scan.pdf', 'application/pdf'),
		]);

		expect(check.rejections).toEqual([{ reason: 'type', names: ['scan.pdf'] }]);
		expect(pdf.accepted.map((item) => item.kind)).toEqual(['pdf']);
	});

	it('refuses files over the size limit', async () => {
		const check = await IMAGES.check([
			TestFile.of('png', 'small.png', 'image/png', 1024),
			TestFile.of('png', 'big.png', 'image/png', 1025),
		]);

		expect(check.accepted.map((item) => item.file.name)).toEqual(['small.png']);
		expect(check.rejections).toEqual([{ reason: 'size', names: ['big.png'] }]);
	});

	it('groups refused files by reason, each file once', async () => {
		const check = await IMAGES.check([
			TestFile.of('gif', 'a.gif', 'image/gif', 4096),
			TestFile.of('png', 'b.png', 'image/png', 4096),
			TestFile.of('gif', 'c.gif', 'image/gif'),
		]);

		expect(check.rejections).toEqual([
			{ reason: 'type', names: ['a.gif', 'c.gif'] },
			{ reason: 'size', names: ['b.png'] },
		]);
	});

	it('refuses an empty file', async () => {
		const check = await IMAGES.check([new File([], 'empty.png', { type: 'image/png' })]);

		expect(check.rejections).toEqual([{ reason: 'type', names: ['empty.png'] }]);
	});
});
