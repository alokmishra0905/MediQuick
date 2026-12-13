import { HttpErrorResponse } from '@angular/common/http';
import { OrderStatus } from './models';

/** Module 13 - generic function: group any list of items by a key. */
export function groupBy<T, K extends string | number>(items: readonly T[], keyOf: (item: T) => K): Record<K, T[]> {
  return items.reduce((groups, item) => {
    const key = keyOf(item);
    (groups[key] ||= []).push(item);
    return groups;
  }, {} as Record<K, T[]>);
}

/** Module 13 - generic class with type safety: a tiny typed cache backed by a Map. */
export class TypedCache<T> {
  private readonly store = new Map<string, { value: T; expires: number }>();

  constructor(private readonly ttlMs = 60_000) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry || entry.expires < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    this.store.set(key, { value, expires: Date.now() + this.ttlMs });
  }
}

/** Turns any HTTP failure into a message that is safe and friendly to show to the user. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Cannot reach the server. Please check that the API is running.';
    const body = error.error;
    if (body?.errors && typeof body.errors === 'object') {
      // ASP.NET Core validation problem details: { errors: { Field: ['message'] } }
      const first = Object.values(body.errors as Record<string, string[]>)[0];
      if (first?.length) return first[0];
    }
    if (typeof body?.detail === 'string') return body.detail;
    if (typeof body?.title === 'string') return body.title;
    if (error.status === 401) return 'Your session has expired. Please log in again.';
    if (error.status === 403) return 'You do not have permission to do that.';
    if (error.status === 429) return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'Something went wrong. Please try again.';
}

export const ORDER_STEPS: OrderStatus[] = ['Pending', 'Processing', 'Shipped', 'OutForDelivery', 'Delivered'];

export function nextOrderStatus(current: OrderStatus): OrderStatus | null {
  const index = ORDER_STEPS.indexOf(current);
  return index >= 0 && index < ORDER_STEPS.length - 1 ? ORDER_STEPS[index + 1] : null;
}

export function statusLabel(status: string): string {
  return status.replace(/([a-z])([A-Z])/g, '$1 $2');
}
