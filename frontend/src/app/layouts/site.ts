import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { apiError } from '../core/api';
import { Auth } from '../core/auth';
import { TranslatePipe } from '../core/i18n';
import { HotelHeader } from '../shared/hotel-header';
import { guestNavigation } from '../shared/navigation';

@Component({
  selector: 'app-site',
  imports: [HotelHeader, RouterLink, RouterOutlet, TranslatePipe],
  templateUrl: './site.html',
})
export class Site {
  readonly auth = inject(Auth);
  readonly groups = computed(() => guestNavigation(!!this.auth.user()));
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  readonly leaving = signal(false);
  readonly error = signal('');


  logout() {
    if (this.leaving()) return;
    this.leaving.set(true);
    this.error.set('');
    this.auth.logout().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: () => {
        this.leaving.set(false);
        void this.router.navigate(['/']);
      },
      error: error => { this.leaving.set(false); this.error.set(apiError(error)); },
    });
  }
}
