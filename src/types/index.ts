export type Flow = 'income' | 'expense';
export type AccountKind = 'bank' | 'deposit' | 'credit';
export type PeriodKind = 'custom' | 'week' | 'month' | 'quarter' | 'year' | 'all';
export type OperationKind = Flow | 'transfer' | 'repayment' | 'opening' | 'debt';
export type EntryKind = Flow | 'transfer-in' | 'transfer-out' | 'fee' | 'repayment' | 'debt-reduction' | 'opening' | 'debt-in' | 'debt-out';
/** owed — мне должны, owe — я должен. */
export type DebtDirection = 'owed' | 'owe';
/** lend — дал в долг, borrow — взял в долг, repaid — мне вернули, repay — я вернул. */
export type DebtAction = 'lend' | 'borrow' | 'repaid' | 'repay';

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  balance: number;
  openingBalance: number;
  fee: number;
  monthlyPayment: number;
  paymentDay: number;
  paymentAccountId: string | null;
  linkedCreditIds: string[];
  lastOperationId: string;
  active: boolean;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  flow: Flow;
  color: string;
  limit: number | null;
  system: boolean;
  active: boolean;
  order: number;
  parentId?: string | null;
  childIds?: string[];
}

export interface Obligation {
  id: string;
  name: string;
  description: string;
  flow: Flow;
  amount: number;
  categoryId: string;
  active: boolean;
  createdAt: number;
}

export interface Completion {
  id: string;
  obligationId: string;
  month: string;
  operationId: string;
}

export interface Entry {
  id: string;
  accountId: string;
  accountName: string;
  kind: EntryKind;
  amount: number;
  categoryId: string | null;
  categoryName: string;
  parentCategoryId?: string | null;
  parentCategoryName?: string;
  obligationName: string;
}

export interface CategoryScope {
  id: string;
  name: string;
  parentId: string | null;
  parentName: string;
  branch: boolean;
}

export interface Operation {
  id: string;
  kind: OperationKind;
  date: string;
  createdAt: number;
  comment: string;
  amount: number;
  fee: number;
  obligationId: string | null;
  entries: Entry[];
  /** Только у операций долга: деньги двигаются по счёту, но это не доход и не расход. */
  debtId?: string;
  debtPerson?: string;
  debtAction?: DebtAction;
}

export interface Debt {
  id: string;
  direction: DebtDirection;
  person: string;
  amount: number;
  returned: number;
  accountId: string;
  accountName: string;
  dueDate: string | null;
  comment: string;
  closed: boolean;
  active: boolean;
  lastOperationId: string;
  createdAt: number;
}

export interface Settings {
  defaultAccountId: string | null;
  nextCreditNumber: number;
}

export interface DateRange {
  kind: PeriodKind;
  start: string;
  end: string;
}

export interface OperationInput {
  id: string;
  kind: Flow | 'transfer' | 'repayment';
  amount: number;
  date: string;
  accountId: string;
  targetId: string | null;
  categoryId: string | null;
  obligationId: string | null;
  comment: string;
}

export interface AccountInput {
  id: string;
  kind: AccountKind;
  name: string;
  openingBalance: number;
  fee: number;
  monthlyPayment: number;
  paymentDay: number;
  paymentAccountId: string | null;
}

// ---------- SmartBudget: дополнения по ТЗ ----------

/** Валюты пересчёта. Учёт в базе ведётся в тенге (тиынах), как в Shygyndar. */
export type Currency = 'KZT' | 'USD' | 'EUR';

/** Курсы относительно тенге: сколько единиц валюты за 1 ₸ (KZT = 1). */
export type Rates = Record<Currency, number>;

export type LoadStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/** Режим работы: вход через Google (Firestore) или демо-режим (AsyncStorage). */
export type AppMode = 'none' | 'demo' | 'firebase';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  demo: boolean;
}

/** Ответ ExchangeRate API: GET https://open.er-api.com/v6/latest/KZT */
export interface ExchangeRateApiResponse {
  result: 'success' | 'error';
  base_code: string;
  time_last_update_unix: number;
  rates: Record<string, number>;
  'error-type'?: string;
}
