import { Component, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '../core/i18n';
import { Member } from '../core/member';
import { Avatar } from './avatar';
import { NavigationDrawer } from './navigation-drawer';
import { desktopLinks, NavigationGroup } from './navigation';
import { NotificationBell } from './notifications';
import { LanguageSwitcher } from './language-switcher';

@Component({
  selector: 'app-hotel-header',
  imports: [RouterLink, RouterLinkActive, TranslatePipe, Avatar, NavigationDrawer, NotificationBell, LanguageSwitcher],
  template: `<a href="#main" class="skip-link">{{ 'skip' | t }}</a>
    <header class="hotel-header"><div class="shell hotel-bar">
      <app-navigation-drawer [groups]="groups()" [signedIn]="signedIn()" [busy]="busy()"
        (signOut)="signOut.emit()" (languageChange)="member.chooseLanguage($event, signedIn())" />
      <a class="hotel-brand" [routerLink]="admin() ? '/admin' : '/'">
        <img src="/koktem.svg" alt="" /><span>Koktem Park<small>{{ (admin() ? 'shell.management' : 'brand.tag') | t }}</small></span></a>
      @if (!admin()) {
        <nav class="top-links" [attr.aria-label]="'nav.aria' | t">@for (link of links; track link.path) {
          <a [routerLink]="link.path" routerLinkActive="current" ariaCurrentWhenActive="page"
            [routerLinkActiveOptions]="{exact:link.path === '/'}">{{ link.label | t }}</a>
        }</nav>
      }
      <div class="hotel-tools">
        @if (signedIn()) {
          <app-notifications [admin]="admin()" />
          <a class="profile-link" [routerLink]="admin() ? '/admin/profile' : '/account/profile'" [attr.aria-label]="'member.profile' | t">
            <app-avatar [photo]="member.profile()?.photo" />
            <span><small>{{ 'nav.account' | t }}</small>{{ member.profile()?.first_name || member.profile()?.last_name || ('member.profile' | t) }}</span></a>
        } @else { <a class="button button-small" routerLink="/login">{{ 'nav.login' | t }}</a> }
        <div class="header-language"><app-language-switcher (changed)="member.chooseLanguage($event, signedIn())" /></div>
      </div>
    </div></header>
    @if (member.preferenceError()) { <p class="notice error shell" role="alert">{{ member.preferenceError() }}</p> }`,
})
export class HotelHeader {
  readonly member = inject(Member);
  readonly links = desktopLinks;
  readonly groups = input.required<NavigationGroup[]>();
  readonly admin = input(false);
  readonly signedIn = input(false);
  readonly busy = input(false);
  readonly signOut = output<void>();
}
