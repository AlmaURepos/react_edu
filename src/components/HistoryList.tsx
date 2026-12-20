import React from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import type {Entry, Operation} from '../types';
import {money} from '../utils/money';
import {dateKey, fromDateKey} from '../utils/dates';
import {EmptyState} from './common';
import {IconTile, ListGroup, ListRow} from './kit';
import {colors, ui} from '../theme/theme';
import {financeIcon} from '../theme/presentation';
import {categoryPathName} from '../utils/statistics';
import {debtTitle} from '../services/debts';

export const entryLabels: Record<Entry['kind'], string> = {
  income: 'Доход', expense: 'Расход', 'transfer-in': 'Перевод: зачисление', 'transfer-out': 'Перевод: списание',
  fee: 'Комиссия за переводы', repayment: 'Погашение кредита', 'debt-reduction': 'Уменьшение долга', opening: 'Начальный остаток / долг',
  'debt-in': 'Долг: деньги пришли', 'debt-out': 'Долг: деньги ушли',
};

const negativeKinds: Entry['kind'][] = ['expense', 'transfer-out', 'fee', 'repayment', 'debt-reduction', 'debt-out'];

function signed(entry: Entry): number {
  if (entry.kind === 'income' || entry.kind === 'transfer-in') { return entry.amount; }
  return negativeKinds.includes(entry.kind) ? -entry.amount : 0;
}

function dayLabel(date: string): string {
  const today = dateKey();
  const yesterday = fromDateKey(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const label = fromDateKey(date).toLocaleDateString('ru-RU', {weekday: 'short', day: 'numeric', month: 'long', ...(date.slice(0, 4) !== today.slice(0, 4) ? {year: 'numeric' as const} : {})});
  const text = label.charAt(0).toUpperCase() + label.slice(1);
  return date === today ? text + ' — Сегодня' : date === dateKey(yesterday) ? text + ' — Вчера' : text;
}

export type HistoryItem = {operation: Operation; entry: Entry};
export type HistoryDayGroup = {date: string; items: HistoryItem[]};

/** Группирует записи по дням (новые сверху). Нужна и списку на экране «История» (FlatList). */
export function groupHistory(operations: Operation[], entryFilter?: (entry: Entry) => boolean, showDate = true): HistoryDayGroup[] {
  const visible = [...operations].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .flatMap(operation => operation.entries.filter(entry => !entryFilter || entryFilter(entry)).map(entry => ({operation, entry})));
  if (!visible.length) { return []; }
  return showDate
    ? visible.reduce<HistoryDayGroup[]>((list, item) => {
        const last = list[list.length - 1];
        if (last && last.date === item.operation.date) { last.items.push(item); } else { list.push({date: item.operation.date, items: [item]}); }
        return list;
      }, [])
    : [{date: '', items: visible}];
}

/** Один день истории: заголовок с итогом и группа строк. receipts — операции с фото чека. */
export function HistoryDay({day, showDate = true, receipts, onOpen}: {day: HistoryDayGroup; showDate?: boolean; receipts?: Record<string, string>; onOpen?: (item: HistoryItem) => void}) {
  const total = day.items.reduce((sum, {entry}) => sum + signed(entry), 0);
  return <View style={{gap: 6}}>
    {showDate && <View style={ui.sectionRow}>
      <Text style={ui.sectionLabel}>{dayLabel(day.date)}</Text>
      {total !== 0 && <Text style={[ui.sectionLabel, {fontWeight: '600', color: total > 0 ? colors.green : colors.text, fontVariant: ['tabular-nums']}]}>{total > 0 ? '+' : '−'}{money(Math.abs(total))}</Text>}
    </View>}
    <ListGroup>{day.items.map(item => {
      const {operation, entry} = item;
      const value = signed(entry);
      const title = debtTitle(operation) || entry.obligationName || categoryPathName(entry) || entryLabels[entry.kind];
      const fallback = operation.debtAction ? 'handshake-outline' : entry.kind === 'opening' ? 'wallet-outline' : ['transfer-in', 'transfer-out'].includes(entry.kind) ? 'bank-transfer' : 'cash-multiple';
      const hasReceipt = Boolean(receipts?.[operation.id]);
      return <ListRow key={operation.id + ':' + entry.id}
        onPress={onOpen && hasReceipt ? () => onOpen(item) : undefined}
        accessibilityLabel={hasReceipt ? title + ', есть фото чека' : undefined}
        left={<IconTile name={title} icon={operation.debtAction ? fallback : financeIcon(title, fallback)} color={operation.debtAction ? (value > 0 ? colors.green : colors.red) : undefined}/>}
        title={title}
        subtitle={`${entry.accountName} · ${operation.debtAction ? 'Долг, не доход и не расход' : entryLabels[entry.kind]}${operation.comment ? ' · ' + operation.comment : ''}${hasReceipt ? ' · есть чек' : ''}`}
        value={`${value > 0 ? '+' : value < 0 ? '−' : ''}${money(entry.amount)}`}
        valueColor={value > 0 ? colors.green : value < 0 ? colors.text : colors.secondary}/>;
    })}</ListGroup>
  </View>;
}

export function HistoryList({operations, entryFilter, showDate = true}: {operations: Operation[]; entryFilter?: (entry: Entry) => boolean; showDate?: boolean}) {
  const days = groupHistory(operations, entryFilter, showDate);
  if (!days.length) { return <EmptyState icon="history" title="Операций пока нет" detail="За выбранный период нет подходящих записей."/>; }
  return <View style={ui.gap}>{days.map(day => <HistoryDay key={day.date || 'all'} day={day} showDate={showDate}/>)}</View>;
}
