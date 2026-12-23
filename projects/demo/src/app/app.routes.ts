import { Routes } from '@angular/router';

export const routes: Routes = [
	{
		path: '',
		loadComponent: () =>
			import('./modules/foundations/foundations-page.component').then(
				(m) => m.FoundationsPageComponent,
			),
	},
	{
		path: 'designer',
		loadComponent: () =>
			import('./modules/designer/designer-demo-page.component').then(
				(m) => m.DesignerDemoPageComponent,
			),
	},
	{
		path: 'filler',
		loadComponent: () =>
			import('./modules/filler/filler-demo-page.component').then(
				(m) => m.FillerDemoPageComponent,
			),
	},
];
