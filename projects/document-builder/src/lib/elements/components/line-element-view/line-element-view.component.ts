import { Component, computed } from '@angular/core';
import { LineElementProps } from 'document-builder/core';
import { ElementViewDirective } from '../../directives/element-view.directive';
import { ElementCss } from '../../model/element-css.model';

/** Draws a line across the middle of the box; the element's rotation angles it. */
@Component({
	selector: 'doc-line-element-view',
	templateUrl: './line-element-view.component.html',
	styleUrl: './line-element-view.component.scss',
})
export class LineElementViewComponent extends ElementViewDirective<LineElementProps> {
	protected readonly border = computed(() => {
		const props = this.props();

		return ElementCss.border(props.strokeWidth, props.strokeStyle, this.common().color);
	});
}
