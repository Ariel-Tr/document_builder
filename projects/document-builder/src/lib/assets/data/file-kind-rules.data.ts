import { IFileKindRule } from '../interfaces/file-kind-rule.interface';
import { FileKind } from '../types/file-kind.type';

/** The formats the plugin accepts, with the signature each file of that format starts with. */
export const FILE_KIND_RULES: Readonly<Record<FileKind, IFileKindRule>> = {
	png: {
		label: 'PNG',
		mimeTypes: ['image/png'],
		extensions: ['png'],
		signature: [{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
	},
	jpeg: {
		label: 'JPG',
		mimeTypes: ['image/jpeg', 'image/pjpeg'],
		extensions: ['jpg', 'jpeg', 'jfif'],
		signature: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }],
	},
	webp: {
		label: 'WebP',
		mimeTypes: ['image/webp'],
		extensions: ['webp'],
		// "RIFF", four size bytes, then "WEBP".
		signature: [
			{ offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] },
			{ offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] },
		],
	},
	pdf: {
		label: 'PDF',
		mimeTypes: ['application/pdf'],
		extensions: ['pdf'],
		// "%PDF-"
		signature: [{ offset: 0, bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] }],
	},
};
