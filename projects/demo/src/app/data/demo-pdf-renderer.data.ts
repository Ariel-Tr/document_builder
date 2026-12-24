import { HttpPdfRenderer } from '../model/http-pdf-renderer.model';
import { PDF_SERVER_URL } from './pdf-server-url.data';

/** The demo's PDF renderer: the reference server. */
export const DEMO_PDF_RENDERER = new HttpPdfRenderer(PDF_SERVER_URL);
