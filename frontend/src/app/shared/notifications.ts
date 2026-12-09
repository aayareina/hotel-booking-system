import { Component, ElementRef, HostListener, viewChild, inject, input, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge, timer, switchMap, catchError, EMPTY } from 'rxjs';
import { Icon } from './icon';
import { Member, Notices } from '../core/member';
import { TranslatePipe, translate, language, LOCALES } from '../core/i18n';

@Component({
  selector: 'app-notifications', imports: [Icon, RouterLink, TranslatePipe],
  template: `<div #menu class="notification-menu">
    <button #trigger class="icon-button" type="button" aria-controls="notification-panel"
      [attr.aria-expanded]="open()" [attr.aria-label]="'shell.unread' | t:{count:data().unread}"
      (click)="open.update(value => !value)">
      <app-icon name="notifications" />
      @if (data().unread) { <span class="notice-count" aria-hidden="true">{{ data().unread > 99 ? '99+' : data().unread }}</span> }
    </button>
    <div id="notification-panel" class="notification-panel" [hidden]="!open()">
      <strong>{{ 'member.notifications' | t }}</strong>
      <button class="plain-button" (click)="markAll()">{{ 'member.readAll' | t }}</button>
      @for (notice of data().results.slice(0, 5); track notice.id) {
        <a [routerLink]="notice.path.split('#')[0]" [fragment]="notice.path.split('#')[1]" (click)="read(notice.id)" [class.unread]="!notice.is_read">{{ text(notice.kind) }} #{{ notice.parameters.id }}<small>{{ date(notice.created_at) }}</small></a>
      } @empty { <p>{{ 'member.noNotifications' | t }}</p> }
      <a [routerLink]="admin() ? '/admin/notifications' : '/account/notifications'">{{ 'member.viewAll' | t }}</a>
      @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
    </div></div>`,
})
export class NotificationBell {
  readonly admin = input(false);
  private readonly member = inject(Member);
  readonly data = signal<Notices>({unread: 0, results: []});
  readonly error = signal('');
  readonly open = signal(false);
  constructor() {
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationEnd) this.open.set(false);
    });
    merge(timer(0, 30000), this.member.changes).pipe(switchMap(() => this.member.notifications().pipe(catchError(() => EMPTY))), takeUntilDestroyed())
      .subscribe(data => this.data.set(data));
  }
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  @HostListener('document:click', ['$event']) outside(event: Event) {
    if (this.open() && !this.menu().nativeElement.contains(event.target as Node)) this.open.set(false);
  }
  @HostListener('document:keydown.escape') escape() {
    if (!this.open()) return;
    this.open.set(false);
    this.trigger().nativeElement.focus();
  }
  text(key: string) { return translate('event.' + key); }
  date(value: string) { return new Date(value).toLocaleString(LOCALES[language()], {timeZone:'Asia/Almaty'}); }
  read(id: number) { this.mark('account/notifications/' + id + '/read/'); }
  markAll() { this.mark('account/notifications/read-all/'); }
  private mark(path: string) {
    this.member.api.post(path, {}).pipe(switchMap(() => this.member.notifications())).subscribe({
      next: value => { this.data.set(value); this.error.set(''); }, error: () => this.error.set(translate('err.failed')),
    });
  }
}
