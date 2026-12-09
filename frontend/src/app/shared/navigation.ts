import type { Capabilities } from '../features/admin/admin-api';
import type { IconName } from './icon';

export interface NavigationItem { path: string; label: string; icon: IconName; }
export interface NavigationGroup { label: string; items: NavigationItem[]; }

const explore: NavigationItem[] = [
  { path: '/', label: 'nav.home', icon: 'home' },
  { path: '/rooms', label: 'nav.rooms', icon: 'rooms' },
  { path: '/contact', label: 'nav.contact', icon: 'contact' },
];
export const desktopLinks = [explore[0], explore[1], { path: '/bookings', label: 'nav.bookings' }, explore[2]];

function accountLink(root: string, section: IconName): NavigationItem {
  return { path: root + '/' + section, label: 'member.' + section, icon: section };
}
export function guestNavigation(signedIn: boolean): NavigationGroup[] {
  const groups = [{ label: 'footer.explore', items: explore }];
  if (signedIn) groups.push(
    { label: 'nav.account', items: [accountLink('/account', 'profile'),
      { path: '/bookings', label: 'member.bookings', icon: 'bookings' },
      ...(['favorites', 'payments', 'reviews', 'notifications'] as const).map(s => accountLink('/account', s))] },
    { label: 'shell.settings', items: (['security', 'preferences'] as const).map(s => accountLink('/account', s)) },
  );
  return groups;
}

export const managementLinks: (NavigationItem & { permission: keyof Capabilities })[] = [
  { path: '/admin', label: 'member.dashboard', icon: 'dashboard', permission: 'dashboard' },
  { path: '/admin/rooms', label: 'nav.rooms', icon: 'rooms', permission: 'rooms' },
  { path: '/admin/reservations', label: 'staff.reservations', icon: 'bookings', permission: 'reservations' },
  { path: '/admin/front-desk', label: 'staff.frontDesk', icon: 'desk', permission: 'reservations' },
  { path: '/admin/guests', label: 'staff.guests', icon: 'guests', permission: 'guests' },
  { path: '/admin/payments', label: 'member.payments', icon: 'payments', permission: 'payments' },
  { path: '/admin/reviews', label: 'staff.reviews', icon: 'reviews', permission: 'reviews' },
  { path: '/admin/reports', label: 'staff.reports', icon: 'reports', permission: 'reports' },
];

export function staffNavigation(can?: Capabilities): NavigationGroup[] {
  const personal = (['profile', 'notifications', 'security', 'preferences'] as const).map(s => accountLink('/admin', s));
  if (can?.activity) personal.push(accountLink('/admin', 'activity'));
  const groups: NavigationGroup[] = [
    { label: 'shell.management', items: managementLinks.filter(link => can?.[link.permission]) },
    { label: 'nav.account', items: personal },
    { label: 'footer.explore', items: [{ path: '/', label: 'staff.customerWebsite', icon: 'home' }] },
  ];
  return groups.filter(group => group.items.length);
}
