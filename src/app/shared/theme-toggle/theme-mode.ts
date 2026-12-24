/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

/**
 * Appearance modes the user can pick from the theme menu.
 *
 * - `system` follows the operating system's light/dark setting, live, through
 *   `prefers-color-scheme`. It is what a user who never opened the menu gets.
 * - `light` and `dark` are explicit choices and never follow the system, so a
 *   user who picked one keeps it when the OS switches at sunset.
 *
 * This file deliberately imports nothing, so `SettingsService` can use it without
 * creating a dependency cycle with `ThemingService`.
 */
export type ThemeMode = 'system' | 'light' | 'dark';

/** Every mode, in the order the theme menu lists them. */
export const THEME_MODES: readonly ThemeMode[] = [
  'system',
  'light',
  'dark'
];

/**
 * localStorage key holding the chosen mode as a JSON string, e.g. `"dark"`.
 *
 * Duplicated in the no-flash script in `src/index.html`, which runs before
 * Angular and so cannot import it. Change both together.
 */
export const THEME_MODE_STORAGE_KEY = 'mifosXThemeMode';

/**
 * localStorage key of the boolean the two-state toggle used to store.
 *
 * Still read, once, to migrate users who picked a theme before the System option
 * existed (see `SettingsService.themeMode`), and still written so an older build
 * served from the same origin keeps honouring an explicit Dark choice. Also
 * duplicated in `src/index.html`.
 */
export const LEGACY_THEME_DARK_STORAGE_KEY = 'mifosXThemeDarkEnabled';

/** Narrows an unknown stored value to a `ThemeMode`. */
export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value);
}
