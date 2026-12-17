import { computed, Directive, input } from '@angular/core';
import { IElementCommon } from 'document-builder/core';

/**
 * Places an element on its page: position and size in percent of the page, and the
 * rotation around the centre. Opacity is left to the caller, so frames can keep their
 * selection handles opaque.
 */
@Directive({
	selector: '[docElementBox]',
	host: {
		style: 'position: absolute',
		'[style.left.%]': 'box().x',
		'[style.top.%]': 'box().y',
		'[style.width.%]': 'box().width',
		'[style.height.%]': 'box().height',
		'[style.transform]': 'transform()',
	},
})
export class ElementBoxDirective {
	readonly docElementBox = input.required<IElementCommon>();

	protected readonly box = computed(() => this.docElementBox().box);
	protected readonly transform = computed(() => {
		const rotation = this.docElementBox().rotation;

		if (rotation === 0) {
			return null;
		}

		return `rotate(${rotation}deg)`;
	});
}
