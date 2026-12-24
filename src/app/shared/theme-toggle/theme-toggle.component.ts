/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ThemingService } from './theming.service';
import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { M3IconComponent } from '../m3-ui/m3-icon/m3-icon.component';
import { STANDALONE_SHARED_IMPORTS } from 'app/standalone-shared.module';

/**
 * Light/dark toggle in the toolbar and on the login page.
 *
 * Spade keeps upstream's template and contract unchanged: one button that flips
 * the theme, named "Switch to dark theme" or "Switch to light theme". The
 * upstream Playwright suite drives dark mode through that button, so the fork
 * keeps passing it after every sync.
 *
 * Spade adds theme modes (src/app/shared/theme-toggle/theme-mode.ts): a click
 * records an explicit Light or Dark choice, and the button reflects the theme
 * actually applied, which in System mode follows the OS. Returning to System is
 * done in Settings > Theme and Font. See docs/spade-theme.md.
 */
@Component({
  selector: 'mifosx-theme-toggle',
  templateUrl: './theme-toggle.component.html',
  styleUrls: ['./theme-toggle.component.scss'],
  imports: [
    ...STANDALONE_SHARED_IMPORTS,
    MatIconButton,
    MatTooltip,
    M3IconComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ThemeToggleComponent implements OnInit {
  private themingService = inject(ThemingService);
  private destroyRef = inject(DestroyRef);
  private changeDetectorRef = inject(ChangeDetectorRef);

  /** Whether the dark theme is applied right now, whatever the mode. */
  darkModeOn: boolean;

  /** Translation key describing the theme the toggle will switch to. */
  get themeToggleLabel(): string {
    return this.darkModeOn ? 'tooltips.Switch to light theme' : 'tooltips.Switch to dark theme';
  }

  /**
   * Follows the applied theme. It can change without a click: in System mode when
   * the OS switches, from the other toggle instance (toolbar and login page), or
   * from the Settings page.
   */
  ngOnInit(): void {
    this.darkModeOn = this.themingService.isDarkMode();
    this.themingService.theme.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((theme) => {
      this.darkModeOn = theme === 'dark-theme';
      this.changeDetectorRef.markForCheck();
    });
  }

  /**
   * Switches to the other theme and records it as the user's explicit choice, so
   * it no longer follows the OS.
   */
  toggleTheme() {
    this.themingService.setMode(this.darkModeOn ? 'light' : 'dark');
  }
}
