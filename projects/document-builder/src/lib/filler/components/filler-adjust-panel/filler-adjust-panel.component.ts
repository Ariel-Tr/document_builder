import { Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { TranslationService } from '../../../i18n/services/translation.service';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { PopoverComponent } from '../../../shared/components/popover/popover.component';
import { iconProvider } from '../../../shared/icons/custom-icons';
import { IRect } from '../../../shared/interfaces/rect.interface';
import { PageGeometry } from '../../../shared/model/page-geometry.model';
import { FILLER_DEFAULTS } from '../../data/filler-defaults.data';
import { IFillerAdjustTarget } from '../../interfaces/filler-adjust-target.interface';
import { FillerSessionService } from '../../services/filler-session.service';

/**
 * Buttons that move and resize a filler-movable element, for anyone who can't or would
 * rather not drag it. It opens next to the element's grip; each press is one step
 * (Shift for a bigger one), and the element stays inside its movable area.
 */
@Component({
	selector: 'doc-filler-adjust-panel',
	imports: [IconButtonComponent, PopoverComponent, TranslatePipe],
	viewProviders: [iconProvider],
	templateUrl: './filler-adjust-panel.component.html',
	styleUrl: './filler-adjust-panel.component.scss',
})
export class FillerAdjustPanelComponent {
	private readonly session = inject(FillerSessionService);
	private readonly translation = inject(TranslationService);

	readonly target = input<IFillerAdjustTarget | null>(null);
	readonly closed = output<void>();

	protected readonly largeStep = FILLER_DEFAULTS.largeStepMm;

	protected readonly heading = computed(() => {
		const target = this.target();

		if (!target) {
			return '';
		}

		return this.translation.translate('filler.adjust.title', { label: target.label });
	});

	/** Where the element is on its page now, in millimetres. */
	protected readonly rect = computed<IRect | null>(() => {
		this.session.revision();
		const target = this.target();
		const page = target && this.session.pageOf(target.element.id);

		if (!target || !page) {
			return null;
		}

		return PageGeometry.of(page).toRect(this.session.boxFor(target.element));
	});

	/** The position and size in words, read out after each step. */
	protected readonly readout = computed(() => {
		const rect = this.rect();

		if (!rect) {
			return '';
		}

		return this.translation.translate('filler.adjust.readout', {
			x: this.mm(rect.x),
			y: this.mm(rect.y),
			width: this.mm(rect.width),
			height: this.mm(rect.height),
		});
	});

	protected mm(value: number): string {
		return this.translation.formatNumber(value, { maximumFractionDigits: 1 });
	}

	protected move(x: number, y: number, event: MouseEvent): void {
		this.step(x, y, false, event);
	}

	protected resize(width: number, height: number, event: MouseEvent): void {
		this.step(width, height, true, event);
	}

	private step(x: number, y: number, resize: boolean, event: MouseEvent): void {
		const target = this.target();

		if (!target) {
			return;
		}

		let step: number = FILLER_DEFAULTS.stepMm;

		if (event.shiftKey) {
			step = FILLER_DEFAULTS.largeStepMm;
		}

		this.session.nudge(target.element, { dxMm: x * step, dyMm: y * step, resize });
	}
}
