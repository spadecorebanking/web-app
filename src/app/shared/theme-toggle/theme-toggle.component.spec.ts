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
import { BehaviorSubject } from 'rxjs';
import { ThemeMode } from './theme-mode';
import { ThemeToggleComponent } from './theme-toggle.component';
import { ThemingService } from './theming.service';

describe('ThemeToggleComponent', () => {
  let fixture: ComponentFixture<ThemeToggleComponent>;
  let theme: BehaviorSubject<string>;
  let setMode: jest.Mock;

  /** The toggle: upstream's contract is exactly one button. */
  function button(): HTMLButtonElement {
    const buttons = fixture.nativeElement.querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    return buttons[0];
  }

  beforeEach(() => {
    theme = new BehaviorSubject('light-theme');
    setMode = jest.fn((mode: ThemeMode) => theme.next(mode === 'dark' ? 'dark-theme' : 'light-theme'));
    TestBed.configureTestingModule({
      imports: [
        ThemeToggleComponent,
        TranslateModule.forRoot()
      ],
      providers: [
        provideNoopAnimations(),
        {
          provide: ThemingService,
          useValue: { theme, setMode, isDarkMode: () => theme.value === 'dark-theme' }
        }
      ]
    });
    fixture = TestBed.createComponent(ThemeToggleComponent);
    fixture.detectChanges();
  });

  it('keeps the upstream accessible name for the theme it switches to', () => {
    // No translations are loaded, so the keys themselves are rendered.
    expect(button().getAttribute('aria-label')).toBe('tooltips.Switch to dark theme');
  });

  it('records the other theme as an explicit mode on click', () => {
    button().click();
    fixture.detectChanges();

    expect(setMode).toHaveBeenCalledWith('dark');
    expect(button().getAttribute('aria-label')).toBe('tooltips.Switch to light theme');

    button().click();
    fixture.detectChanges();

    expect(setMode).toHaveBeenLastCalledWith('light');
  });

  it('follows a theme applied elsewhere, such as the OS in System mode', () => {
    theme.next('dark-theme');
    fixture.detectChanges();

    expect(button().getAttribute('aria-label')).toBe('tooltips.Switch to light theme');
  });
});
