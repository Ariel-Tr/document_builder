import { IPrintSnapshot } from '../../host/interfaces/print-snapshot.interface';
import { IPrintDocumentInit } from '../interfaces/print-document-init.interface';
import { HtmlText } from './html-text.model';

/**
 * One self-contained print HTML file: the pages, the plugin's styles and the inlined
 * fonts, always in light mode, with each page on paper of its own size. It needs no
 * network to print, except for image URLs from data that couldn't be fetched.
 */
export class PrintDocument {
	/** Paper is white and prints its backgrounds; nothing around the pages takes space. */
	private static readonly BASE_CSS = [
		'html { color-scheme: light; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
		'html, body { margin: 0; padding: 0; background: #fff; }',
		'body > .doc-root { background: none; }',
	].join('\n');

	private readonly init: IPrintDocumentInit;

	constructor(init: IPrintDocumentInit) {
		this.init = init;
	}

	get title(): string {
		return this.init.title;
	}

	get pageCount(): number {
		return this.init.pageCount;
	}

	toHtml(): string {
		const { title, lang, dir, layout, fontCss, css, body } = this.init;
		const language = HtmlText.escape(lang);
		const styles = [layout.css(), PrintDocument.BASE_CSS, fontCss, css]
			.filter((part) => part.trim() !== '')
			.join('\n');

		return [
			'<!DOCTYPE html>',
			`<html lang="${language}" dir="${dir}">`,
			'<head>',
			'<meta charset="utf-8">',
			`<title>${HtmlText.escape(title)}</title>`,
			`<style>\n${PrintDocument.closeSafe(styles)}\n</style>`,
			'</head>',
			'<body>',
			`<div class="doc-root" data-doc-theme="light" lang="${language}" dir="${dir}">`,
			body,
			'</div>',
			'</body>',
			'</html>',
		].join('\n');
	}

	toSnapshot(): IPrintSnapshot {
		return { html: this.toHtml(), title: this.title, pageCount: this.pageCount };
	}

	/** CSS can't end its own `<style>` element. */
	private static closeSafe(css: string): string {
		return css.replace(/<\/style/gi, '<\\/style');
	}
}
