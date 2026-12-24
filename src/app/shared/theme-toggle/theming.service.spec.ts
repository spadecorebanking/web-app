/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { TestBed } from '@angular/core/testing';
import { SettingsService } from 'app/settings/settings.service';
import { ThemeMode } from './theme-mode';
import { ThemingService } from './theming.service';

describe('ThemingService', () => {
  /** What `SettingsService.themeMode` returns; `setThemeMode` writes it. */
  let savedMode: ThemeMode;
  let setThemeMode: jest.Mock;
  /** Stand-in for `matchMedia('(prefers-color-scheme: dark)')`. */
  let systemTheme: EventTarget & { matches: boolean };

  /** Simulates the OS switching between light and dark. */
  function switchSystemTheme(dark: boolean): void {
    systemTheme.matches = dark;
    systemTheme.dispatchEvent(Object.assign(new Event('change'), { matches: dark }));
  }

  function expectApplied(service: ThemingService, dark: boolean): void {
    expect(service.isDarkMode()).toBe(dark);
    expect(service.theme.value).toBe(dark ? 'dark-theme' : 'light-theme');
    expect(document.body.classList.contains('dark-theme')).toBe(dark);
    expect(document.body.classList.contains('light-theme')).toBe(!dark);
    expect(document.documentElement.style.colorScheme).toBe(dark ? 'dark' : 'light');
    expect(document.documentElement.dataset['theme']).toBe(dark ? 'dark' : 'light');
  }

  beforeEach(() => {
    savedMode = 'system';
    setThemeMode = jest.fn((mode: ThemeMode) => (savedMode = mode));
    systemTheme = Object.assign(new EventTarget(), { matches: true });
    jest.spyOn(window, 'matchMedia').mockReturnValue(systemTheme as unknown as MediaQueryList);
    document.body.classList.remove('dark-theme', 'light-theme');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SettingsService,
          useValue: {
            get themeMode() {
              return savedMode;
            },
            setThemeMode
          }
        }
      ]
    });
  });

  afterEach(() => {
    document.body.classList.remove('dark-theme', 'light-theme');
    document.documentElement.style.colorScheme = '';
    delete document.documentElement.dataset['theme'];
    jest.restoreAllMocks();
  });

  it('follows a dark system when the user never chose a theme', () => {
    const service = TestBed.inject(ThemingService);

    expect(service.getMode()).toBe('system');
    expect(service.mode.value).toBe('system');
    expectApplied(service, true);
  });

  it('follows a light system when the user never chose a theme', () => {
    systemTheme.matches = false;
    const service = TestBed.inject(ThemingService);

    expectApplied(service, false);
  });

  it('re-resolves live when the system switches in System mode', () => {
    systemTheme.matches = false;
    const service = TestBed.inject(ThemingService);

    switchSystemTheme(true);
    expectApplied(service, true);

    switchSystemTheme(false);
    expectApplied(service, false);
  });

  it.each([
    [
      'light' as const,
      false
    ],
    [
      'dark' as const,
      true
    ]
  ])('restores a saved %s choice independently of the system', (mode, dark) => {
    savedMode = mode;
    systemTheme.matches = !dark;
    const service = TestBed.inject(ThemingService);

    expect(service.getMode()).toBe(mode);
    expectApplied(service, dark);
  });

  it('keeps an explicit choice when the system theme changes afterwards', () => {
    // The WEB-1221 guarantee: a theme the user picked survives the OS switching.
    savedMode = 'light';
    const service = TestBed.inject(ThemingService);

    switchSystemTheme(true);

    expectApplied(service, false);
  });

  it('persists, publishes and applies a mode picked from the menu', () => {
    systemTheme.matches = false;
    const service = TestBed.inject(ThemingService);

    service.setMode('dark');
    expect(setThemeMode).toHaveBeenCalledWith('dark');
    expect(service.mode.value).toBe('dark');
    expectApplied(service, true);

    service.setMode('system');
    expect(setThemeMode).toHaveBeenLastCalledWith('system');
    expectApplied(service, false);
  });

  it('applies a theme through setDarkMode without changing the stored mode', () => {
    const service = TestBed.inject(ThemingService);

    service.setDarkMode(false);
    expectApplied(service, false);
    expect(setThemeMode).not.toHaveBeenCalled();
    expect(service.getMode()).toBe('system');

    // System mode still resolves again on the next OS change.
    switchSystemTheme(true);
    expectApplied(service, true);
  });
});
