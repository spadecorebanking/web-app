/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { STANDALONE_SHARED_IMPORTS } from 'app/standalone-shared.module';
import { M3IconComponent } from '../m3-ui/m3-icon/m3-icon.component';
import { ThemeMode } from './theme-mode';
import { ThemingService } from './theming.service';

/** One entry of the theme menu. */
export interface ThemeModeOption {
  mode: ThemeMode;
  /** Material Symbols name, also shown on the trigger while the mode is active. */
  icon: string;
  /** Translation key of the visible label. */
  label: string;
}

/**
 * Theme menu in the toolbar and on the login page: System, Light or Dark.
 *
 * The trigger shows the icon of the active mode (not of the applied theme), so a
 * user in System mode can tell the app is following the OS. The menu items are
 * `menuitemradio`s with `aria-checked`, which is how screen readers announce a
 * one-of-three choice inside a menu.
 */
@Component({
  selector: 'mifosx-theme-toggle',
  templateUrl: './theme-toggle.component.html',
  styleUrls: ['./theme-toggle.component.scss'],
  imports: [
    ...STANDALONE_SHARED_IMPORTS,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MatTooltip,
    M3IconComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ThemeToggleComponent implements OnInit {
  private themingService = inject(ThemingService);
  private destroyRef = inject(DestroyRef);
  private changeDetector = inject(ChangeDetectorRef);

  /** Menu entries, in the order of `THEME_MODES`. */
  readonly options: readonly ThemeModeOption[] = [
    { mode: 'system', icon: 'brightness_auto', label: 'labels.inputs.System' },
    { mode: 'light', icon: 'light_mode', label: 'labels.inputs.Light' },
    { mode: 'dark', icon: 'dark_mode', label: 'labels.inputs.Dark' }
  ];

  /** The mode currently picked. */
  mode: ThemeMode = 'system';

  /** The entry for the current mode, which drives the trigger's icon and name. */
  get current(): ThemeModeOption {
    return this.options.find((option) => option.mode === this.mode) ?? this.options[0];
  }

  /**
   * Tracks the picked mode, which can also change from another instance of this
   * menu (toolbar and login page) or from start-up resolution.
   */
  ngOnInit(): void {
    this.themingService.mode.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((mode) => {
      this.mode = mode;
      this.changeDetector.markForCheck();
    });
  }

  /**
   * Applies and persists the picked mode.
   *
   * @param mode The mode of the menu item the user chose.
   */
  select(mode: ThemeMode): void {
    this.themingService.setMode(mode);
  }
}
