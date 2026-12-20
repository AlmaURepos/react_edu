import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import type {Debt, DebtDirection} from '../types';
import {fromDateKey} from '../utils/dates';
import {softTone} from '../theme/presentation';
import {fontFamily} from '../theme/theme';

export const debtGradients: Record<DebtDirection, [string, string]> = {owed: ['#16A36F', '#0A5A40'], owe: ['#C9443F', '#7A1F2B']};
export const debtTitles: Record<DebtDirection, string> = {owed: 'Мне должны', owe: 'Я должен'};

const avatarColors = ['#0891B2', '#7C5BC9', '#DB2777', '#CA8A04', '#0D9488', '#2563EB', '#EA580C'];

/** Круг с первой буквой имени; цвет стабилен для одного имени. */
export function DebtAvatar({name, size = 37, onCard = false}: {name: string; size?: number; onCard?: boolean}) {
  const hash = [...name].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) >>> 0, 7);
  const color = avatarColors[hash % avatarColors.length]!;
  return <View style={[styles.avatar, {width: size, height: size, borderRadius: size / 2, backgroundColor: onCard ? 'rgba(255,255,255,0.22)' : softTone(color)}]}>
    <Text style={[styles.letter, {fontSize: Math.round(size * 0.42), lineHeight: Math.round(size * 0.56), color: onCard ? '#FFFFFF' : color}]}>{name.trim().charAt(0).toUpperCase() || '?'}</Text>
  </View>;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((fromDateKey(to).getTime() - fromDateKey(from).getTime()) / 86_400_000);
}

function plural(value: number, one: string, few: string, many: string): string {
  const last = value % 10;
  const teen = value % 100 >= 11 && value % 100 <= 14;
  return `${value} ${teen ? many : last === 1 ? one : last >= 2 && last <= 4 ? few : many}`;
}

export const dayCount = (value: number) => plural(value, 'день', 'дня', 'дней');
export const debtCount = (value: number) => plural(value, 'открытый долг', 'открытых долга', 'открытых долгов');

export function longDate(value: string, today: string): string {
  return fromDateKey(value).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long', ...(value.slice(0, 4) !== today.slice(0, 4) ? {year: 'numeric' as const} : {})});
}

/** Строка о сроке: «Просрочено на 2 дня · до 15 декабря», «Сегодня», «До 20 декабря · через 3 дня», «Без срока». */
export function dueText(debt: Debt, today: string): {text: string; tone: 'late' | 'today' | 'normal'} {
  if (debt.closed) { return {text: 'Закрыт', tone: 'normal'}; }
  if (!debt.dueDate) { return {text: 'Без срока', tone: 'normal'}; }
  const days = daysBetween(today, debt.dueDate);
  if (days < 0) { return {text: `Просрочено на ${dayCount(-days)} · до ${longDate(debt.dueDate, today)}`, tone: 'late'}; }
  if (days === 0) { return {text: `Сегодня · ${longDate(debt.dueDate, today)}`, tone: 'today'}; }
  return {text: `До ${longDate(debt.dueDate, today)} · через ${dayCount(days)}`, tone: 'normal'};
}

/** Порядок в списке: просроченные, сегодняшние, по сроку, без срока. */
export function compareDebts(a: Debt, b: Debt): number {
  if (!!a.dueDate !== !!b.dueDate) { return a.dueDate ? -1 : 1; }
  return (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || a.createdAt - b.createdAt;
}

const styles = StyleSheet.create({
  avatar: {alignItems: 'center', justifyContent: 'center'},
  letter: {fontFamily, fontWeight: '700'},
});
