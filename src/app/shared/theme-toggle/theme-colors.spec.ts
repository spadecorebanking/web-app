/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { chartThemeColors, readThemeToken, withAlpha } from './theme-colors';

describe('theme-colors', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  afterEach(() => {
    host.remove();
    document.body.classList.remove('dark-theme');
    jest.restoreAllMocks();
  });

  /**
   * Stubs getComputedStyle with the given custom properties. jsdom does not
   * expose custom properties through computed style, which a browser does.
   */
  function stubComputedStyle(properties: Record<string, string>): void {
    jest.spyOn(window, 'getComputedStyle').mockReturnValue({
      getPropertyValue: (name: string) => properties[name] ?? ''
    } as unknown as CSSStyleDeclaration);
  }

  describe('readThemeToken', () => {
    it('returns the trimmed value of a custom property set on the element', () => {
      stubComputedStyle({ '--spade-brand': ' #6155f5 ' });
      expect(readThemeToken('--spade-brand', '#000000', host)).toBe('#6155f5');
    });

    it('returns the fallback when the property is not set', () => {
      expect(readThemeToken('--spade-missing', '#123456', host)).toBe('#123456');
    });
  });

  describe('chartThemeColors', () => {
    it('reads each role from the element', () => {
      stubComputedStyle({
        '--spade-brand': '#6155f5',
        '--spade-success': '#047857',
        '--spade-font-sans': "'Geist', sans-serif"
      });

      const colors = chartThemeColors(false, host);

      expect(colors.brand).toBe('#6155f5');
      expect(colors.success).toBe('#047857');
      expect(colors.fontFamily).toBe("'Geist', sans-serif");
    });

    it('falls back to the pre-Spade light literals without the theme CSS', () => {
      const colors = chartThemeColors(false, host);

      expect(colors.brand).toBe('#2563eb');
      expect(colors.surface).toBe('#ffffff');
      expect(colors.text1).toBe('#0f172a');
    });

    it('falls back to the pre-Spade dark literals in dark mode', () => {
      const colors = chartThemeColors(true, host);

      expect(colors.brand).toBe('#3b82f6');
      expect(colors.surface).toBe('#1e2124');
      expect(colors.text1).toBe('#ffffff');
    });

    it('detects dark mode from the body class when not told', () => {
      document.body.classList.add('dark-theme');

      expect(chartThemeColors(undefined, host).surface).toBe('#1e2124');
    });
  });

  describe('withAlpha', () => {
    it('converts six-digit hex', () => {
      expect(withAlpha('#6155f5', 0.15)).toBe('rgba(97, 85, 245, 0.15)');
    });

    it('expands three-digit hex', () => {
      expect(withAlpha('#fff', 0.5)).toBe('rgba(255, 255, 255, 0.5)');
    });

    it('replaces the alpha of rgb() in either separator style', () => {
      expect(withAlpha('rgb(255 255 255 / 9%)', 0.2)).toBe('rgba(255, 255, 255, 0.2)');
      expect(withAlpha('rgba(1, 2, 3, 0.9)', 0)).toBe('rgba(1, 2, 3, 0)');
    });

    it('returns colours it cannot parse unchanged', () => {
      expect(withAlpha('rebeccapurple', 0.3)).toBe('rebeccapurple');
    });
  });
});
