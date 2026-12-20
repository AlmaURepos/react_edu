import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import type {Account, AppMode, AppUser, Category, Completion, Debt, Obligation, Settings} from '../types';
import {dateKey} from '../utils/dates';

/** Справочники учёта: счета, категории, обязательства, долги, настройки и состояние входа. */
export interface FinanceState {
  mode: AppMode;
  /** true, пока не прочитан сохранённый режим и не проверен вход. */
  authLoading: boolean;
  user: AppUser | null;
  loading: boolean;
  error: string;
  accounts: Account[];
  categories: Category[];
  obligations: Obligation[];
  completions: Completion[];
  debts: Debt[];
  settings: Settings;
  today: string;
  /** Увеличивается кнопкой «Повторить», чтобы переподписаться на данные. */
  revision: number;
}

export type Collections = Pick<FinanceState, 'accounts' | 'categories' | 'obligations' | 'completions' | 'debts'>;

export const emptySettings: Settings = {defaultAccountId: null, nextCreditNumber: 1};

const initialState: FinanceState = {
  mode: 'none', authLoading: true, user: null, loading: false, error: '',
  accounts: [], categories: [], obligations: [], completions: [], debts: [],
  settings: emptySettings, today: dateKey(), revision: 0,
};

const financeSlice = createSlice({
  name: 'finance',
  initialState,
  reducers: {
    modeChanged(state, action: PayloadAction<AppMode>) {
      state.mode = action.payload;
      state.authLoading = action.payload !== 'none';
    },
    authResolved(state, action: PayloadAction<AppUser | null>) {
      const changed = state.user?.uid !== action.payload?.uid;
      state.user = action.payload;
      state.authLoading = false;
      if (changed) {
        state.accounts = []; state.categories = []; state.obligations = []; state.completions = []; state.debts = [];
        state.settings = emptySettings;
        state.error = '';
        state.loading = Boolean(action.payload);
      }
    },
    loadingStarted(state) { state.loading = true; state.error = ''; },
    loadingFinished(state) { state.loading = false; },
    loadFailed(state, action: PayloadAction<string>) { state.loading = false; state.error = action.payload; },
    collectionReceived(state, action: PayloadAction<{name: keyof Collections; docs: unknown[]}>) {
      // Документы приходят из Firestore или AsyncStorage уже в формате типов Shygyndar.
      (state as Record<keyof Collections, unknown[]>)[action.payload.name] = action.payload.docs;
    },
    settingsReceived(state, action: PayloadAction<Settings>) { state.settings = action.payload; },
    todayChanged(state, action: PayloadAction<string>) { state.today = action.payload; },
    retryRequested(state) { state.revision += 1; },
  },
});

export const {modeChanged, authResolved, loadingStarted, loadingFinished, loadFailed, collectionReceived, settingsReceived, todayChanged, retryRequested} = financeSlice.actions;
export default financeSlice.reducer;
