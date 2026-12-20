import {createAccount, initializeUser, saveObligation, saveOperation} from './repository';
import {createDebt} from './debts';
import {database, newId} from './backend';
import {dateKey} from '../utils/dates';
import {obligationCategory} from '../utils/constants';

/**
 * Вымышленные данные для демо-режима. Записываются через те же функции репозитория,
 * что и обычные операции, поэтому проходят все проверки (баланс, комиссии, категории).
 */
export const DEMO_UID = 'demo';

const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return dateKey(date);
};

export async function seedDemoData(uid = DEMO_UID): Promise<boolean> {
  await initializeUser(uid);
  const accounts = await database().getCollection(`users/${uid}/accounts`);
  if (accounts.length) { return false; }

  const card = newId();
  const cash = newId();
  const savings = newId();
  const credit = newId();
  await createAccount(uid, {id: card, kind: 'bank', name: 'Основная карта', openingBalance: 25_000_000, fee: 15_000, monthlyPayment: 0, paymentDay: 1, paymentAccountId: null});
  await createAccount(uid, {id: cash, kind: 'bank', name: 'Наличные', openingBalance: 3_000_000, fee: 0, monthlyPayment: 0, paymentDay: 1, paymentAccountId: null});
  await createAccount(uid, {id: savings, kind: 'deposit', name: 'Накопления', openingBalance: 40_000_000, fee: 0, monthlyPayment: 0, paymentDay: 1, paymentAccountId: null});
  await createAccount(uid, {id: credit, kind: 'credit', name: '', openingBalance: 60_000_000, fee: 0, monthlyPayment: 5_000_000, paymentDay: 10, paymentAccountId: card});

  const op = (kind: 'income' | 'expense', amount: number, accountId: string, categoryId: string, days: number, comment = '') =>
    saveOperation(uid, {id: newId(), kind, amount, date: daysAgo(days), accountId, targetId: null, categoryId, obligationId: null, comment});

  await op('income', 32_000_000, card, 'income-0', 6, 'Зарплата за месяц');
  await op('expense', 1_245_000, card, 'expense-0', 5, 'Супермаркет');
  await op('expense', 320_000, cash, 'expense-2', 4, 'Такси');
  await op('expense', 450_000, card, 'expense-5', 3, 'Обед');
  await op('expense', 1_890_000, card, 'expense-6', 2, 'Кроссовки');
  await op('income', 1_500_000, savings, 'income-3', 1, 'Проценты');
  await op('expense', 280_000, cash, 'expense-5', 0, 'Кофе');
  await saveOperation(uid, {id: newId(), kind: 'transfer', amount: 2_000_000, date: daysAgo(1), accountId: card, targetId: cash, categoryId: null, obligationId: null, comment: 'Снятие наличных'});

  const internet = newId();
  await saveObligation(uid, {id: internet, name: 'Интернет', description: 'Каждый месяц', flow: 'expense', amount: 699_000});
  await saveOperation(uid, {id: newId(), kind: 'expense', amount: 699_000, date: daysAgo(2), accountId: card, targetId: null, categoryId: obligationCategory('expense'), obligationId: internet, comment: 'Каждый месяц'});

  await createDebt(uid, {id: newId(), direction: 'owed', person: 'Друг', amount: 1_000_000, accountId: card, dueDate: daysAgo(-7), comment: ''}, newId());
  return true;
}
