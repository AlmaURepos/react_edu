import {createSelector} from '@reduxjs/toolkit';
import type {RootState} from './index';
import {balances, flowTotal} from '../utils/statistics';
import {fromKzt} from '../utils/currency';
import type {DateRange} from '../types';

export const selectOperations = (state: RootState) => state.transactions.items;
export const selectAccounts = (state: RootState) => state.finance.accounts;
export const selectRates = (state: RootState) => state.rates.rates;
export const selectDisplayCurrency = (state: RootState) => state.transactions.displayCurrency;
export const selectCategoryFilter = (state: RootState) => state.transactions.categoryFilter;

/** Операции, отфильтрованные по категории (фильтр хранится в transactionsSlice). */
export const selectFilteredOperations = createSelector([selectOperations, selectCategoryFilter], (operations, filter) =>
  filter === 'all' ? operations : operations.filter(operation => operation.entries.some(entry => entry.categoryId === filter || entry.parentCategoryId === filter)));

/** Капитал (средства минус кредиты) в выбранной валюте. Значения в минимальных единицах (тиын / цент). */
export const selectCapitalInDisplayCurrency = createSelector([selectAccounts, selectRates, selectDisplayCurrency], (accounts, rates, currency) => {
  const {assets, debt, capital} = balances(accounts);
  return {currency, assets: fromKzt(assets, currency, rates), debt: fromKzt(debt, currency, rates), capital: fromKzt(capital, currency, rates)};
});

/** Доходы и расходы за период в выбранной валюте. */
export const selectFlowsInDisplayCurrency = (state: RootState, range: DateRange) => {
  const operations = selectOperations(state);
  const rates = selectRates(state);
  const currency = selectDisplayCurrency(state);
  return {
    currency,
    income: fromKzt(flowTotal(operations, 'income', range), currency, rates),
    expense: fromKzt(flowTotal(operations, 'expense', range), currency, rates),
  };
};
