import { IPrintSnapshot } from './print-snapshot.interface';

/** Turns print HTML into a PDF, usually on the host's server. Implemented by the host. */
export interface IPdfRenderer {
	render(snapshot: IPrintSnapshot): Promise<Blob>;
}
