/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/**
 * Theme colours for canvas drawing (Chart.js).
 *
 * A canvas cannot read CSS custom properties, so charts used to hard-code a
 * Tailwind blue and slate greys that ignored the Spade palette and any tenant
 * brand. These helpers read the live `--spade-*` roles declared on `<body>` by
 * src/theme/_spade.scss at the moment a chart is built. Charts already rebuild
 * when ThemingService.theme emits, so a theme switch re-reads the colours.
 *
 * Only plain colour tokens are read here (hex or rgb), never the derived
 * color-mix() tokens: Chart.js parses colours itself and cannot read
 * color-mix(). Use {@link withAlpha} to make translucent fills instead.
 *
 * See docs/spade-theme.md.
 */

/** The resolved colours a chart needs, one per Spade role. */
export interface ChartThemeColors {
  /** Primary series and accents: --spade-brand (lighter brand-100 in dark mode). */
  brand: string;
  /** Positive amounts (repaid, deposits): --spade-success. */
  success: string;
  /** Secondary series (interest): --spade-warning. */
  warning: string;
  /** Negative amounts (overdue, withdrawals): --spade-danger. */
  danger: string;
  /** A neutral fourth category: --spade-info. */
  info: string;
  /** Strong text, such as a doughnut's centre figure: --spade-text-1. */
  text1: string;
  /** Legend text: --spade-text-2. */
  text2: string;
  /** Axis ticks and small labels: --spade-text-3. */
  text3: string;
  /** The card surface, for segment gaps and point rings: --spade-surface. */
  surface: string;
  /** The UI font stack, for text drawn on the canvas: --spade-font-sans. */
  fontFamily: string;
}

/**
 * Reads one CSS custom property from an element's computed style.
 *
 * Unregistered custom properties compute to their token text with any var()
 * references substituted, so `--spade-brand: var(--brand-primary-500)` reads
 * as the tenant's actual hex value.
 *
 * @param token The custom property name, including the leading `--`.
 * @param fallback Returned when the property is missing or empty, as it is in
 *   unit tests (jsdom loads no stylesheets) or before the theme CSS applies.
 * @param element The element to read from. Defaults to `document.body`, which
 *   carries the theme class and declares the Spade roles.
 * @returns The trimmed property value, or the fallback.
 */
export function readThemeToken(token: string, fallback: string, element?: Element): string {
  const target = element ?? (typeof document !== 'undefined' ? document.body : null);
  if (!target || typeof getComputedStyle !== 'function') {
    return fallback;
  }
  const value = getComputedStyle(target).getPropertyValue(token).trim();
  return value || fallback;
}

/**
 * Reads every role a chart needs in one call.
 *
 * The fallbacks are the literals the dashboards used before the Spade theme, per
 * theme, so a chart drawn without the Spade layer looks as it did upstream.
 *
 * @param isDark Whether the dark theme is active, which picks the fallbacks. It
 *   defaults to the presence of the `dark-theme` class on `<body>`.
 * @param element The element to read from; see {@link readThemeToken}.
 * @returns The resolved colours and font stack.
 */
export function chartThemeColors(isDark?: boolean, element?: Element): ChartThemeColors {
  const dark = isDark ?? (typeof document !== 'undefined' && document.body.classList.contains('dark-theme'));
  const read = (token: string, light: string, darkFallback: string) =>
    readThemeToken(token, dark ? darkFallback : light, element);
  return {
    brand: read('--spade-brand', '#2563eb', '#3b82f6'),
    success: read('--spade-success', '#10b981', '#34d399'),
    warning: read('--spade-warning', '#f59e0b', '#fbbf24'),
    danger: read('--spade-danger', '#ef4444', '#f87171'),
    info: read('--spade-info', '#8b5cf6', '#a78bfa'),
    text1: read('--spade-text-1', '#0f172a', '#ffffff'),
    text2: read('--spade-text-2', '#475569', '#e2e8f0'),
    text3: read('--spade-text-3', '#64748b', '#94a3b8'),
    surface: read('--spade-surface', '#ffffff', '#1e2124'),
    fontFamily: read('--spade-font-sans', "'DM Sans', sans-serif", "'DM Sans', sans-serif")
  };
}

/**
 * Returns a colour with the given opacity, as `rgba(r, g, b, alpha)`.
 *
 * Accepts the forms the theme tokens use: `#rgb`, `#rrggbb`, and `rgb()` or
 * `rgba()` with comma or space separators (any existing alpha is replaced).
 * Anything else, such as a named colour, is returned unchanged rather than
 * guessed at, so the fill is opaque but still the right hue.
 *
 * @param color The colour to make translucent.
 * @param alpha The opacity, from 0 to 1.
 * @returns The translucent colour, or the input when it cannot be parsed.
 */
export function withAlpha(color: string, alpha: number): string {
  const value = color.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const digits =
      hex[1].length === 3
        ? hex[1]
            .split('')
            .map((digit) => digit + digit)
            .join('')
        : hex[1];
    const n = parseInt(digits, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(value);
  if (rgb) {
    return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
  }
  return value;
}
