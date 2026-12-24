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
  let mode: BehaviorSubject<ThemeMode>;
  let setMode: jest.Mock;

  /** The trigger button, the only element rendered until the menu opens. */
  function trigger(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  /** Opens the menu and returns its items, which render in the overlay. */
  function openMenu(): HTMLButtonElement[] {
    trigger().click();
    fixture.detectChanges();
    return Array.from(document.querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-panel [mat-menu-item]'));
  }

  beforeEach(() => {
    mode = new BehaviorSubject<ThemeMode>('system');
    setMode = jest.fn((next: ThemeMode) => mode.next(next));
    TestBed.configureTestingModule({
      imports: [
        ThemeToggleComponent,
        TranslateModule.forRoot()
      ],
      providers: [
        provideNoopAnimations(),
        { provide: ThemingService, useValue: { mode, setMode } }
      ]
    });
    fixture = TestBed.createComponent(ThemeToggleComponent);
    fixture.detectChanges();
  });

  it('names the trigger after the active mode', () => {
    // No translations are loaded, so the keys themselves are rendered.
    expect(trigger().getAttribute('aria-label')).toBe('labels.inputs.Theme: labels.inputs.System');
    expect(trigger().textContent).toContain('brightness_auto');

    mode.next('dark');
    fixture.detectChanges();

    expect(trigger().getAttribute('aria-label')).toBe('labels.inputs.Theme: labels.inputs.Dark');
    expect(trigger().textContent).toContain('dark_mode');
  });

  it('lists System, Light and Dark as radio items with the active one checked', () => {
    const items = openMenu();

    expect(items.map((item) => item.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      expect.stringContaining('labels.inputs.System'),
      expect.stringContaining('labels.inputs.Light'),
      expect.stringContaining('labels.inputs.Dark')
    ]);
    expect(items.map((item) => item.getAttribute('role'))).toEqual([
      'menuitemradio',
      'menuitemradio',
      'menuitemradio'
    ]);
    expect(items.map((item) => item.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false'
    ]);
  });

  it('applies the picked mode through the theming service', () => {
    const [
      ,
      light
    ] = openMenu();

    light.click();
    fixture.detectChanges();

    expect(setMode).toHaveBeenCalledWith('light');
    expect(trigger().getAttribute('aria-label')).toBe('labels.inputs.Theme: labels.inputs.Light');
  });
});
