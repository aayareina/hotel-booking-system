import { HotelDatePipe, LOCALES, language, TranslatePipe, translate } from '../../core/i18n';
import { HotelApi } from '../../core/api';
import { Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Stars } from '../../shared/stars';
import { AdminApi, ManagedReview } from './admin-api';
import { StaffSession } from './admin-session';
import { mutation, resource } from './admin-state';

@Component({
  imports: [HotelDatePipe, TranslatePipe, ReactiveFormsModule, Stars],
  template: `
    <div class="staff-heading"><div><h1>{{ 'staff.reviews' | t }}</h1><p>{{ 'staff.reviewHint' | t }}</p></div></div>
    <form class="staff-panel staff-filters" [formGroup]="filter" (ngSubmit)="search()">
      <label>{{ 'member.search' | t }}<input formControlName="q" [placeholder]="'staff.reviewSearch' | t" /></label>
      <label>{{ 'staff.visibility' | t }}<select formControlName="visibility"><option value="">{{ 'staff.allReviews' | t }}</option><option value="visible">{{ 'staff.visible' | t }}</option><option value="hidden">{{ 'staff.hidden' | t }}</option></select></label>
      <label>{{ 'staff.rating' | t }}<select formControlName="rating"><option value="">{{ 'staff.anyRating' | t }}</option>@for (star of stars; track star) { <option [value]="star">{{ star }}/5</option> }</select></label>
      <button class="button">{{ 'member.search' | t }}</button><button class="plain-button" type="button" (click)="clear()">{{ 'staff.reset' | t }}</button>
    </form>
    @if (action.feedback()) { <p class="notice success" role="status">{{ action.feedback() | t }}</p> }
    @if (action.error()) { <p class="notice error" role="alert">{{ action.error() }}</p> }
    @if (list.loading()) { <p class="notice" role="status">{{ 'member.loading' | t }}</p> }
    @else if (list.error()) { <p class="notice error" role="alert">{{ list.error() }}</p><button class="button outline" (click)="load()">{{ 'bk.retry' | t }}</button> }
    @else if (list.data(); as rows) {
      <div class="staff-metrics">
        <article class="staff-metric"><p>{{ 'staff.shown' | t }}</p><strong>{{ summary().visible }}</strong><small>{{ 'staff.visibleSite' | t }}</small></article>
        <article class="staff-metric"><p>{{ 'staff.average' | t }}</p><strong>{{ summary().average }}</strong><small>{{ 'staff.visibleBelow' | t }}</small></article>
        <article class="staff-metric"><p>{{ 'staff.hidden' | t }}</p><strong>{{ summary().hidden }}</strong><small>{{ 'staff.notShown' | t }}</small></article>
      </div>
      <div class="staff-panel staff-table-wrap">
        <table class="staff-table"><caption>{{ 'staff.reviews' | t }} · {{ rows.length }}</caption>
          <thead><tr><th>{{ 'staff.review' | t }}</th><th>{{ 'staff.room' | t }}</th><th>{{ 'staff.author' | t }}</th><th>{{ 'staff.rating' | t }}</th><th>{{ 'staff.comment' | t }}</th><th>{{ 'member.status' | t }}</th><th>{{ 'staff.date' | t }}</th>
            @if (canModerate()) { <th><span class="visually-hidden">{{ 'staff.actions' | t }}</span></th> }</tr></thead>
          <tbody>@for (row of rows; track row.id) {
            <tr [id]="'review-' + row.id"><th scope="row">#{{ row.id }}</th><td>{{ 'common.room' | t:{number:row.room_number} }}</td>
              <td>{{ row.author_name }}@if (row.guest) { <br /><small class="muted">{{ row.guest.email }}</small> } @else { <br /><small class="muted">{{ 'staff.visitor' | t }}</small> }</td>
              <td><app-stars [value]="row.rating" /></td>
              <td class="review-comment">{{ row.comment || '—' }}</td>
              <td><span class="badge" [attr.data-status]="row.is_hidden ? 'hidden' : 'visible'">{{ (row.is_hidden ? 'staff.hidden' : 'staff.visible') | t }}</span></td>
              <td>{{ row.created_at | hotelDate }}</td>
              @if (canModerate()) {
                <td><div class="staff-actions">
                  @if (canHide()) { <button class="button button-small outline" (click)="toggle(row)" [disabled]="action.saving()">{{ (row.is_hidden ? 'staff.show' : 'staff.hide') | t }}</button> }
                  @if (canDelete()) { <button class="plain-button" (click)="remove(row)" [disabled]="action.saving()">{{ 'member.delete' | t }}</button> }
                </div></td>
              }
            </tr>
          } @empty { <tr><td [attr.colspan]="canModerate() ? 8 : 7">{{ 'staff.noReviews' | t }}</td></tr> }</tbody>
        </table>
      </div>
    }
  `,
})
export class AdminReviews {
  private readonly api = inject(AdminApi);
  private readonly staff = inject(StaffSession);
  readonly canModerate = () => this.staff.current()?.capabilities.moderateReviews || this.staff.current()?.capabilities.deleteReviews;
  readonly canHide = () => this.staff.current()?.capabilities.moderateReviews;
  readonly canDelete = () => this.staff.current()?.capabilities.deleteReviews;
  private readonly http = inject(HotelApi);
  readonly list = resource<ManagedReview[]>();
  readonly action = mutation();
  readonly filter = inject(FormBuilder).nonNullable.group({ q: '', visibility: '', rating: '' });
  readonly stars = [5, 4, 3, 2, 1];
  private applied = this.filter.getRawValue();

  readonly summary = computed(() => {
    const rows = this.list.data() ?? [];
    const visible = rows.filter(row => !row.is_hidden);
    const average = visible.length ? (visible.reduce((sum, row) => sum + row.rating, 0) / visible.length).toLocaleString(LOCALES[language()], {minimumFractionDigits: 1, maximumFractionDigits: 1}) : '—';
    return { visible: visible.length, hidden: rows.length - visible.length, average };
  });

  constructor() { this.load(); }
  search() { this.applied = this.filter.getRawValue(); this.load(); }
  clear() { this.filter.reset(); this.search(); }
  load() { this.list.load(this.api.reviews(this.applied)); }

  remove(row: ManagedReview) {
    if (!window.confirm(translate('staff.removeReview'))) return;
    this.action.run(this.http.delete('admin/reviews/' + row.id + '/'), 'member.saved', () => this.load());
  }

  toggle(row: ManagedReview) {
    const hide = !row.is_hidden;
    const message = hide ? 'event.review.hidden' : 'event.review.restored';
    this.action.run(this.api.setReviewHidden(row.id, hide), message, () => this.load());
  }
}
