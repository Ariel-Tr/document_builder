import { IMAGE_URL_PATTERN } from '../data/image-url-pattern.data';
import { IValueContext } from '../interfaces/value-context.interface';
import { ElementInputKind } from '../types/element-input-kind.type';
import { ImageElementProps } from '../types/image-element-props.type';
import { ImageSource } from '../types/image-source.type';
import { DocumentElement } from './document-element.model';

/** A picture chosen in the designer, read from the data as a URL, or uploaded by the filler. */
export class ImageElement extends DocumentElement<ImageElementProps> {
	inputKind(): ElementInputKind | null {
		if (this.props.source === 'filler') {
			return 'image';
		}

		return null;
	}

	override boundPaths(): readonly string[] {
		if (this.props.source === 'data' && this.props.path !== '') {
			return [this.props.path];
		}

		return [];
	}

	/** `uploadedAssetId` is the filler's upload when `source` is `filler`. */
	imageSource(context: IValueContext, uploadedAssetId: string | null = null): ImageSource {
		if (this.props.source === 'filler') {
			return ImageElement.assetSource(uploadedAssetId);
		}

		if (this.props.source === 'static') {
			return ImageElement.assetSource(this.props.assetId);
		}

		const url = context.formatter.toText(context.resolver.resolve(this.props.path));

		if (IMAGE_URL_PATTERN.test(url)) {
			return { kind: 'url', url };
		}

		return { kind: 'none' };
	}

	private static assetSource(assetId: string | null): ImageSource {
		if (assetId) {
			return { kind: 'asset', assetId };
		}

		return { kind: 'none' };
	}
}
