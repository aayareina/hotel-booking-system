import { Component, input } from '@angular/core';

const paths = {
  menu: 'M3 6h18M3 12h18M3 18h18', close: 'm6 6 12 12M18 6 6 18',
  home: 'm3 10 9-7 9 7v10h-6v-7H9v7H3Z',
  rooms: 'M3 19V6m0 9h18v4m-18-8h18v4M6 8h4v3m3-3h5v3',
  contact: 'M3 5h18v14H3z m0 0 9 8 9-8',
  profile: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2',
  bookings: 'M4 5h16v16H4z M8 3v5m8-5v5M4 10h16m-12 5 2 2 5-5',
  favorites: 'M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z',
  payments: 'M3 5h18v14H3z M3 10h18m-14 5h4',
  reviews: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z',
  notifications: 'M4 17h16l-2-3V10a6 6 0 0 0-12 0v4Zm6 3a2 2 0 0 0 4 0',
  security: 'm12 2 8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5Z',
  preferences: 'M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zm5 10h4v6h-4z',
  dashboard: 'M3 3h7v8H3zm11 0h7v5h-7zM3 15h7v6H3zm11-3h7v9h-7z',
  guests: 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a8 8 0 0 1 16 0v2m-1-17a4 4 0 0 1 0 8m3 3a7 7 0 0 1 2 5',
  desk: 'M3 18h18M5 15a7 7 0 1 1 14 0Zm7-10V3m-2 0h4',
  reports: 'M3 3v17h18M7 16v-4m5 4V7m5 9V9',
  activity: 'M2 12h5l3-8 4 16 3-8h5', logout: 'M9 3H4v18h5m-1-9h13m-5-5 5 5-5 5',
} as const;
export type IconName = keyof typeof paths;

@Component({
  selector: 'app-icon',
  template: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path [attr.d]="paths[name()]" /></svg>`,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly paths = paths;
}
