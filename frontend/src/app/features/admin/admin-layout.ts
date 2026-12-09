import { Component, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { HotelHeader } from '../../shared/hotel-header';
import { staffNavigation } from '../../shared/navigation';
import { StaffSession } from './admin-session';
import { mutation } from './admin-state';

@Component({
  imports: [HotelHeader, RouterOutlet],
  template: `<div class="staff-frame">
    <app-hotel-header [admin]="true" [signedIn]="true" [groups]="groups()" [busy]="action.saving()" (signOut)="logout()" />
    <main id="main" tabindex="-1" class="staff-content">
      @if (action.error()) { <p class="notice error" role="alert">{{ action.error() }}</p> }
      <router-outlet />
    </main>
  </div>`,
})
export class AdminLayout {
  readonly staff = inject(StaffSession);
  readonly groups = computed(() => staffNavigation(this.staff.current()?.capabilities));
  private readonly router = inject(Router);
  readonly action = mutation();

  logout() {
    this.action.run(this.staff.logout(), '', () => { void this.router.navigate(['/admin/login']); });
  }
}
