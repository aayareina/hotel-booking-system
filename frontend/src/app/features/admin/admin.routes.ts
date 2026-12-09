import { Member } from '../../core/member';
import { STAFF } from '../../core/i18n-staff';
import { registerTranslations } from '../../core/i18n';
import { inject } from '@angular/core';
import { managementLinks } from '../../shared/navigation';
import { CanActivateChildFn, Router, Routes } from '@angular/router';
import { AdminLayout } from './admin-layout';
import { StaffSession, staffGuard } from './admin-session';

// Load the management vocabulary with its routes, including direct deep links.
registerTranslations(STAFF);

const capabilityGuard: CanActivateChildFn = route => {
  const path = '/admin' + (route.routeConfig?.path ? '/' + route.routeConfig.path : '');
  const permission = path === '/admin/activity' ? 'activity' : managementLinks.find(link => link.path === path)?.permission;
  const can = inject(StaffSession).current()?.capabilities;
  if (!permission || can?.[permission]) return true;
  return inject(Router).parseUrl(managementLinks.find(link => can?.[link.permission])?.path ?? '/admin/profile');
};

export const adminRoutes: Routes = [
  { path: 'login', title: 'staff.staffSignIn', loadComponent: () => import('./admin-login').then(m => m.AdminLogin) },
  {
    path: '', component: AdminLayout, canActivate: [staffGuard], canActivateChild: [capabilityGuard],
    resolve: {locale: () => inject(Member).enterSession(inject(StaffSession).current()?.account.id ?? null)},
    children: [
      ...['profile','security','preferences'].map(mode => ({path:mode,title:'member.' + mode,data:{mode},loadComponent:()=>import('../member/profile').then(m=>m.ProfilePage)})),
      {path:'notifications',title:'member.notifications',data:{mode:'notifications'},loadComponent:()=>import('../member/history').then(m=>m.HistoryPage)},
      {path:'activity',title:'member.activity',loadComponent:()=>import('./activity').then(m=>m.ActivityPage)},
      { path: '', pathMatch: 'full', title: 'member.dashboard', loadComponent: () => import('./admin-overview').then(m => m.AdminOverview) },
      { path: 'rooms', title: 'nav.rooms', loadComponent: () => import('./admin-rooms').then(m => m.AdminRooms) },
      { path: 'reservations', title: 'staff.reservations', loadComponent: () => import('./admin-reservations').then(m => m.AdminReservations) },
      { path: 'payments', title: 'member.payments', loadComponent: () => import('./admin-payments').then(m => m.AdminPayments) },
      { path: 'reviews', title: 'staff.reviews', loadComponent: () => import('./admin-reviews').then(m => m.AdminReviews) },
      { path: 'guests', title: 'staff.guests', loadComponent: () => import('./admin-guests').then(m => m.AdminGuests) },
      { path: 'front-desk', title: 'staff.frontDesk', loadComponent: () => import('./admin-desk').then(m => m.AdminDesk) },
      { path: 'reports', title: 'staff.reports', loadComponent: () => import('./admin-reports').then(m => m.AdminReports) },
      { path: '**', redirectTo: '' },
    ],
  },
];
