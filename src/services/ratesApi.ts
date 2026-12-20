import type {Currency, ExchangeRateApiResponse, Rates} from '../types';

/** Публичный ExchangeRate API, ключ не нужен. База — тенге. */
export const RATES_URL = 'https://open.er-api.com/v6/latest/KZT';
const TIMEOUT_MS = 10_000;
const REQUIRED: Currency[] = ['KZT', 'USD', 'EUR'];

export interface RatesResult {
  rates: Rates;
  /** Время обновления курсов на сервере, мс. */
  updatedAt: number;
}

function isApiResponse(value: unknown): value is ExchangeRateApiResponse {
  if (typeof value !== 'object' || value === null) { return false; }
  const candidate = value as Partial<ExchangeRateApiResponse>;
  return typeof candidate.result === 'string' && typeof candidate.rates === 'object' && candidate.rates !== null;
}

/** Загружает курсы KZT/USD/EUR. При любой ошибке бросает Error с понятным текстом. */
export async function fetchRates(fetcher: typeof fetch = fetch): Promise<RatesResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetcher(RATES_URL, {signal: controller.signal});
    if (!response.ok) { throw new Error(`Сервер курсов ответил ошибкой ${response.status}.`); }
    const json: unknown = await response.json();
    if (!isApiResponse(json) || json.result !== 'success') { throw new Error('Сервер курсов вернул некорректные данные.'); }
    const rates = {} as Rates;
    for (const code of REQUIRED) {
      const rate = json.rates[code];
      if (typeof rate !== 'number' || rate <= 0) { throw new Error(`В ответе нет курса ${code}.`); }
      rates[code] = rate;
    }
    return {rates, updatedAt: json.time_last_update_unix * 1000};
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') { throw new Error('Превышено время ожидания. Проверьте интернет.'); }
    if (error instanceof TypeError) { throw new Error('Нет подключения к интернету.'); }
    throw error instanceof Error ? error : new Error('Неизвестная ошибка сети.');
  } finally {
    clearTimeout(timer);
  }
}
