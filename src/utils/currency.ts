import type {Currency, Rates} from '../types';

/**
 * Пересчёт валют. Все суммы — в минимальных единицах (тиын, цент), как в Shygyndar:
 * 100 = 1,00. Курсы заданы относительно тенге: rates.USD — сколько долларов за 1 ₸.
 */
export const CURRENCIES: Currency[] = ['KZT', 'USD', 'EUR'];
export const CURRENCY_SYMBOLS: Record<Currency, string> = {KZT: '₸', USD: '$', EUR: '€'};

function rateOf(currency: Currency, rates: Rates): number {
  const rate = rates[currency];
  if (!(rate > 0)) { throw new Error(`Нет курса для ${currency}. Обновите курсы.`); }
  return rate;
}

/** Сумма в валюте → тиыны (целое). */
export function toKzt(amount: number, currency: Currency, rates: Rates): number {
  if (currency === 'KZT') { return amount; }
  return Math.round(amount / rateOf(currency, rates));
}

/** Тиыны → сумма в валюте (целое, в центах). */
export function fromKzt(amount: number, currency: Currency, rates: Rates): number {
  if (currency === 'KZT') { return amount; }
  return Math.round(amount * rateOf(currency, rates));
}

export function convert(amount: number, from: Currency, to: Currency, rates: Rates): number {
  return from === to ? amount : fromKzt(toKzt(amount, from, rates), to, rates);
}

/** Сколько тенге стоит 1 единица валюты: 518,40. */
export function kztPerUnit(currency: Currency, rates: Rates): number {
  return currency === 'KZT' ? 1 : 1 / rateOf(currency, rates);
}

/** 123456 (минимальные единицы) → «1 234,56 $». */
export function formatCurrency(amount: number, currency: Currency): string {
  const value = (amount / 100).toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  return `${value} ${CURRENCY_SYMBOLS[currency]}`;
}
