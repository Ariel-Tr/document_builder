import { provideIcons } from '@ng-icons/core';

// Icon shapes adapted from Lucide (https://lucide.dev, ISC licence), redrawn on a 20x20 canvas.

export const docSun = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.33"/><path d="M10 1.67v1.66M10 16.67v1.66M4.11 4.11l1.18 1.18M14.71 14.71l1.18 1.18M1.67 10h1.66M16.67 10h1.66M5.29 14.71l-1.18 1.18M15.89 4.11l-1.18 1.18"/></svg>`;

export const docMoon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5a5 5 0 0 0 7.5 7.5A7.5 7.5 0 1 1 10 2.5z"/></svg>`;

export const docMonitor = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.67" y="2.5" width="16.67" height="11.67" rx="1.67"/><path d="M6.67 17.5h6.66M10 14.17v3.33"/></svg>`;

export const customIcons = {
  docSun,
  docMoon,
  docMonitor,
};

export type CustomIconName = keyof typeof customIcons;

export const iconProvider = provideIcons(customIcons);
