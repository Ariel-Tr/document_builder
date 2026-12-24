import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideDocumentBuilder } from 'document-builder';
import { routes } from './app.routes';
import { DEMO_ASSET_STORE } from './data/demo-asset-store.data';
import { DEMO_DEVICE_CONFIRMATION } from './data/demo-device-confirmation.data';
import { DEMO_DOCUMENT_STORE } from './data/demo-document-store.data';
import { DEMO_TEMPLATE_STORE } from './data/demo-template-store.data';

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideRouter(routes),
		provideDocumentBuilder({
			theme: 'system',
			locale: 'en',
			templateStore: DEMO_TEMPLATE_STORE,
			assetStore: DEMO_ASSET_STORE,
			documentStore: DEMO_DOCUMENT_STORE,
			deviceConfirmation: DEMO_DEVICE_CONFIRMATION,
		}),
	],
};
