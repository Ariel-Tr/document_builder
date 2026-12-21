import { ImportedPageSize } from './imported-page-size.model';

describe('ImportedPageSize', () => {
	it('uses A4 or Letter when the image has their proportions', () => {
		expect(ImportedPageSize.fromPixels(1240, 1754)).toEqual({
			format: 'a4',
			orientation: 'portrait',
			customSize: null,
		});
		expect(ImportedPageSize.fromPixels(1754, 1240).orientation).toBe('landscape');
		expect(ImportedPageSize.fromPixels(1275, 1650).format).toBe('letter');
	});

	it('makes other shapes a custom page 210 mm wide', () => {
		expect(ImportedPageSize.fromPixels(1000, 1000)).toEqual({
			format: 'custom',
			orientation: 'portrait',
			customSize: { widthMm: 210, heightMm: 210 },
		});
		expect(ImportedPageSize.fromPixels(1600, 900).customSize).toEqual({
			widthMm: 210,
			heightMm: 118.13,
		});
	});
});
