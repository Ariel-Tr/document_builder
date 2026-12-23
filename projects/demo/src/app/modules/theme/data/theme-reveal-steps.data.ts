import { IThemeRevealStep } from '../interfaces/theme-reveal-step.interface';
import { ColorMode } from '../types/color-mode.type';

/**
 * The light theme always sits inside the circle: it grows over the dark page, and shrinks back
 * into the button to uncover it.
 */
export const THEME_REVEAL_STEPS: Readonly<Record<ColorMode, IThemeRevealStep>> = {
	light: {
		name: 'grow',
		pseudoElement: '::view-transition-new(root)',
		direction: 'normal',
	},
	dark: {
		name: 'shrink',
		pseudoElement: '::view-transition-old(root)',
		direction: 'reverse',
	},
};
