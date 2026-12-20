import {database, runTransaction, userDocument} from './backend';
import {assertMoney, money} from '../utils/money';
import {assertDate, dateKey, fromDateKey} from '../utils/dates';
import type {Account, Debt, DebtAction, DebtDirection, Entry, Operation} from '../types';

/**
 * Долги. Выдача и возврат долга двигают деньги по выбранному счёту, как перевод между своими счетами:
 * операция типа «debt» не считается ни доходом, ни расходом (см. isFlow в statistics.ts).
 */
export interface DebtInput {
  id: string;
  direction: DebtDirection;
  person: string;
  amount: number;
  accountId: string;
  dueDate: string | null;
  comment: string;
}

function personValue(value: string): string {
  const person = value.trim();
  if (!person || person.length > 80) { throw new Error('Введите имя длиной от 1 до 80 символов.'); }
  return person;
}

function usableAccount(value: unknown): Account {
  const account = value as Account | undefined;
  if (!account?.active) { throw new Error('Счёт удалён или недоступен. Выберите другой счёт.'); }
  if (account.kind === 'credit') { throw new Error('Для долга выберите банковский счёт или депозит.'); }
  return account;
}

/** Срок возврата может быть в будущем, поэтому проверяем только формат и реальность даты. */
function checkDue(dueDate: string | null) {
  if (dueDate === null) { return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || dateKey(fromDateKey(dueDate)) !== dueDate || dueDate < '1900-01-01' || dueDate > '2199-12-31') {
    throw new Error('Укажите корректную дату возврата.');
  }
}

/** Операция по счёту для долга: одна строка, без категории. */
function debtOperation(operationId: string, debt: Pick<Debt, 'id' | 'person'>, account: Account, action: DebtAction, amount: number, date: string, comment: string): Operation {
  const kind: Entry['kind'] = action === 'lend' || action === 'repay' ? 'debt-out' : 'debt-in';
  return {
    id: operationId,
    kind: 'debt',
    date,
    createdAt: Date.now(),
    comment: comment.trim(),
    amount,
    fee: 0,
    obligationId: null,
    entries: [{id: `${operationId}-0`, accountId: account.id, accountName: account.name, kind, amount, categoryId: null, categoryName: '', obligationName: ''}],
    debtId: debt.id,
    debtPerson: debt.person,
    debtAction: action,
  };
}

function nextBalance(account: Account, action: DebtAction, amount: number): number {
  const out = action === 'lend' || action === 'repay';
  if (out && account.balance < amount) {
    throw new Error(`Недостаточно средств на счёте «${account.name}». Доступно ${money(account.balance)}, требуется ${money(amount)}.`);
  }
  const balance = account.balance + (out ? -amount : amount);
  assertMoney(balance, true);
  return balance;
}

/** Записывает долг и сразу проводит деньги по счёту. */
export async function createDebt(uid: string, input: DebtInput, operationId: string): Promise<void> {
  assertMoney(input.amount);
  checkDue(input.dueDate);
  if (input.comment.length > 300) { throw new Error('Комментарий не должен превышать 300 символов.'); }
  if (!input.accountId) { throw new Error('Выберите счёт.'); }
  const person = personValue(input.person);
  const debtRef = userDocument(uid, 'debts', input.id);
  const accountRef = userDocument(uid, 'accounts', input.accountId);
  const operationRef = userDocument(uid, 'operations', operationId);
  await runTransaction(database(), async transaction => {
    const [debtSnapshot, accountSnapshot] = await Promise.all([transaction.get(debtRef), transaction.get(accountRef)]);
    if (debtSnapshot.exists()) { return; }
    const account = usableAccount(accountSnapshot.data());
    const action: DebtAction = input.direction === 'owed' ? 'lend' : 'borrow';
    const balance = nextBalance(account, action, input.amount);
    const debt: Debt = {
      id: input.id, direction: input.direction, person, amount: input.amount, returned: 0,
      accountId: account.id, accountName: account.name, dueDate: input.dueDate, comment: input.comment.trim(),
      closed: false, active: true, lastOperationId: operationId, createdAt: Date.now(),
    };
    transaction.update(accountRef, {balance, lastOperationId: operationId});
    transaction.set(operationRef, debtOperation(operationId, debt, account, action, input.amount, dateKey(), input.comment));
    transaction.set(debtRef, debt);
  });
}

/** Возврат долга (полный или частичный): деньги приходят на счёт или уходят с него. */
export async function returnDebt(uid: string, debtId: string, amount: number, accountId: string, operationId: string, date = dateKey()): Promise<void> {
  assertMoney(amount);
  assertDate(date);
  if (!accountId) { throw new Error('Выберите счёт.'); }
  const debtRef = userDocument(uid, 'debts', debtId);
  const accountRef = userDocument(uid, 'accounts', accountId);
  const operationRef = userDocument(uid, 'operations', operationId);
  await runTransaction(database(), async transaction => {
    const [operationSnapshot, debtSnapshot, accountSnapshot] = await Promise.all([transaction.get(operationRef), transaction.get(debtRef), transaction.get(accountRef)]);
    if (operationSnapshot.exists()) { return; }
    const debt = debtSnapshot.data() as Debt | undefined;
    if (!debt?.active || debt.closed) { throw new Error('Этот долг уже закрыт или удалён.'); }
    const remaining = debt.amount - debt.returned;
    if (amount > remaining) { throw new Error(`Сумма больше остатка долга: ${money(remaining)}.`); }
    const account = usableAccount(accountSnapshot.data());
    const action: DebtAction = debt.direction === 'owed' ? 'repaid' : 'repay';
    const balance = nextBalance(account, action, amount);
    const returned = debt.returned + amount;
    transaction.update(accountRef, {balance, lastOperationId: operationId});
    transaction.set(operationRef, debtOperation(operationId, debt, account, action, amount, date, ''));
    transaction.update(debtRef, {returned, closed: returned === debt.amount, lastOperationId: operationId});
  });
}

/** Имя, срок и комментарий можно менять; сумма и счёт уже проведены по балансу. */
export async function updateDebt(uid: string, id: string, input: Pick<DebtInput, 'person' | 'dueDate' | 'comment'>): Promise<void> {
  checkDue(input.dueDate);
  if (input.comment.length > 300) { throw new Error('Комментарий не должен превышать 300 символов.'); }
  const person = personValue(input.person);
  const debtRef = userDocument(uid, 'debts', id);
  await runTransaction(database(), async transaction => {
    const debt = (await transaction.get(debtRef)).data() as Debt | undefined;
    if (!debt?.active) { throw new Error('Долг удалён.'); }
    transaction.update(debtRef, {person, dueDate: input.dueDate, comment: input.comment.trim()});
  });
}

/** Убирает долг из списка. Записанные выдача и возвраты остаются в истории, балансы не меняются. */
export async function archiveDebt(uid: string, id: string): Promise<void> {
  const debtRef = userDocument(uid, 'debts', id);
  await runTransaction(database(), async transaction => {
    const debt = (await transaction.get(debtRef)).data() as Debt | undefined;
    if (!debt?.active) { return; }
    transaction.update(debtRef, {active: false});
  });
}

export const debtRemaining = (debt: Debt) => debt.amount - debt.returned;

/** Срок наступил (сегодня) или прошёл — для панели уведомлений и бейджа. */
export function debtAttention(debt: Debt, today: string): 'today' | 'overdue' | null {
  if (!debt.active || debt.closed || !debt.dueDate) { return null; }
  return debt.dueDate === today ? 'today' : debt.dueDate < today ? 'overdue' : null;
}

export const debtActionLabels: Record<DebtAction, string> = {lend: 'Дал в долг', borrow: 'Взял в долг', repaid: 'Вернули долг', repay: 'Вернул долг'};

/** Название строки истории для операции долга, например «Дал в долг · Ерлан». */
export function debtTitle(operation: Pick<Operation, 'debtAction' | 'debtPerson'>): string {
  return operation.debtAction ? `${debtActionLabels[operation.debtAction]} · ${operation.debtPerson ?? ''}` : '';
}
