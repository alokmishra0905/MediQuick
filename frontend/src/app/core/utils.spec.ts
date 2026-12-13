import { HttpErrorResponse } from '@angular/common/http';
import { TypedCache, getErrorMessage, groupBy, nextOrderStatus, statusLabel } from './utils';

describe('utils (TypeScript generics)', () => {
  it('groupBy groups items by key', () => {
    const groups = groupBy([{ n: 'a', k: 'x' }, { n: 'b', k: 'y' }, { n: 'c', k: 'x' }], (i) => i.k);
    expect(groups['x'].length).toBe(2);
    expect(groups['y'].length).toBe(1);
  });

  it('TypedCache returns stored values until they expire', () => {
    const cache = new TypedCache<number>(1000);
    cache.set('a', 5);
    expect(cache.get('a')).toBe(5);
    expect(cache.get('missing')).toBeUndefined();
    const expired = new TypedCache<number>(-1);
    expired.set('a', 1);
    expect(expired.get('a')).toBeUndefined();
  });

  it('nextOrderStatus follows the delivery flow', () => {
    expect(nextOrderStatus('Pending')).toBe('Processing');
    expect(nextOrderStatus('OutForDelivery')).toBe('Delivered');
    expect(nextOrderStatus('Delivered')).toBeNull();
    expect(nextOrderStatus('Cancelled')).toBeNull();
  });

  it('statusLabel adds spaces', () => expect(statusLabel('OutForDelivery')).toBe('Out For Delivery'));

  it('getErrorMessage prefers the server message', () => {
    const err = new HttpErrorResponse({ status: 400, error: { title: 'Insufficient stock' } });
    expect(getErrorMessage(err)).toBe('Insufficient stock');
  });

  it('getErrorMessage explains network failures', () => {
    expect(getErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach the server');
  });

  it('getErrorMessage reads ASP.NET validation errors', () => {
    const err = new HttpErrorResponse({ status: 400, error: { errors: { Email: ['Email is invalid'] } } });
    expect(getErrorMessage(err)).toBe('Email is invalid');
  });
});
