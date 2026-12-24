/**
 * Copyright since 2026 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormBuilder, FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { Observable, of, Subject, throwError } from 'rxjs';
import { AlertService } from 'app/core/alert/alert.service';
import { ClientsService } from 'app/clients/clients.service';
import { Dates } from 'app/core/utils/dates';
import { SettingsService } from 'app/settings/settings.service';
import { AccountTransfersService } from '../account-transfers.service';
import { InterbankBank } from '../interbank-banks';
import { MakeAccountTransfersComponent } from './make-account-transfers.component';

describe('MakeAccountTransfersComponent (interbank)', () => {
  let accountTransfersService: { getInterbankBanks: jest.Mock; sendInterbankTransfer: jest.Mock };
  let markForCheck: jest.Mock;

  const banks: InterbankBank[] = [
    { id: '058', name: 'GT Bank' },
    { id: '050', name: 'Eco Bank' },
    { id: '044', name: 'Access Bank' }
  ];

  /** What GET /accounttransfers/template returns for a savings account, trimmed to the fields the form reads. */
  const transferTemplate: any = {
    fromClient: { id: 2, displayName: 'Client Two', officeId: 1 },
    fromAccount: { id: 5, availableBalance: 1000, externalId: ' 0700000000 ' },
    currency: { code: 'NGN', name: 'Nigerian Naira' },
    toOfficeOptions: [],
    toAccountTypeOptions: [],
    toAccountOptions: []
  };

  /**
   * Builds the component for an interbank transfer and runs ngOnInit, without rendering the template.
   * @param bankList What `getInterbankBanks()` emits; defaults to the three test banks.
   * @returns The initialised component.
   */
  function createComponent(bankList: Observable<InterbankBank[]> = of(banks)): MakeAccountTransfersComponent {
    accountTransfersService = {
      getInterbankBanks: jest.fn(() => bankList),
      sendInterbankTransfer: jest.fn(() => of({ transactionId: 'tx-1' }))
    };
    markForCheck = jest.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        FormBuilder,
        {
          provide: ActivatedRoute,
          useValue: {
            data: of({ accountTransferTemplate: transferTemplate }),
            snapshot: { queryParams: { accountType: 'interbank', savingsId: '5', interbank: 'true' } }
          }
        },
        { provide: Router, useValue: { currentNavigation: (): null => null } },
        { provide: AccountTransfersService, useValue: accountTransfersService },
        {
          provide: SettingsService,
          useValue: { businessDate: new Date(2026, 10, 16), dateFormat: 'dd MMMM yyyy', language: { code: 'en' } }
        },
        { provide: Dates, useValue: { formatDate: jest.fn() } },
        { provide: ClientsService, useValue: {} },
        { provide: TranslateService, useValue: { instant: (key: string) => key } },
        { provide: ChangeDetectorRef, useValue: { markForCheck } }
      ]
    });
    const component = TestBed.runInInjectionContext(() => new MakeAccountTransfersComponent());
    component.ngOnInit();
    return component;
  }

  it('should load the bank list for the Bank dropdown', () => {
    const component = createComponent();

    expect(accountTransfersService.getInterbankBanks).toHaveBeenCalledTimes(1);
    expect(component.interbankBanks).toEqual(banks);
    expect(component.interbankBanksLoading).toBe(false);
    expect(component.interbankBanksLoadFailed).toBe(false);
    expect(markForCheck).toHaveBeenCalled();
  });

  it('should require a bank and a 10 digit account number', () => {
    const component = createComponent();
    const form = component.beneficiaryForm;
    const accountNumber = form.get('toAccountNumber');

    expect(form.valid).toBe(false);

    form.patchValue({ toBank: '058', toAccountNumber: '12345' });
    expect(accountNumber.hasError('pattern')).toBe(true);

    accountNumber.setValue('012345678a');
    expect(accountNumber.hasError('pattern')).toBe(true);

    accountNumber.setValue('01234567890');
    expect(accountNumber.hasError('pattern')).toBe(true);

    accountNumber.setValue('0123456789');
    expect(form.valid).toBe(true);

    form.patchValue({ toBank: '' });
    expect(form.valid).toBe(false);
  });

  it('should show the bank name for the selected bank id', () => {
    const component = createComponent();

    expect(component.getSelectedBankName()).toBe('');

    component.beneficiaryForm.patchValue({ toBank: '050' });
    expect(component.getSelectedBankName()).toBe('Eco Bank');

    component.beneficiaryForm.patchValue({ toBank: '999' });
    expect(component.getSelectedBankName()).toBe('999');
  });

  it('should report a failed bank list and load it again on retry', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const component = createComponent(throwError(() => new Error('offline')));

    expect(component.interbankBanksLoadFailed).toBe(true);
    expect(component.interbankBanksLoading).toBe(false);
    expect(component.interbankBanks).toEqual([]);

    accountTransfersService.getInterbankBanks.mockReturnValue(of(banks));
    component.loadInterbankBanks();

    expect(component.interbankBanksLoadFailed).toBe(false);
    expect(component.interbankBanks).toEqual(banks);
    consoleError.mockRestore();
  });

  it('should send the selected bank and account number as the receiving party', () => {
    // jsdom has no crypto.randomUUID, which the component uses for homeTransactionId.
    Object.defineProperty(globalThis.crypto, 'randomUUID', { value: () => 'uuid-1', configurable: true });
    const component = createComponent();
    component.transferStepper = { next: jest.fn() } as any;
    component.beneficiaryForm.patchValue({ toBank: '044', toAccountNumber: '0123456789' });
    component.transferDetailsForm.patchValue({ transferAmount: 250, transferDescription: 'Rent' });

    component.submit();

    const payload = JSON.parse(accountTransfersService.sendInterbankTransfer.mock.calls[0][0]);
    expect(payload.to).toEqual({ fspId: '044', idType: 'ACCOUNT_ID', idValue: '0123456789' });
    expect(payload.from).toEqual(expect.objectContaining({ idType: 'MSISDN', idValue: '0700000000' }));
    expect(payload.amount).toEqual({ currencyCode: 'NGN', amount: 250 });
    expect(payload.note).toBe('Rent');
    expect(payload.homeTransactionId).toBe('uuid-1');
    expect(component.transferSuccess).toBe(true);
    expect(component.transferReferenceId).toBe('tx-1');
    delete (globalThis.crypto as any).randomUUID;
  });
});

describe('MakeAccountTransfersComponent', () => {
  it('limits a transfer from an overpaid loan to the overpaid amount', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ChangeDetectorRef, useValue: {} },
        {
          provide: ActivatedRoute,
          useValue: {
            data: of({ accountTransferTemplate: { fromAccount: { amtForTransfer: 250 } } }),
            snapshot: { queryParams: { accountType: 'fromloans', loanId: '1' } }
          }
        },
        { provide: Router, useValue: {} },
        { provide: AccountTransfersService, useValue: {} },
        { provide: SettingsService, useValue: {} },
        { provide: ClientsService, useValue: {} },
        { provide: Dates, useValue: {} },
        { provide: TranslateService, useValue: {} }
      ]
    });
    const component = TestBed.runInInjectionContext(() => new MakeAccountTransfersComponent());

    expect(component.amountExceedsBalanceValidator(new FormControl(250))).toBeNull();
    expect(component.amountExceedsBalanceValidator(new FormControl(250.01))).toEqual({ amountExceedsBalance: true });
  });

  describe('destination fields', () => {
    const clientX = { id: 1, displayName: 'X' };
    const clientY = { id: 2, displayName: 'Y' };
    let requests: Subject<any>[];
    let params: any[];
    let getFilteredClients: jest.Mock;
    let component: MakeAccountTransfersComponent;

    beforeEach(() => {
      requests = [];
      params = [];
      getFilteredClients = jest.fn(() => of({ pageItems: [] }));
      const newAccountTranferResource = (_id: any, _type: any, formValue: any) => {
        params.push(formValue);
        requests.push(new Subject());
        return requests[requests.length - 1];
      };
      TestBed.configureTestingModule({
        providers: [
          { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
          {
            provide: ActivatedRoute,
            useValue: { data: of({ accountTransferTemplate: {} }), snapshot: { queryParams: {} } }
          },
          { provide: Router, useValue: {} },
          { provide: AccountTransfersService, useValue: { newAccountTranferResource } },
          { provide: SettingsService, useValue: {} },
          { provide: ClientsService, useValue: { getFilteredClients } },
          { provide: Dates, useValue: {} },
          { provide: TranslateService, useValue: {} }
        ]
      });
      component = TestBed.runInInjectionContext(() => new MakeAccountTransfersComponent());
      component.ngOnInit();
      component.ngAfterViewInit();
      component.beneficiaryForm.patchValue({ toOfficeId: 1 });
      component.beneficiaryForm.patchValue({ toClientId: clientX });
      component.beneficiaryForm.patchValue({ toAccountType: 2 });
      component.beneficiaryForm.patchValue({ toAccountId: 10 });
    });

    it('clears the client and the account when the office changes', () => {
      component.beneficiaryForm.patchValue({ toOfficeId: 2 });

      expect(component.beneficiaryForm.value).toEqual({
        toOfficeId: 2,
        toClientId: '',
        toAccountType: '',
        toAccountId: ''
      });
      expect(component.beneficiaryForm.valid).toBe(false);
    });

    it('clears the account and reloads options when another client is picked', () => {
      const before = requests.length;
      component.beneficiaryForm.patchValue({ toClientId: clientY });

      expect(component.beneficiaryForm.value.toAccountType).toBe('');
      expect(component.beneficiaryForm.value.toAccountId).toBe('');
      expect(requests.length).toBe(before + 1);
      expect(params[params.length - 1]).toEqual({ toOfficeId: 1, toClientId: 2 });
    });

    it('clears the account when the account type changes', () => {
      component.beneficiaryForm.patchValue({ toAccountType: 1 });

      expect(component.beneficiaryForm.value.toAccountId).toBe('');
    });

    it('searches all clients of the selected office, also those in a group', () => {
      component.beneficiaryForm.patchValue({ toOfficeId: 3 });
      component.beneficiaryForm.patchValue({ toClientId: 'Yo' });

      expect(getFilteredClients).toHaveBeenLastCalledWith('displayName', 'ASC', false, 'Yo', 3);
    });

    it('does not search clients until an office is selected', () => {
      component.beneficiaryForm.patchValue({ toOfficeId: '' });
      component.beneficiaryForm.patchValue({ toClientId: 'Yo' });

      expect(getFilteredClients).not.toHaveBeenCalled();
    });

    it('ignores late search results from the previous office', () => {
      const stale = new Subject<any>();
      getFilteredClients.mockReturnValueOnce(stale);
      component.beneficiaryForm.patchValue({ toClientId: 'Yo' });
      component.beneficiaryForm.patchValue({ toOfficeId: 2 });
      component.beneficiaryForm.patchValue({ toClientId: 'Yo' });
      stale.next({ pageItems: [clientY] });

      expect(component.clientsData).toEqual([]);
    });

    it('ignores a late response after the client is cleared', () => {
      component.changeEvent();
      const stale = requests[requests.length - 1];
      component.beneficiaryForm.patchValue({ toClientId: '' });
      stale.next({ toAccountOptions: [{ id: 10 }] });

      expect(component.toAccountData).toEqual([]);
    });

    it('keeps only the latest options response', () => {
      component.changeEvent();
      const stale = requests[requests.length - 1];
      component.changeEvent();
      stale.next({ toAccountOptions: [{ id: 10 }] });

      expect(component.toAccountData).toEqual([]);
    });

    it('ignores a late response for the previous client', () => {
      component.changeEvent();
      const stale = requests[requests.length - 1];
      component.beneficiaryForm.patchValue({ toClientId: clientY });
      stale.next({ toAccountOptions: [{ id: 10 }] });

      expect(component.toAccountData).toEqual([]);
    });
  });

  describe('makeTransfer', () => {
    let route: any;
    let navigate: jest.Mock;
    let alert: jest.Mock;
    let createAccountTransfer: jest.Mock;
    let component: MakeAccountTransfersComponent;

    beforeEach(() => {
      route = {
        data: of({ accountTransferTemplate: { fromClient: { id: 3, officeId: 1 } } }),
        snapshot: { queryParams: {} }
      };
      navigate = jest.fn();
      alert = jest.fn();
      createAccountTransfer = jest.fn();
      TestBed.configureTestingModule({
        providers: [
          { provide: ChangeDetectorRef, useValue: { markForCheck: () => {} } },
          { provide: ActivatedRoute, useValue: route },
          { provide: Router, useValue: { navigate } },
          { provide: AccountTransfersService, useValue: { createAccountTransfer } },
          { provide: SettingsService, useValue: { dateFormat: 'dd MMMM yyyy', language: { code: 'en' } } },
          { provide: ClientsService, useValue: {} },
          { provide: Dates, useValue: { formatDate: () => '21 December 2026' } },
          { provide: TranslateService, useValue: { instant: (key: string) => key } },
          { provide: AlertService, useValue: { alert } }
        ]
      });
      component = TestBed.runInInjectionContext(() => new MakeAccountTransfersComponent());
      component.ngOnInit();
      component.transferStepper = { next: jest.fn() } as any;
    });

    it('does not report success when the transfer is held for approval', () => {
      createAccountTransfer.mockReturnValue(of({ commandId: 7, resourceId: null, rollbackTransaction: true }));

      component.makeTransfer();

      expect(component.transferSuccess).toBe(false);
      expect(component.transferComplete).toBe(false);
      // Submit stays disabled while the app leaves the page, so the command is not sent twice
      expect(component.isLoading).toBe(true);
      expect(component.transferStepper.next).not.toHaveBeenCalled();
      expect(alert).toHaveBeenCalledWith(expect.objectContaining({ type: 'Pending Approval' }));
      expect(navigate).toHaveBeenCalledWith(['../..'], { relativeTo: route });
    });

    it('reports success when the transfer is made', () => {
      createAccountTransfer.mockReturnValue(of({ resourceId: 42 }));

      component.makeTransfer();

      expect(component.transferSuccess).toBe(true);
      expect(component.transferReferenceId).toBe(42);
      expect(component.transferStepper.next).toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });
});
