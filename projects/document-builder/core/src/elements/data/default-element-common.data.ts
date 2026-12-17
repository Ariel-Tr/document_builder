import { IElementCommon } from '../interfaces/element-common.interface';

/** Common values every new element starts from. Element types override some of them. */
export const DEFAULT_ELEMENT_COMMON: IElementCommon = {
	box: { x: 10, y: 10, width: 30, height: 8 },
	rotation: 0,
	color: '#222831',
	opacity: 1,
	label: '',
	required: false,
	fillerMovable: false,
	movableArea: null,
	tabOrder: null,
};
