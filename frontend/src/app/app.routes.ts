import { catchError, of, switchMap } from 'rxjs';
import { Member } from './core/member';
import { Component, inject } from '@angular/core';
import { TranslatePipe } from './core/i18n';
import { RouterLink, Routes } from '@angular/router';
import { Auth, requireSession } from './core/auth';
import { Site } from './layouts/site';

@Component({
  imports: [RouterLink, TranslatePipe],
  template: `<section class="shell section narrow"><h1>{{ 'shell.notFound' | t }}</h1><a class="button" routerLink="/">{{ 'shell.home' | t }}</a></section>`,
})
class NotFound {}

const customerRoutes: Routes = [
  { path: 'account', loadChildren: () => import('./features/member/member.routes').then(m => m.memberRoutes) },
  { path: '', title: 'nav.home', loadComponent: () => import('./features/home').then(m => m.Home) },
  { path: 'rooms', title: 'rooms.title', loadComponent: () => import('./features/rooms').then(m => m.Rooms) },
  { path: 'rooms/:id', title: 'shell.roomDetails', loadComponent: () => import('./features/room-detail').then(m => m.RoomDetail) },
  { path: 'login', title: 'ac.loginTitle', loadComponent: () => import('./features/account').then(m => m.AccountPage) },
  { path: 'register', title: 'nav.register', data: { register: true }, loadComponent: () => import('./features/account').then(m => m.AccountPage) },
  { path: 'bookings', title: 'member.bookings', canActivate: [requireSession], loadComponent: () => import('./features/bookings').then(m => m.Bookings) },
  { path: 'bookings/:id/payment', title: 'pay.title', canActivate: [requireSession], loadComponent: () => import('./features/payment').then(m => m.PaymentPage) },
  { path: 'bookings/:id/confirmation', title: 'shell.reservation', canActivate: [requireSession], loadComponent: () => import('./features/confirmation').then(m => m.Confirmation) },
  { path: 'contact', title: 'nav.contact', loadComponent: () => import('./features/contact').then(m => m.Contact) },
  { path: '**', title: 'shell.notFound', component: NotFound },
];

export const routes: Routes = [
  { path: 'admin', loadChildren: () => import('./features/admin/admin.routes').then(m => m.adminRoutes) },
  {
    path: '', component: Site, children: customerRoutes,
    resolve: {locale: () => {
      const member = inject(Member);
      return inject(Auth).restore().pipe(switchMap(user => member.enterSession(user?.id ?? null)), catchError(() => of(null)));
    }},
  },
];
