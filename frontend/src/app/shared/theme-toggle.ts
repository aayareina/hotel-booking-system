import { Component, signal } from '@angular/core';
import { TranslatePipe } from '../core/i18n';

export type Theme = 'light' | 'dark';
const STORAGE_KEY = 'koktem.theme';

function current(): Theme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
}

/** The visitor's theme. It starts from what index.html already applied (saved choice, else the device setting). */
export const theme = signal<Theme>(current());

export function setTheme(value: Theme) {
  theme.set(value);
  document.documentElement.dataset['theme'] = value;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value === 'dark' ? '#0e1914' : '#18362c');
  try { localStorage.setItem(STORAGE_KEY, value); } catch { /* not remembered, still switched */ }
}

/** A sun / moon button that switches between the light and dark theme. */
@Component({
  selector: 'app-theme-toggle',
  imports: [TranslatePipe],
  template: `
    <button class="theme-toggle" type="button" (click)="toggle()"
      [attr.aria-label]="(theme() === 'dark' ? 'theme.toLight' : 'theme.toDark') | t"
      [attr.title]="(theme() === 'dark' ? 'theme.toLight' : 'theme.toDark') | t"
      [attr.aria-pressed]="theme() === 'dark'">
      <svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>
      <svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
    </button>
  `,
})
export class ThemeToggle {
  readonly theme = theme;
  toggle() { setTheme(theme() === 'dark' ? 'light' : 'dark'); }
}
