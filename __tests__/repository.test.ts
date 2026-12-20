import {createAccount, initializeUser, saveOperation} from '../src/services/repository';
import {database} from '../src/services/backend';
import type {Account} from '../src/types';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const uid = 'test-user';
const balanceOf = async (id: string) => {
  const accounts = await database().getCollection(`users/${uid}/accounts`) as unknown as Account[];
  return accounts.find(account => account.id === id)?.balance;
};

describe('проводки через локальный Backend (демо-режим)', () => {
  beforeAll(async () => {
    await initializeUser(uid);
    await createAccount(uid, {id: 'card', kind: 'bank', name: 'Карта', openingBalance: 10_000_00, fee: 150_00, monthlyPayment: 0, paymentDay: 1, paymentAccountId: null});
    await createAccount(uid, {id: 'cash', kind: 'bank', name: 'Наличные', openingBalance: 0, fee: 0, monthlyPayment: 0, paymentDay: 1, paymentAccountId: null});
  });

  it('расход уменьшает баланс счёта', async () => {
    await saveOperation(uid, {id: 'op1', kind: 'expense', amount: 2_500_00, date: '2026-12-01', accountId: 'card', targetId: null, categoryId: 'expense-0', obligationId: null, comment: ''});
    expect(await balanceOf('card')).toBe(7_500_00);
  });

  it('перевод списывает сумму и комиссию отправителя', async () => {
    await saveOperation(uid, {id: 'op2', kind: 'transfer', amount: 1_000_00, date: '2026-12-02', accountId: 'card', targetId: 'cash', categoryId: null, obligationId: null, comment: ''});
    expect(await balanceOf('card')).toBe(6_350_00);
    expect(await balanceOf('cash')).toBe(1_000_00);
  });

  it('не даёт потратить больше, чем есть на счёте', async () => {
    await expect(saveOperation(uid, {id: 'op3', kind: 'expense', amount: 99_000_00, date: '2026-12-03', accountId: 'cash', targetId: null, categoryId: 'expense-0', obligationId: null, comment: ''}))
      .rejects.toThrow('Недостаточно средств');
  });
});
