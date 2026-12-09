import { Component, output } from '@angular/core';
import { Lang, language, LANGUAGES, setLanguage, TranslatePipe } from '../core/i18n';

/** A compact EN | RU | KZ switcher. The choice is remembered in the browser. */
@Component({
  selector: 'app-language-switcher',
  imports: [TranslatePipe],
  template: `
    <div class="language-switcher" role="group" [attr.aria-label]="'lang.label' | t">
      @for (lang of languages; track lang) {
        <button type="button" [class.active]="current() === lang" [attr.aria-pressed]="current() === lang"
          [attr.lang]="lang" [attr.aria-label]="names[lang]" [attr.title]="names[lang]" (click)="choose(lang)">{{ codes[lang] }}</button>
      }
    </div>
  `,
})
export class LanguageSwitcher {
  readonly changed = output<Lang>();
  readonly languages = LANGUAGES;
  readonly current = language;
  readonly codes: Record<Lang, string> = { kk: 'KZ', ru: 'RU', en: 'EN' };
  // Each language is named in itself so a visitor can always find theirs.
  readonly names: Record<Lang, string> = { kk: 'Қазақша', ru: 'Русский', en: 'English' };
  choose(lang: Lang) { setLanguage(lang); this.changed.emit(lang); }
}
