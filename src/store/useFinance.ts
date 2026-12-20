import {useCallback} from 'react';
import {useAppDispatch, useAppSelector} from './hooks';
import {retryRequested} from './financeSlice';
import type {Account, AppMode, AppUser, Category, Completion, Debt, Obligation, Operation, Settings} from '../types';

export interface FinanceView {
  mode: AppMode;
  user: AppUser | null;
  loading: boolean;
  error: string;
  /** Вход возможен всегда: в Expo Go — демо-режим, в сборке — ещё и Google. */
  configured: boolean;
  cached: boolean;
  accounts: Account[];
  categories: Category[];
  obligations: Obligation[];
  completions: Completion[];
  operations: Operation[];
  debts: Debt[];
  settings: Settings;
  today: string;
  retry: () => void;
}

/**
 * Тот же интерфейс, что был у useFinance() в Shygyndar, но данные берутся из Redux
 * (useSelector), поэтому экраны перенесены без переписывания.
 */
export function useFinance(): FinanceView {
  const dispatch = useAppDispatch();
  const mode = useAppSelector(state => state.finance.mode);
  const user = useAppSelector(state => state.finance.user);
  const authLoading = useAppSelector(state => state.finance.authLoading);
  const loading = useAppSelector(state => state.finance.loading);
  const error = useAppSelector(state => state.finance.error);
  const accounts = useAppSelector(state => state.finance.accounts);
  const categories = useAppSelector(state => state.finance.categories);
  const obligations = useAppSelector(state => state.finance.obligations);
  const completions = useAppSelector(state => state.finance.completions);
  const debts = useAppSelector(state => state.finance.debts);
  const settings = useAppSelector(state => state.finance.settings);
  const today = useAppSelector(state => state.finance.today);
  const operations = useAppSelector(state => state.transactions.items);
  const cached = useAppSelector(state => state.transactions.fromCache);
  const retry = useCallback(() => { dispatch(retryRequested()); }, [dispatch]);
  return {mode, user, loading: authLoading || loading, error, configured: true, cached, accounts, categories, obligations, completions, operations, debts, settings, today, retry};
}
