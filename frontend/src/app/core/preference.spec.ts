import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE } from './api';
import { Member, Profile } from './member';
import { language, setLanguage } from './i18n';
import { STAFF } from './i18n-staff';
import { SHELL } from './i18n-shell';

describe('Account language preferences', () => {
  let member: Member;
  let http: HttpTestingController;
  const account: Profile = {id:1, email:'qa@example.test', role:'Guest', phone:'', first_name:'Dana',
    last_name:'', photo:null, preferred_language:'kk'};

  beforeEach(() => {
    TestBed.configureTestingModule({providers:[
      provideHttpClient(), provideHttpClientTesting(), {provide:API_BASE, useValue:'/api/'},
    ]});
    member = TestBed.inject(Member);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {http.verify(); setLanguage('en');});

  it('restores the authenticated preference over the browser choice without a write', () => {
    setLanguage('ru');
    member.restorePreference().subscribe();
    http.expectOne('/api/account/profile/').flush(account);
    expect(language()).toBe('kk');
    expect(localStorage.getItem('koktem.language')).toBe('kk');
  });

  it('preserves a newer selection when the initial profile request finishes late', () => {
    member.restorePreference().subscribe();
    const stale = http.expectOne('/api/account/profile/');
    member.chooseLanguage('ru', true);
    stale.flush(account);
    expect(language()).toBe('ru');
    http.expectOne('/api/auth/csrf/').flush({csrf_token:'test'});
    const patch = http.expectOne('/api/account/profile/');
    expect(patch.request.headers.get('X-CSRFToken')).toBe('test');
    patch.flush({...account, preferred_language:'ru'});
    expect(member.profile()?.preferred_language).toBe('ru');
  });

  it('serializes quick changes in selection order and clears account state on sign-out', () => {
    member.chooseLanguage('ru', true);
    member.chooseLanguage('kk', true);
    for (const lang of ['ru','kk']) {
      http.expectOne('/api/auth/csrf/').flush({csrf_token:'test'});
      const patch = http.expectOne('/api/account/profile/');
      expect(patch.request.body.preferred_language).toBe(lang);
      patch.flush({...account, preferred_language:lang});
      expect(language()).toBe('kk');
    }
    member.resetSession();
    expect(member.profile()).toBeNull();
    member.chooseLanguage('en', false);
    http.expectNone('/api/auth/csrf/');
  });

  it('provides matching placeholders for every management and navigation translation', () => {
    const params = (s: string) => s.match(/\{\w+\}/g)?.sort() ?? [];
    for (const table of [STAFF,SHELL]) for (const [key, en] of Object.entries(table.en)) {
      for (const lang of ['ru','kk'] as const) {
        expect(table[lang][key],key).toBeTruthy();
        expect(params(table[lang][key]),key).toEqual(params(en));
      }
    }
  });
});
