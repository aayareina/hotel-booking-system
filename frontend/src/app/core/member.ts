import { Lang, setLanguage } from './i18n';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, concatMap, EMPTY, finalize, of, ReplaySubject, shareReplay, Subject, Subscription, tap } from 'rxjs';
import { apiError, HotelApi, Room, Review, Booking, Payment } from './api';

export interface Profile {
  id: number; email: string; first_name: string; last_name: string; phone: string;
  photo: string | null; role: string; preferred_language: 'en' | 'ru' | 'kk';
}
export interface OwnReview extends Review {
  room: number; room_number: string; booking: number | null; is_hidden: boolean;
}
export interface ReviewHistory { reviews: OwnReview[]; eligible: Booking[]; }
export interface Notice { id: number; kind: string; parameters: {id: number}; path: string; is_read: boolean; created_at: string; }
export interface Notices { count?:number;page?:number;unread: number; results: Notice[]; }
export interface PaymentHistory { payments: (Payment & {room_number: string})[]; bookings: Booking[]; }

@Injectable({providedIn: 'root'})
export class Member {
  readonly api = inject(HotelApi);
  readonly changes = this.api.changes;
  readonly profile = signal<Profile | null>(null);
  readonly preferenceError = signal('');
  private revision = 0;
  private identity: number | null = null;
  private sessionVersion = 0;
  private pendingProfile?: ReturnType<Member['fetchProfile']>;
  private readonly choices = new Subject<{lang: Lang; done: ReplaySubject<void>}>();
  private writes?: Subscription;

  constructor() { this.listenForChoices(); }

  /** Called when the authenticated identity changes, including sign-out. */
  resetSession() {
    this.identity = null;
    this.sessionVersion++;
    this.revision++;
    this.pendingProfile = undefined;
    this.profile.set(null);
    this.preferenceError.set('');
    this.writes?.unsubscribe();
    this.listenForChoices();
  }

  private listenForChoices() {
    this.writes = this.choices.pipe(concatMap(({lang, done}) =>
      this.api.patch<Profile>('account/profile/', {preferred_language: lang}).pipe(
        tap(profile => { this.profile.set(profile); this.preferenceError.set(''); done.next(); }),
        catchError(error => { this.preferenceError.set(apiError(error)); done.error(error); return EMPTY; }),
        finalize(() => done.complete()),
      ),
    )).subscribe();
  }

  chooseLanguage(lang: Lang, persist: boolean) {
    this.revision++;
    setLanguage(lang);
    if (!persist) return of(undefined);
    const done = new ReplaySubject<void>(1);
    this.choices.next({lang, done});
    return done.asObservable();
  }

  /** Resolve the saved locale before the next authenticated layout becomes visible. */
  enterSession(id: number | null) {
    if (this.identity !== id) {
      this.resetSession();
      this.identity = id;
    }
    if (id === null || this.profile()?.id === id) return of(this.profile());
    return this.restorePreference().pipe(catchError(() => of(null)));
  }

  restorePreference() {
    const revision = this.revision;
    return this.loadProfile().pipe(tap(profile => {
      if (revision === this.revision) setLanguage(profile.preferred_language);
    }));
  }

  loadProfile() { return this.pendingProfile ??= this.fetchProfile(); }

  private fetchProfile() {
    const version = this.sessionVersion;
    return this.api.get<Profile>('account/profile/').pipe(
      tap(profile => { if (version === this.sessionVersion) this.profile.set(profile); }),
      finalize(() => { if (version === this.sessionVersion) this.pendingProfile = undefined; }),
      shareReplay({bufferSize: 1, refCount: true}),
    );
  }
  saveProfile(data: object) { return this.api.patch<Profile>('account/profile/', data).pipe(tap(value => this.profile.set(value))); }
  photo(file: File) {
    const data = new FormData(); data.set('photo', file);
    return this.api.post<Profile>('account/profile/photo/', data).pipe(tap(value => this.profile.set(value)));
  }
  removePhoto() { return this.api.delete<Profile>('account/profile/photo/').pipe(tap(value => this.profile.set(value))); }
  favorites() { return this.api.get<Room[]>('account/favorites/'); }
  reviews() { return this.api.get<ReviewHistory>('account/reviews/'); }
  payments(status = '') { return this.api.get<PaymentHistory>('account/payments/', status ? {status} : {}); }
  notifications(page = 1) { return this.api.get<Notices>('account/notifications/', page > 1 ? {page} : {}); }
}
