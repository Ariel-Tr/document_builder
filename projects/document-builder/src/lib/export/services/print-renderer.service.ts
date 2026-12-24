import { DOCUMENT } from '@angular/common';
import {
	ApplicationRef,
	ComponentRef,
	createComponent,
	EnvironmentInjector,
	inject,
	Injectable,
	Injector,
} from '@angular/core';
import { AssetUrlService } from '../../assets/services/asset-url.service';
import { PrintDocumentComponent } from '../components/print-document/print-document.component';
import { IPrintedPages } from '../interfaces/printed-pages.interface';
import { IPrintRequest } from '../interfaces/print-request.interface';
import { ExportError } from '../model/export-error.model';
import { FontUsage } from '../model/font-usage.model';
import { PrintStyleCollector } from '../model/print-style-collector.model';
import { PrintAssetUrlService } from './print-asset-url.service';

/**
 * Draws a filled document's pages for print with the same element views as the filler,
 * off-screen in the host page. It waits until every asset is in, reads which fonts the
 * text uses and which CSS applies, and hands back a copy of the pages.
 */
@Injectable({ providedIn: 'root' })
export class PrintRendererService {
	private readonly appRef = inject(ApplicationRef);
	private readonly environment = inject(EnvironmentInjector);
	private readonly injector = inject(Injector);
	private readonly document = inject(DOCUMENT);

	async render(request: IPrintRequest): Promise<IPrintedPages> {
		const elementInjector = Injector.create({
			providers: [
				PrintAssetUrlService,
				{ provide: AssetUrlService, useExisting: PrintAssetUrlService },
			],
			parent: this.injector,
		});
		const assets = elementInjector.get(PrintAssetUrlService);
		const host = this.document.createElement('div');

		this.document.body.append(host);

		const ref = createComponent(PrintDocumentComponent, {
			environmentInjector: this.environment,
			elementInjector,
			hostElement: host,
		});

		try {
			ref.setInput('template', request.template);
			ref.setInput('document', request.document);
			ref.setInput('context', request.context);
			ref.setInput('layout', request.layout);
			this.appRef.attachView(ref.hostView);

			await this.settle(ref, assets);

			if (assets.failures.length > 0) {
				throw new ExportError('export.error.asset');
			}

			const pages = ref.instance.pages;

			return {
				root: PrintRendererService.copy(pages),
				styles: new PrintStyleCollector(this.document).collect(pages),
				fonts: FontUsage.measure(pages),
			};
		} finally {
			this.appRef.detachView(ref.hostView);
			ref.destroy();
			host.remove();
			elementInjector.destroy();
		}
	}

	/** Draws, then draws again after each round of asset reads, until nothing is waiting. */
	private async settle(
		ref: ComponentRef<PrintDocumentComponent>,
		assets: PrintAssetUrlService,
	): Promise<void> {
		ref.changeDetectorRef.detectChanges();
		await this.appRef.whenStable();

		while (await assets.settle()) {
			ref.changeDetectorRef.detectChanges();
			await this.appRef.whenStable();
		}
	}

	/** A detached copy without the comments Angular leaves as anchors. */
	private static copy(pages: HTMLElement): HTMLElement {
		const copy = pages.cloneNode(true);

		if (!(copy instanceof HTMLElement)) {
			throw new ExportError('export.error.snapshot');
		}

		const walker = copy.ownerDocument.createTreeWalker(copy, NodeFilter.SHOW_COMMENT);
		const comments: Node[] = [];

		for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
			comments.push(node);
		}

		for (const comment of comments) {
			comment.parentNode?.removeChild(comment);
		}

		return copy;
	}
}
