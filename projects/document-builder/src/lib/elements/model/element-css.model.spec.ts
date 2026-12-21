import { ElementRegistry, TextStyleProps } from 'document-builder/core';
import { ElementCss } from './element-css.model';

describe('ElementCss', () => {
	const defaults = ElementRegistry.withBuiltIns().create('text').props as TextStyleProps;

	it('maps font families to theme variables and weights to CSS numbers', () => {
		expect(ElementCss.fontFamily('serif')).toBe('var(--doc-font-serif)');
		expect(ElementCss.fontWeight('semibold')).toBe('600');
	});

	it('draws a border only with a width and a style', () => {
		expect(ElementCss.border(1.5, 'dashed', '#000')).toBe('1.5pt dashed #000');
		expect(ElementCss.border(0, 'solid', '#000')).toBe('none');
		expect(ElementCss.border(2, 'none', '#000')).toBe('none');
	});

	it('turns text style props into declarations, in points', () => {
		const css = ElementCss.text(
			{
				...defaults,
				fontSize: 12,
				italic: true,
				underline: true,
				alignH: 'end',
				alignV: 'bottom',
				backgroundColor: '#eeeeee',
				padding: 2,
				borderWidth: 1,
				borderStyle: 'solid',
				borderColor: '#333333',
				borderRadius: 3,
			},
			'#111111',
		);

		expect(css).toMatchObject({
			'font-size': '12pt',
			'font-style': 'italic',
			'text-decoration': 'underline',
			'text-align': 'end',
			'justify-content': 'flex-end',
			color: '#111111',
			'background-color': '#eeeeee',
			padding: '2pt',
			border: '1pt solid #333333',
			'border-radius': '3pt',
		});
	});

	it('leaves plain text upright, undecorated and transparent', () => {
		const css = ElementCss.text({ ...defaults, backgroundColor: null }, '#000');

		expect(css).toMatchObject({
			'font-style': 'normal',
			'text-decoration': 'none',
			'background-color': 'transparent',
		});
	});
});
