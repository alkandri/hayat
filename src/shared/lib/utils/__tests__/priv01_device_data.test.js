/* @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import { forgetDeviceData } from '../deviceData';
import { getUncountedDebtDestroyerBalance } from '../../context/selectors';

class MockStorage {
  store = {};
  getItem(k) { return this.store[k] !== undefined ? this.store[k] : null; }
  setItem(k, v) { this.store[k] = String(v); }
  removeItem(k) { delete this.store[k]; }
  clear() { this.store = {}; }
  get length() { return Object.keys(this.store).length; }
  key(i) { return Object.keys(this.store)[i] ?? null; }
}

describe('PRIV-01: "remove my data from this device"', () => {
  let storage;
  beforeEach(() => { storage = new MockStorage(); });

  it('removes only the requesting account, leaving another account intact', () => {
    storage.setItem('hayat_finance_store_id-a', 'A-blob');
    storage.setItem('hayat_finance_store_id-b', 'B-blob');
    storage.setItem('finance_app_data_id-a', 'A-data');
    storage.setItem('finance_app_data_id-b', 'B-data');
    storage.setItem('hayatech_stockval_session_id-a', 'A-stock');
    storage.setItem('id-a_hayatech_stockval_session', 'A-legacy');
    storage.setItem('finance_app_audit_logs', '[]');
    storage.setItem(
      'finance_app_users_list',
      JSON.stringify([{ id: 'id-a', name: 'Account A' }, { id: 'id-b', name: 'Account B' }])
    );

    const removed = forgetDeviceData({ id: 'id-a', name: 'Account A', email: 'a@example.com' }, storage);

    expect(storage.getItem('hayat_finance_store_id-a')).toBeNull();
    expect(storage.getItem('finance_app_data_id-a')).toBeNull();
    expect(storage.getItem('hayatech_stockval_session_id-a')).toBeNull();
    expect(storage.getItem('id-a_hayatech_stockval_session')).toBeNull();

    expect(storage.getItem('hayat_finance_store_id-b')).toBe('B-blob');
    expect(storage.getItem('finance_app_data_id-b')).toBe('B-data');

    const remaining = JSON.parse(storage.getItem('finance_app_users_list'));
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe('id-b');
    expect(removed).toBeGreaterThan(0);
  });

  it('is a no-op when there is no identity', () => {
    storage.setItem('hayat_finance_store_id-a', 'A-blob');
    expect(forgetDeviceData(null, storage)).toBe(0);
    expect(storage.getItem('hayat_finance_store_id-a')).toBe('A-blob');
  });
});

describe('NW-01 regression: debt de-duplication must not delete real debt', () => {
  it('keeps a credit card whose balance merely equals a car loan', () => {
    const uncounted = getUncountedDebtDestroyerBalance(
      { car_loan: 5000 },
      [],
      [{ name: 'Visa card', balance: 5000 }]
    );
    expect(uncounted).toBe(5000);
  });

  it('still de-duplicates the same debt entered in both places', () => {
    const uncounted = getUncountedDebtDestroyerBalance(
      { car_loan: 6000 },
      [],
      [{ name: 'Car loan', balance: 6000 }]
    );
    expect(uncounted).toBe(0);
  });

  it('respects an explicit Balance Sheet link', () => {
    const uncounted = getUncountedDebtDestroyerBalance(
      {},
      [{ id: 'c1', name: 'Store card', amount: 700 }],
      [{ name: 'Store card (linked)', balance: 700, bsCustomId: 'c1', linkedToBalanceSheet: true }]
    );
    expect(uncounted).toBe(0);
  });

  it('de-duplicates an unnamed row against an unnamed row once only', () => {
    const uncounted = getUncountedDebtDestroyerBalance(
      { cc1: 1200 },
      [],
      [{ balance: 1200 }, { balance: 1200 }]
    );
    expect(uncounted).toBe(1200);
  });
});
