import reducer, {categoryFilterChanged, displayCurrencyChanged, initialTransactionsState, transactionsReceived} from '../src/store/transactionsSlice';
import {selectFilteredOperations} from '../src/store/selectors';
import type {RootState} from '../src/store';
import type {Operation} from '../src/types';

const op = (id: string, categoryId: string): Operation => ({
  id, kind: 'expense', date: '2026-12-20', createdAt: 0, comment: '', amount: 100, fee: 0, obligationId: null,
  entries: [{id: id + '-0', accountId: 'a', accountName: 'Карта', kind: 'expense', amount: 100, categoryId, categoryName: '', obligationName: ''}],
});

describe('transactionsSlice (Redux Toolkit)', () => {
  it('сохраняет полученные операции', () => {
    const state = reducer(initialTransactionsState, transactionsReceived({items: [op('1', 'food')], fromCache: false}));
    expect(state.items).toHaveLength(1);
  });

  it('меняет фильтр категории и валюту отображения', () => {
    let state = reducer(initialTransactionsState, categoryFilterChanged('food'));
    state = reducer(state, displayCurrencyChanged('USD'));
    expect(state.categoryFilter).toBe('food');
    expect(state.displayCurrency).toBe('USD');
  });

  it('селектор фильтрует операции по категории', () => {
    const transactions = reducer(
      reducer(initialTransactionsState, transactionsReceived({items: [op('1', 'food'), op('2', 'taxi'), op('3', 'food')], fromCache: false})),
      categoryFilterChanged('food'),
    );
    const state = {transactions} as unknown as RootState;
    expect(selectFilteredOperations(state).map(item => item.id)).toEqual(['1', '3']);
  });
});
