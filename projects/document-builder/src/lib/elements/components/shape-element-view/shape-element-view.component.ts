import { Component, computed } from '@angular/core';
import { EllipseElement, EllipseElementProps, RectangleElementProps } from 'document-builder/core';
import { ElementViewDirective } from '../../directives/element-view.directive';
import { ElementCss } from '../../model/element-css.model';

/** Draws rectangles and ellipses. The outline colour is the element's `color`. */
@Component({
	selector: 'doc-shape-element-view',
	templateUrl: './shape-element-view.component.html',
	styleUrl: './shape-element-view.component.scss',
})
export class ShapeElementViewComponent extends ElementViewDirective<
	RectangleElementProps | EllipseElementProps
> {
	protected readonly style = computed(() => {
		const props = this.props();
		let radius = '50%';

		if (!(this.element() instanceof EllipseElement)) {
			radius = `${ShapeElementViewComponent.cornerRadius(props)}pt`;
		}

		return {
			border: ElementCss.border(props.strokeWidth, props.strokeStyle, this.common().color),
			'background-color': props.fillColor ?? 'transparent',
			'border-radius': radius,
		};
	});

	private static cornerRadius(props: RectangleElementProps | EllipseElementProps): number {
		if ('cornerRadius' in props) {
			return props.cornerRadius;
		}

		return 0;
	}
}
