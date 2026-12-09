import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { translate } from './i18n';

@Injectable()
export class HotelPageTitle extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly key = signal('');

  constructor() {
    super();
    effect(() => {
      const label = this.key() ? translate(this.key()) : '';
      this.title.setTitle(label ? label + ' | Koktem Park Hotel' : 'Koktem Park Hotel');
    });
  }
  override updateTitle(snapshot: RouterStateSnapshot) {
    this.key.set(this.buildTitle(snapshot) ?? '');
  }
}
