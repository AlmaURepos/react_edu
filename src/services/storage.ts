import AsyncStorage from '@react-native-async-storage/async-storage';
import type {AppMode, Rates} from '../types';
import type {RatesResult} from './ratesApi';

/** Всё, что хранится только на телефоне (AsyncStorage) и не уходит в базу. */
export const STORAGE_KEYS = {
  mode: 'smartbudget/mode',
  rates: 'smartbudget/rates-cache',
  receipts: 'smartbudget/receipts',
  preferences: 'smartbudget/preferences',
  accent: 'smartbudget/accent',
} as const;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export async function readJson(key: string): Promise<unknown> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('AsyncStorage: не удалось сохранить', key, error);
  }
}

export async function loadMode(): Promise<AppMode> {
  const value = await readJson(STORAGE_KEYS.mode);
  return value === 'demo' || value === 'firebase' ? value : 'none';
}

export const saveMode = (mode: AppMode) => writeJson(STORAGE_KEYS.mode, mode);

function isRates(value: unknown): value is Rates {
  return isObject(value) && ['KZT', 'USD', 'EUR'].every(code => typeof value[code] === 'number');
}

export async function loadRatesCache(): Promise<RatesResult | null> {
  const value = await readJson(STORAGE_KEYS.rates);
  return isObject(value) && isRates(value.rates) && typeof value.updatedAt === 'number' ? {rates: value.rates, updatedAt: value.updatedAt} : null;
}

export const saveRatesCache = (value: RatesResult) => writeJson(STORAGE_KEYS.rates, value);
