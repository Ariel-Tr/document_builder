import { HttpPageRasterizer } from '../model/http-page-rasterizer.model';
import { PDF_SERVER_URL } from './pdf-server-url.data';

/** The demo's PDF page renderer for page import: the reference server. */
export const DEMO_PAGE_RASTERIZER = new HttpPageRasterizer(PDF_SERVER_URL);
