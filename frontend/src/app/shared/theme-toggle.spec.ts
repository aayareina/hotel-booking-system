import { TestBed } from '@angular/core/testing';
import { setTheme, ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  afterEach(() => { setTheme('light'); localStorage.removeItem('koktem.theme'); });

  it('switches the page between light and dark and remembers the choice', () => {
    const fixture = TestBed.createComponent(ThemeToggle);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('koktem.theme')).toBe('dark');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-label')).toBe('Switch to light theme');
    button.click();
    fixture.detectChanges();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});
