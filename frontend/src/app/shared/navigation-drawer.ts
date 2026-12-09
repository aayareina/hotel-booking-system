import { Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { Lang, TranslatePipe } from '../core/i18n';
import { Icon } from './icon';
import { LanguageSwitcher } from './language-switcher';
import { ThemeToggle } from './theme-toggle';
import { NavigationGroup } from './navigation';

@Component({
  selector: 'app-navigation-drawer',
  imports: [Icon, RouterLink, RouterLinkActive, TranslatePipe, LanguageSwitcher, ThemeToggle],
  template: `
    <button #trigger class="icon-button drawer-trigger" type="button" (click)="show()"
      aria-controls="navigation-drawer" aria-haspopup="dialog" [attr.aria-expanded]="opened()"
      [attr.aria-label]="'nav.menu' | t"><app-icon name="menu" /></button>
    <dialog #panel id="navigation-drawer" class="navigation-drawer" [attr.aria-label]="'nav.aria' | t"
      (click)="backdrop($event)" (close)="finish()" (cancel)="close(); $event.preventDefault()" (keydown.tab)="cycle($event)" (keydown.shift.tab)="cycle($event)">
      <div class="drawer-inner">
        <header class="drawer-head"><span class="drawer-brand"><img src="/koktem.svg" alt="" /> Koktem Park</span>
          <button autofocus class="icon-button" (click)="close()" [attr.aria-label]="'nav.close' | t"><app-icon name="close" /></button>
        </header>
        <nav class="drawer-nav" [attr.aria-label]="'nav.aria' | t">
          @for (group of groups(); track group.label) {
            <section><h2>{{ group.label | t }}</h2>
              @for (item of group.items; track item.path) {
                <a [routerLink]="item.path" routerLinkActive="current" ariaCurrentWhenActive="page"
                  [routerLinkActiveOptions]="{exact: item.path === '/' || item.path === '/admin'}" (click)="close()">
                  <app-icon [name]="item.icon" />{{ item.label | t }}</a>
              }
            </section>
          }
        </nav>
        <footer class="drawer-foot">
          @if (signedIn()) {
            <button class="drawer-action" [disabled]="busy()" (click)="close(); signOut.emit()"><app-icon name="logout" />{{ 'nav.logout' | t }}</button>
          } @else {
            <a class="drawer-action" routerLink="/login" (click)="close()">{{ 'nav.login' | t }}</a>
            <a class="drawer-action" routerLink="/register" (click)="close()">{{ 'nav.register' | t }}</a>
          }
          <div class="drawer-tools"><app-language-switcher (changed)="languageChange.emit($event)" /><app-theme-toggle /></div>
        </footer>
      </div>
    </dialog>`,
})
export class NavigationDrawer {
  readonly groups = input.required<NavigationGroup[]>();
  readonly signedIn = input(false);
  readonly busy = input(false);
  readonly signOut = output<void>();
  readonly languageChange = output<Lang>();
  readonly opened = signal(false);
  private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  constructor() {
    inject(Router).events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.close());
    inject(DestroyRef).onDestroy(() => { if (this.opened()) document.body.classList.remove('drawer-open'); });
  }
  show() {
    this.panel().nativeElement.showModal();
    this.opened.set(true);
    document.body.classList.add('drawer-open');
  }
  close() {
    if (!this.opened()) return;
    this.panel().nativeElement.close();
    this.finish();
  }
  finish() {
    if (this.panel().nativeElement.open) return;
    this.opened.set(false);
    document.body.classList.remove('drawer-open');
    this.trigger().nativeElement.focus({preventScroll: true});
  }
  backdrop(event: MouseEvent) {
    if (event.target === this.panel().nativeElement) this.close();
  }
  cycle(event: Event) {
    const controls = Array.from(this.panel().nativeElement.querySelectorAll<HTMLElement>(':is(a[href],button)'))
      .filter(element => !element.hasAttribute('disabled'));
    const first = controls[0], last = controls[controls.length - 1];
    const backwards = (event as KeyboardEvent).shiftKey;
    if (document.activeElement === (backwards ? first : last)) {
      event.preventDefault();
      (backwards ? last : first).focus();
    }
  }
}
