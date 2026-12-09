import { LanguageSwitcher } from '../../shared/language-switcher';
import { TranslatePipe } from '../../core/i18n';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { StaffSession } from './admin-session';
import { mutation } from './admin-state';

@Component({
  imports: [LanguageSwitcher, TranslatePipe, ReactiveFormsModule, RouterLink],
  template: `
    <main class="staff-login">
      <section class="staff-login-visual"><img src="/koktem.svg" alt="" /><p>Koktem Park Hotel</p><small>{{ 'staff.staffPortal' | t }}</small></section>
      <section class="staff-login-form panel">
        <app-language-switcher /><h1>{{ 'staff.staffSignIn' | t }}</h1><p>{{ 'staff.staffSubtitle' | t }}</p>
        <form class="form-stack" [formGroup]="form" (ngSubmit)="submit()">
          <label>{{ 'staff.email' | t }} <input type="email" formControlName="email" autocomplete="username" /></label>
          <label>{{ 'staff.password' | t }} <input type="password" formControlName="password" autocomplete="current-password" /></label>
          @if (form.touched && form.invalid) { <p class="field-error">{{ 'staff.credentials' | t }}</p> }
          @if (action.error()) { <p class="notice error" role="alert">{{ action.error() }}</p> }
          <button class="button" [disabled]="action.saving()">{{ (action.saving() ? 'staff.signingIn' : 'staff.signIn') | t }}</button>
        </form>
        <a class="text-link" routerLink="/">{{ 'staff.customerWebsite' | t }}</a>
      </section>
    </main>
  `,
})
export class AdminLogin {
  private readonly staff = inject(StaffSession);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly action = mutation();
  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]], password: ['', Validators.required],
  });

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const next = this.route.snapshot.queryParamMap.get('next');
    const destination = next && /^\/admin(?:\/(?:rooms|reservations|guests|front-desk|reports|payments|reviews|activity|profile|preferences|notifications|security))?(?:\?.*)?$/.test(next)
      ? next : '/admin';
    this.action.run(this.staff.login(this.form.getRawValue()), '', () => {
      void this.router.navigateByUrl(destination);
    });
  }
}
