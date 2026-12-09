import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { EMPTY, filter, firstValueFrom, of } from 'rxjs';
import { Member } from '../core/member';
import { language, setLanguage } from '../core/i18n';
import type { Capabilities } from '../features/admin/admin-api';
import { HotelHeader } from './hotel-header';
import { guestNavigation, staffNavigation } from './navigation';

@Component({template: ''}) class Destination {}

describe('Hotel navigation', () => {
  const profile = signal({first_name: 'Aigerim', photo: null});
  const member = {
    changes: EMPTY, profile, preferenceError: () => '',
    notifications: () => of({unread: 3, results: []}),
    chooseLanguage: (lang: 'en' | 'ru' | 'kk') => setLanguage(lang),
  };

  function mount(admin = false, signedIn = true) {
    TestBed.configureTestingModule({providers: [
      provideRouter([{path: '**', component: Destination}]), {provide: Member, useValue: member},
    ]});
    const fixture = TestBed.createComponent(HotelHeader);
    fixture.componentRef.setInput('admin', admin);
    fixture.componentRef.setInput('signedIn', signedIn);
    fixture.componentRef.setInput('groups', admin ? staffNavigation() : guestNavigation(signedIn));
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const panel = root.querySelector('dialog')!;
    // jsdom does not implement the dialog top layer. Chrome covers native modality and inertness.
    panel.showModal = () => { panel.open = true; panel.querySelector<HTMLElement>('[autofocus]')!.focus(); };
    panel.close = () => { panel.open = false; };
    const trigger = root.querySelector<HTMLButtonElement>('.drawer-trigger')!;
    return {fixture, root, panel, trigger, router: TestBed.inject(Router)};
  }

  afterEach(() => setLanguage('en'));

  for (const admin of [false, true]) {
    it('opens the ' + (admin ? 'staff' : 'guest') + ' profile directly and highlights it in the drawer', async () => {
      const {root, panel, trigger, fixture, router} = mount(admin);
      const link = root.querySelector<HTMLAnchorElement>('.profile-link')!;
      expect(link.textContent).toContain('Aigerim');
      expect(root.querySelector('details.account-menu')).toBeNull();
      const complete = firstValueFrom(router.events.pipe(filter(event => event instanceof NavigationEnd)));
      link.click();
      await complete;
      await fixture.whenStable();
      trigger.click();
      fixture.detectChanges();
      expect(panel.open).toBe(true);
      expect(router.url).toBe(admin ? '/admin/profile' : '/account/profile');
      expect(panel.querySelector('[aria-current="page"]')?.getAttribute('href')).toBe(router.url);
    });
  }

  it('keeps guest-only sections out of public navigation', () => {
    const {panel, root} = mount(false, false);
    expect(root.querySelector('.hotel-tools a[href="/login"]')).toBeTruthy();
    expect(panel.querySelector('a[href="/register"]')).toBeTruthy();
    expect(panel.querySelector('a[href^="/account/"]')).toBeNull();
    expect(panel.querySelector('a[href^="/admin"]')).toBeNull();
  });

  it('respects independent management permissions, including the activity log', () => {
    const can = {rooms:true, reviews:true, activity:false} as Capabilities;
    const paths = () => staffNavigation(can).flatMap(group => group.items.map(link => link.path));
    expect(paths()).toContain('/admin/rooms');
    expect(paths()).not.toContain('/admin/activity');
    expect(paths()).not.toContain('/admin/reservations');
    can.activity = true;
    expect(paths()).toContain('/admin/activity');
  });

  it('restores focus and scroll after Escape, the backdrop and successful navigation', async () => {
    const {panel, trigger, router} = mount();
    trigger.click();
    expect(document.body.classList.contains('drawer-open')).toBe(true);
    panel.dispatchEvent(new Event('cancel', {cancelable:true}));
    expect(panel.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
    trigger.click();
    panel.click();
    expect(document.body.classList.contains('drawer-open')).toBe(false);
    trigger.click();
    await router.navigateByUrl('/rooms/1');
    expect(panel.open).toBe(false);
    trigger.click();
    panel.querySelector<HTMLAnchorElement>('a[href="/rooms"]')!.click();
    expect(panel.open).toBe(false);
  });

  it('wraps focus in both directions and emits the sign-out action', () => {
    const {panel, trigger, fixture} = mount();
    const logout = vi.fn();
    fixture.componentInstance.signOut.subscribe(logout);
    trigger.click();
    const close = panel.querySelector<HTMLButtonElement>('[autofocus]')!;
    const theme = panel.querySelector<HTMLButtonElement>('.theme-toggle')!;
    close.dispatchEvent(new KeyboardEvent('keydown', {key:'Tab', shiftKey:true, bubbles:true, cancelable:true}));
    expect(document.activeElement).toBe(theme);
    theme.dispatchEvent(new KeyboardEvent('keydown', {key:'Tab', bubbles:true, cancelable:true}));
    expect(document.activeElement).toBe(close);
    panel.querySelector<HTMLButtonElement>('button.drawer-action')!.click();
    expect(logout).toHaveBeenCalledOnce();
    expect(panel.open).toBe(false);
  });

  it('updates staff account navigation in place and displays the server unread count', async () => {
    const {fixture, panel, root} = mount(true);
    await new Promise(resolve => setTimeout(resolve, 10));
    fixture.detectChanges();
    expect(root.querySelector('.notice-count')?.textContent).toBe('3');
    const bell = root.querySelector<HTMLButtonElement>('.notification-menu button[aria-expanded]')!;
    bell.click();
    fixture.detectChanges();
    expect(bell.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector<HTMLElement>('.notification-panel')?.hidden).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    fixture.detectChanges();
    expect(bell.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bell);
    for (const [code, label] of [['ru','Безопасность'], ['kk','Қауіпсіздік'], ['en','Security']]) {
      panel.querySelector<HTMLButtonElement>('button[lang="' + code + '"]')!.click();
      fixture.detectChanges();
      expect(language()).toBe(code);
      expect(panel.querySelector('a[href="/admin/security"]')?.textContent).toContain(label);
      expect(localStorage.getItem('koktem.language')).toBe(code);
    }
  });
});
