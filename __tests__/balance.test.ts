import {balances, flowTotal} from '../src/utils/statistics';
import type {Account, DateRange, Entry, Operation} from '../src/types';

const account = (over: Partial<Account>): Account => ({
  id: 'a', name: 'Карта', kind: 'bank', balance: 0, openingBalance: 0, fee: 0, monthlyPayment: 0, paymentDay: 1,
  paymentAccountId: null, linkedCreditIds: [], lastOperationId: '', active: true, createdAt: 0, ...over,
});

const entry = (kind: Entry['kind'], amount: number, categoryId: string | null = null): Entry => ({
  id: kind + amount, accountId: 'a', accountName: 'Карта', kind, amount, categoryId, categoryName: '', obligationName: '',
});

const operation = (date: string, entries: Entry[]): Operation => ({
  id: date + entries.length, kind: 'expense', date, createdAt: 0, comment: '', amount: 0, fee: 0, obligationId: null, entries,
});

describe('расчёт баланса', () => {
  it('считает капитал: средства минус кредиты, без удалённых счетов', () => {
    const result = balances([
      account({id: '1', balance: 25_000_000}),
      account({id: '2', kind: 'deposit', balance: 40_000_000}),
      account({id: '3', kind: 'credit', balance: 60_000_000}),
      account({id: '4', balance: 999_00, active: false}),
    ]);
    expect(result).toEqual({assets: 65_000_000, debt: 60_000_000, capital: 5_000_000});
  });

  it('суммирует доходы и расходы за период, комиссии считаются расходом', () => {
    const range: DateRange = {kind: 'month', start: '2026-12-01', end: '2026-12-31'};
    const operations = [
      operation('2026-12-05', [entry('income', 32_000_000, 'income-0')]),
      operation('2026-12-06', [entry('expense', 1_245_000, 'expense-0')]),
      operation('2026-12-07', [entry('transfer-out', 2_000_000), entry('fee', 15_000), entry('transfer-in', 2_000_000)]),
      operation('2026-11-30', [entry('expense', 5_000_000, 'expense-0')]),
    ];
    expect(flowTotal(operations, 'income', range)).toBe(32_000_000);
    expect(flowTotal(operations, 'expense', range)).toBe(1_260_000);
    expect(flowTotal(operations, 'expense', range, 'expense-0')).toBe(1_245_000);
  });
});
