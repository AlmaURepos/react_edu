import {convert, formatCurrency, fromKzt, kztPerUnit, toKzt} from '../src/utils/currency';
import type {Rates} from '../src/types';

// 1 USD = 500 ₸, 1 EUR = 550 ₸ (курсы относительно тенге). Суммы — в минимальных единицах.
const rates: Rates = {KZT: 1, USD: 1 / 500, EUR: 1 / 550};

describe('конвертация валют', () => {
  it('переводит доллары в тенге', () => {
    expect(toKzt(1_000, 'USD', rates)).toBe(500_000); // 10,00 $ → 5 000,00 ₸
  });

  it('переводит тенге в евро', () => {
    expect(fromKzt(110_000, 'EUR', rates)).toBe(200); // 1 100 ₸ → 2,00 €
  });

  it('пересчитывает доллары в евро через тенге', () => {
    expect(convert(1_100, 'USD', 'EUR', rates)).toBe(1_000); // 11 $ → 10 €
  });

  it('не меняет сумму в той же валюте', () => {
    expect(convert(12_345, 'KZT', 'KZT', rates)).toBe(12_345);
  });

  it('показывает курс за единицу и бросает ошибку без курса', () => {
    expect(kztPerUnit('USD', rates)).toBeCloseTo(500);
    expect(() => toKzt(100, 'USD', {...rates, USD: 0})).toThrow();
  });

  it('форматирует сумму с символом валюты', () => {
    expect(formatCurrency(123_456, 'USD').replace(/\s/g, ' ')).toBe('1 234,56 $');
  });
});
