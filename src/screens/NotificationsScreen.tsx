import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {Debt} from '../types';
import {useFinance} from '../store/useFinance';
import {usePreferences} from '../store/preferences';
import {debtAttention, debtRemaining} from '../services/debts';
import {money} from '../utils/money';
import {EmptyState, Page} from '../components/common';
import {IconTile, SectionHeader} from '../components/kit';
import {dayCount, daysBetween, longDate} from '../components/debtUi';
import {colors, fontFamily, ui} from '../theme/theme';

export interface AppNotification {
  key: string;
  debt: Debt;
  kind: 'today' | 'overdue';
}

/** Уведомления панели: только события разделов (сейчас — сроки долгов). */
export function debtNotifications(debts: Debt[], today: string): AppNotification[] {
  return debts.flatMap(debt => {
    const kind = debtAttention(debt, today);
    return kind ? [{key: `${debt.id}:${debt.dueDate}`, debt, kind}] : [];
  }).sort((a, b) => (a.debt.dueDate ?? '').localeCompare(b.debt.dueDate ?? ''));
}

/** Число непрочитанных для бейджа на колокольчике. */
export function useUnreadNotifications(): number {
  const {debts, today} = useFinance();
  const {preferences} = usePreferences();
  if (!preferences.debtsEnabled) { return 0; }
  return debtNotifications(debts, today).filter(item => !preferences.seenNotifications.includes(item.key)).length;
}

export function NotificationsScreen({navigation}: NativeStackScreenProps<RootStackParamList, 'Notifications'>) {
  const {debts, today} = useFinance();
  const {preferences, update} = usePreferences();
  const items = preferences.debtsEnabled ? debtNotifications(debts, today) : [];
  const unread = items.filter(item => !preferences.seenNotifications.includes(item.key));
  const read = items.filter(item => preferences.seenNotifications.includes(item.key));
  const markSeen = (keys: string[]) => update({seenNotifications: [...new Set([...preferences.seenNotifications, ...keys])].slice(-200)});
  const open = (item: AppNotification) => { markSeen([item.key]); navigation.navigate('DebtReturn', {id: item.debt.id}); };

  const row = (item: AppNotification, fresh: boolean) => {
    const owed = item.debt.direction === 'owed';
    const sum = money(debtRemaining(item.debt));
    const late = item.kind === 'overdue' && item.debt.dueDate ? daysBetween(item.debt.dueDate, today) : 0;
    const title = owed
      ? (item.kind === 'today' ? `Сегодня ${item.debt.person} должен вернуть ${sum}` : `${item.debt.person} должен был вернуть ${sum}`)
      : (item.kind === 'today' ? `Сегодня вернуть ${sum} · ${item.debt.person}` : `Пора вернуть ${sum} · ${item.debt.person}`);
    const sub = item.kind === 'today' ? `Срок — ${longDate(item.debt.dueDate!, today)}` : `Просрочено на ${dayCount(late)} · срок был ${longDate(item.debt.dueDate!, today)}`;
    const tone = owed ? colors.green : colors.red;
    return <Pressable key={item.key} accessibilityRole="button" accessibilityLabel={title} onPress={() => open(item)} style={styles.row}>
      <IconTile icon={owed ? 'arrow-bottom-left' : 'arrow-top-right'} color={fresh ? tone : '#64748B'}/>
      <View style={ui.grow}>
        <View style={styles.meta}>
          <Text style={[styles.tag, {color: tone, backgroundColor: owed ? colors.greenSoft : colors.redSoft}]}>Долги · {owed ? 'Мне должны' : 'Я должен'}</Text>
          {fresh && <View style={styles.dot}/>}
        </View>
        <Text style={[styles.title, !fresh && {color: colors.secondary, fontWeight: '500'}]}>{title}</Text>
        <Text style={ui.itemSub}>{sub}</Text>
        <View style={styles.action}><Text style={ui.link}>{owed ? 'Записать возврат' : 'Отдать долг'}</Text><Icon source="chevron-right" size={16} color={colors.primary}/></View>
      </View>
    </Pressable>;
  };
  const group = (list: AppNotification[], fresh: boolean) => <View style={ui.group}>{list.map((item, index) => <View key={item.key}>{index > 0 && <View style={ui.itemDivider}/>}{row(item, fresh)}</View>)}</View>;

  return <Page>
    {!items.length && <EmptyState icon="bell-outline" title="Уведомлений нет" detail={preferences.debtsEnabled ? 'Здесь появятся долги, у которых наступил срок возврата.' : 'Включите раздел «Долги» в настройках, чтобы видеть здесь сроки возврата.'}/>}
    {!!unread.length && <><SectionHeader label="Новые" action="Прочитать все" onAction={() => markSeen(unread.map(item => item.key))}/>{group(unread, true)}</>}
    {!!read.length && <><SectionHeader label="Просмотренные"/>{group(read, false)}</>}
    <Text style={ui.note}>Здесь только события разделов: сроки долгов. Ежедневные напоминания «не забыли записать расходы?» приходят только пушем и сюда не попадают.</Text>
  </Page>;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingHorizontal: 13, paddingVertical: 12},
  meta: {flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3},
  tag: {fontFamily, fontSize: 10, lineHeight: 14, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden'},
  dot: {width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary, marginLeft: 'auto'},
  title: {fontFamily, fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.text},
  action: {flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 7},
});
