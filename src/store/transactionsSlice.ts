import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import type {Currency, Operation} from '../types';

/**
 * Транзакции (операции учёта): доходы, расходы, переводы, погашения, долги.
 * Здесь же фильтр по категории и валюта, в которой показываются итоги (пересчёт по курсу).
 */
export interface TransactionsState {
  items: Operation[];
  /** true, если Firestore показал данные из кэша (нет связи с сервером). */
  fromCache: boolean;
  /** id категории или 'all'. */
  categoryFilter: string;
  displayCurrency: Currency;
}

export const initialTransactionsState: TransactionsState = {items: [], fromCache: false, categoryFilter: 'all', displayCurrency: 'KZT'};

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState: initialTransactionsState,
  reducers: {
    transactionsReceived(state, action: PayloadAction<{items: Operation[]; fromCache: boolean}>) {
      state.items = action.payload.items;
      state.fromCache = action.payload.fromCache;
    },
    transactionsCleared(state) {
      state.items = [];
      state.fromCache = false;
    },
    categoryFilterChanged(state, action: PayloadAction<string>) {
      state.categoryFilter = action.payload;
    },
    displayCurrencyChanged(state, action: PayloadAction<Currency>) {
      state.displayCurrency = action.payload;
    },
  },
});

export const {transactionsReceived, transactionsCleared, categoryFilterChanged, displayCurrencyChanged} = transactionsSlice.actions;
export default transactionsSlice.reducer;
