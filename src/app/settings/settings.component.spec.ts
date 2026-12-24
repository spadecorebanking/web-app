/**
 * Copyright since 2025 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { FaIconLibrary } from '@fortawesome/angular-fontawesome';
import { faFolderOpen } from '@fortawesome/free-solid-svg-icons';
import { BehaviorSubject } from 'rxjs';
import { AlertService } from 'app/core/alert/alert.service';
import { ThemeMode } from 'app/shared/theme-toggle/theme-mode';
import { ThemingService } from 'app/shared/theme-toggle/theming.service';
import { SettingsComponent } from './settings.component';
import { SettingsService } from './settings.service';

describe('SettingsComponent theme mode', () => {
  let fixture: ComponentFixture<SettingsComponent>;
  let mode: BehaviorSubject<ThemeMode>;
  let setMode: jest.Mock;

  /** The System, Light and Dark toggle buttons, in order. */
  function toggles(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.theme-mode button'));
  }

  beforeEach(() => {
    mode = new BehaviorSubject<ThemeMode>('system');
    setMode = jest.fn((next: ThemeMode) => mode.next(next));
    TestBed.configureTestingModule({
      imports: [
        SettingsComponent,
        TranslateModule.forRoot()
      ],
      providers: [
        provideNoopAnimations(),
        { provide: ThemingService, useValue: { mode, setMode, getMode: () => mode.value } },
        {
          provide: SettingsService,
          useValue: { dateFormat: 'dd MMMM yyyy', datetimeFormat: '', decimals: '2', setLanguage: jest.fn() }
        },
        { provide: AlertService, useValue: { alert: jest.fn() } }
      ]
    });
    // The page's file-upload fields draw this icon.
    TestBed.inject(FaIconLibrary).addIcons(faFolderOpen);
    fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
  });

  it('offers System, Light and Dark as radios with the active mode checked', () => {
    // No translations are loaded, so the keys themselves are rendered.
    expect(toggles().map((button) => button.textContent?.trim())).toEqual([
      'labels.inputs.System',
      'labels.inputs.Light',
      'labels.inputs.Dark'
    ]);
    expect(toggles().map((button) => button.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false'
    ]);
  });

  it('applies a picked mode at once, without Submit', () => {
    toggles()[2].click();
    fixture.detectChanges();

    expect(setMode).toHaveBeenCalledWith('dark');
    expect(toggles()[2].getAttribute('aria-checked')).toBe('true');
    expect(fixture.componentInstance.hasChanges).toBe(false);
  });

  it('follows a mode changed elsewhere, such as the toolbar toggle', () => {
    mode.next('light');
    fixture.detectChanges();

    expect(toggles()[1].getAttribute('aria-checked')).toBe('true');
  });
});
