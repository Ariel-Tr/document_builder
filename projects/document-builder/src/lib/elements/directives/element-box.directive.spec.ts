import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ElementRegistry, IElementCommon } from 'document-builder/core';
import { ElementBoxDirective } from './element-box.directive';

@Component({
	imports: [ElementBoxDirective],
	template: '<div [docElementBox]="common()"></div>',
})
class BoxHostComponent {
	readonly common = signal<IElementCommon>(ElementRegistry.withBuiltIns().create('text').common);
}

describe('ElementBoxDirective', () => {
	it('places the element in percent of the page and rotates it around its centre', async () => {
		const fixture = TestBed.createComponent(BoxHostComponent);
		const host = fixture.componentInstance;
		const box = (): CSSStyleDeclaration => {
			const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
				'div',
			);

			if (!element) {
				throw new Error('Expected the element.');
			}

			return element.style;
		};

		host.common.update((common) => ({
			...common,
			box: { x: 10, y: 20, width: 30, height: 5 },
		}));
		await fixture.whenStable();

		expect(box()).toMatchObject({
			position: 'absolute',
			left: '10%',
			top: '20%',
			width: '30%',
			height: '5%',
			transform: '',
		});

		host.common.update((common) => ({ ...common, rotation: 45 }));
		await fixture.whenStable();

		expect(box().transform).toBe('rotate(45deg)');
	});
});
