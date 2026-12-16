/** Styling shared by every element that shows text. Sizes are in points. */
export type TextStyleProps = {
	readonly fontFamily: 'sans' | 'serif' | 'mono';
	readonly fontSize: number;
	readonly fontWeight: 'normal' | 'medium' | 'semibold' | 'bold';
	readonly italic: boolean;
	readonly underline: boolean;
	readonly alignH: 'start' | 'center' | 'end' | 'justify';
	readonly alignV: 'top' | 'middle' | 'bottom';
	readonly lineHeight: number;
	readonly backgroundColor: string | null;
	readonly padding: number;
	readonly borderWidth: number;
	readonly borderColor: string;
	readonly borderStyle: 'none' | 'solid' | 'dashed' | 'dotted';
	readonly borderRadius: number;
};
