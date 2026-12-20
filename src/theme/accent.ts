import {readJson, STORAGE_KEYS, writeJson} from '../services/storage';

/**
 * Цвет оформления приложения. Выбор хранится в AsyncStorage и применяется при запуске:
 * index.ts сначала вызывает loadAccent(), и только потом загружает интерфейс и тему.
 */
export type AccentName = 'blue' | 'orange' | 'green';

export interface Accent {
  name: AccentName;
  label: string;
  primary: string;
  primaryDark: string;
  pale: string;
  gradient: [string, string];
  capital: [string, string];
}

export const accents: Record<AccentName, Accent> = {
  blue: {name: 'blue', label: 'Синий', primary: '#2A56B5', primaryDark: '#1B3F8E', pale: '#EAF0FB', gradient: ['#3A6DD0', '#1B3F8E'], capital: ['#2E77A6', '#123F61']},
  orange: {name: 'orange', label: 'Оранжевый', primary: '#D9570B', primaryDark: '#9A3B05', pale: '#FDEEE3', gradient: ['#F2853A', '#B4470A'], capital: ['#C2410C', '#6F2A0E']},
  green: {name: 'green', label: 'Зелёный', primary: '#0F7A5A', primaryDark: '#0B5640', pale: '#E3F4EE', gradient: ['#18A27A', '#0B5640'], capital: ['#2E8C8A', '#14504F']},
};

export const accentOrder: AccentName[] = ['blue', 'orange', 'green'];

let active: AccentName = 'blue';

function parse(value: unknown): AccentName | null {
  return typeof value === 'string' && value in accents ? value as AccentName : null;
}

/** Цвет, с которым запущено приложение сейчас. */
export function activeAccent(): Accent { return accents[active]; }

/** Читает сохранённый выбор. Вызывается один раз при запуске, до загрузки темы. */
export async function loadAccent(): Promise<void> {
  active = await savedAccent();
}

/** Сохранённый выбор (может отличаться от текущего до перезапуска). */
export async function savedAccent(): Promise<AccentName> {
  return parse(await readJson(STORAGE_KEYS.accent)) ?? 'blue';
}

export async function saveAccent(name: AccentName): Promise<void> {
  await writeJson(STORAGE_KEYS.accent, name);
}
