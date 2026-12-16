import { customIcons } from './custom-icons';

describe('customIcons', () => {
  for (const [name, svg] of Object.entries(customIcons)) {
    it(`${name} follows the icon rules`, () => {
      const root = svg.match(/^<svg[^>]*>/)?.[0] ?? '';

      expect(name).toMatch(/^doc[A-Z]/);
      expect(root).toContain('viewBox="0 0 20 20"');
      expect(root).not.toMatch(/\s(width|height)=/);
      expect(svg).toContain('currentColor');
      expect(svg).not.toMatch(/#[0-9a-f]{3,8}/i);
      expect(svg).not.toContain('\n');
    });
  }
});
