import { Component, inject } from '@angular/core';
import { TranslatePipe } from '../../../i18n/pipes/translate.pipe';
import { IconButtonComponent } from '../../../shared/components/icon-button/icon-button.component';
import { DesignerActionsService } from '../../services/designer-actions.service';
import { DesignerSelectionService } from '../../services/designer-selection.service';
import { DocumentSettingsComponent } from '../document-settings/document-settings.component';
import { ElementPropertiesComponent } from '../element-properties/element-properties.component';

/** The right panel: the selected element's properties, a multi-selection, or the settings. */
@Component({
	selector: 'doc-properties-panel',
	imports: [
		DocumentSettingsComponent,
		ElementPropertiesComponent,
		IconButtonComponent,
		TranslatePipe,
	],
	templateUrl: './properties-panel.component.html',
	styleUrl: './properties-panel.component.scss',
})
export class PropertiesPanelComponent {
	protected readonly selection = inject(DesignerSelectionService);
	protected readonly actions = inject(DesignerActionsService);
}
