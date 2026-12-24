/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { SettingsService } from 'app/settings/settings.service';
import { ThemeMode } from './theme-mode';

/**
 * Owns the light/dark appearance of the whole application.
 *
 * Two pieces of state, kept apart on purpose:
 * - the **mode** the user picked (`system`, `light` or `dark`), persisted through
 *   `SettingsService`;
 * - the **applied theme** (`light-theme` or `dark-theme`), the class on `<body>`
 *   that every theme stylesheet is scoped to.
 *
 * In `light` and `dark` mode the applied theme is fixed. In `system` mode it is
 * resolved from `prefers-color-scheme` and re-resolved whenever the OS setting
 * changes, so the app follows the OS at sunset without a reload. An explicit
 * choice never follows the OS (the guarantee WEB-1221 added), because the user
 * picked it deliberately.
 *
 * The first paint is handled before Angular by the inline script in
 * `src/index.html`, which applies the same resolution so dark-mode users do not
 * see a flash of the light theme while the bundle loads. This service then takes
 * over and resolves to the same answer.
 */
@Injectable({
  providedIn: 'root'
})
export class ThemingService {
  private settingsService = inject(SettingsService);

  /** Whether the dark theme is the one currently applied. */
  private darkModeOn = false;

  /** The mode the applied theme was resolved from. */
  private currentMode: ThemeMode = 'system';

  /**
   * The OS light/dark preference. `null` where `matchMedia` is unavailable, in
   * which case System mode resolves to light.
   */
  private readonly systemDarkQuery: MediaQueryList | null =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  themes = [
    'dark-theme',
    'light-theme'
  ]; // <- list all themes in this array

  /**
   * The applied theme class. Charts and other components that cannot be styled
   * by CSS alone subscribe to re-render with theme-appropriate colours.
   */
  theme = new BehaviorSubject('light-theme'); // <- initial theme

  /** The mode the user picked. The theme menu subscribes to show its selection. */
  mode = new BehaviorSubject<ThemeMode>('system');

  constructor() {
    // Re-resolve on OS changes. Only System mode reacts: an explicit Light or
    // Dark choice must survive the OS switching underneath it.
    this.systemDarkQuery?.addEventListener?.('change', () => {
      if (this.currentMode === 'system') {
        this.applyResolvedMode();
      }
    });
    this.setInitialDarkMode();
  }

  /** Whether the dark theme is applied right now, whichever mode produced it. */
  isDarkMode(): boolean {
    return this.darkModeOn;
  }

  /** The mode the user picked (`system` if they never picked one). */
  getMode(): ThemeMode {
    return this.currentMode;
  }

  /**
   * Records the user's choice, persists it and applies the resulting theme.
   *
   * @param mode System, Light or Dark, as picked from the theme menu.
   */
  setMode(mode: ThemeMode): void {
    this.settingsService.setThemeMode(mode);
    this.currentMode = mode;
    this.mode.next(mode);
    this.applyResolvedMode();
  }

  /**
   * Applies a theme class without changing or persisting the mode.
   *
   * This is the low-level switch, kept public and non-persisting for the callers
   * that predate modes. To record a user's choice use `setMode()`; the next OS
   * change in System mode, or the next `setMode()`, resolves again.
   *
   * @param isDarkMode Whether to apply the dark theme.
   */
  setDarkMode(isDarkMode: boolean) {
    this.darkModeOn = isDarkMode;
    if (isDarkMode) {
      document.body.classList.add('dark-theme');
      document.body.classList.remove('light-theme');
    } else {
      document.body.classList.add('light-theme');
      document.body.classList.remove('dark-theme');
    }
    // The root element carries the scheme too, so the page scrollbar, the
    // overscroll area and native controls (date pickers, selects) match. The
    // inline script in index.html sets the same two values before first paint.
    const root = document.documentElement;
    root.style.colorScheme = isDarkMode ? 'dark' : 'light';
    root.dataset['theme'] = isDarkMode ? 'dark' : 'light';
    this.theme.next(isDarkMode ? 'dark-theme' : 'light-theme');
  }

  /** Reads the saved mode and applies it. Called on start-up and on login. */
  setInitialDarkMode(): void {
    this.currentMode = this.settingsService.themeMode;
    this.mode.next(this.currentMode);
    this.applyResolvedMode();
  }

  /** Applies the theme the current mode resolves to. */
  private applyResolvedMode(): void {
    const dark = this.currentMode === 'dark' || (this.currentMode === 'system' && !!this.systemDarkQuery?.matches);
    this.setDarkMode(dark);
  }
}
