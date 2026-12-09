import { computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { translate } from '../../core/i18n';
import { apiError } from '../../core/api';

export function resource<T>() {
  const destroy = inject(DestroyRef);
  const data = signal<T | null>(null);
  const loading = signal(false);
  const failure = signal<unknown>(null);
  const error = computed(() => failure() ? apiError(failure()) : '');
  let subscription: Subscription | undefined;
  return {
    data, loading, error,
    load(request: Observable<T>) {
      subscription?.unsubscribe();
      loading.set(true);
      failure.set(null);
      subscription = request.pipe(takeUntilDestroyed(destroy)).subscribe({
        next: result => { data.set(result); loading.set(false); },
        error: reason => { failure.set(reason); loading.set(false); },
      });
    },
    clear() {
      subscription?.unsubscribe();
      data.set(null);
      loading.set(false);
      failure.set(null);
    },
  };
}

export function mutation() {
  const destroy = inject(DestroyRef);
  const saving = signal(false);
  const failure = signal<unknown>(null);
  const messageKey = signal('');
  const error = computed(() => failure() ? apiError(failure()) : messageKey() && translate(messageKey()));
  const setError = (key: string) => { failure.set(null); messageKey.set(key); };
  const feedback = signal('');
  return {
    saving, error, feedback, setError,
    run<T>(request: Observable<T>, message: string, success: (result: T) => void) {
      if (saving()) return;
      saving.set(true);
      setError('');
      feedback.set('');
      request.pipe(takeUntilDestroyed(destroy)).subscribe({
        next: result => { saving.set(false); feedback.set(message); success(result); },
        error: reason => { saving.set(false); failure.set(reason); },
      });
    },
  };
}
