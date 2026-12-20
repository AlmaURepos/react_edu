import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {DateRange, Flow} from '../types';
import {useFinance} from '../store/useFinance';
import {dateKey, fromDateKey} from '../utils/dates';
import {flowTotal} from '../utils/statistics';
import {money} from '../utils/money';
import {AppHeader, Page, Sheet} from '../components/common';
import {Button} from '../components/controls';
import {CircleButton, Glass, GradientCard, IconTile, ListGroup, ListRow, SectionHeader} from '../components/kit';
import {chooseDate} from '../components/DateButton';
import {HistoryList} from '../components/HistoryList';
import {RatesCard} from '../components/RatesCard';
import {FadeIn} from '../components/FadeIn';
import {useUnreadNotifications} from './NotificationsScreen';
import {colors, fontFamily, gradients, ui} from '../theme/theme';

function operationCount(value: number): string {
  const last = value % 10;
  const teen = value % 100 >= 11 && value % 100 <= 14;
  return value + ' ' + (teen ? 'операций' : last === 1 ? 'операция' : last >= 2 && last <= 4 ? 'операции' : 'операций');
}

export function SummaryScreen() {
  const {operations, today} = useFinance();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const unread = useUnreadNotifications();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [menu, setMenu] = useState<Flow | 'add' | null>(null);
  const [count, setCount] = useState(40);
  const date = selectedDate ?? today;
  const range: DateRange = {kind: 'custom', start: date, end: date};
  const dailyOperations = operations.filter(operation => operation.date === date).sort((a, b) => b.createdAt - a.createdAt);
  const income = flowTotal(dailyOperations, 'income', range);
  const expense = flowTotal(dailyOperations, 'expense', range);
  const total = income - expense;
  const calendarDate = fromDateKey(date);
  const dayLabel = calendarDate.toLocaleDateString('ru-RU', {weekday: 'long', day: 'numeric', month: 'long', ...(date.slice(0, 4) !== today.slice(0, 4) ? {year: 'numeric' as const} : {})});
  const flowCount = (flow: Flow) => dailyOperations.filter(operation => operation.kind === flow).length;
  const selectDay = (next: string) => {
    if (next < '1900-01-01' || next > today) { return; }
    setSelectedDate(next === today ? null : next);
    setCount(40);
  };
  const changeDay = (offset: number) => {
    const next = fromDateKey(date);
    next.setDate(next.getDate() + offset);
    selectDay(dateKey(next));
  };
  const openHistory = (flow: Flow) => {
    setMenu(null);
    navigation.navigate('History', {flow, range});
  };
  const addOperation = (flow: Flow, transfer = false) => {
    setMenu(null);
    navigation.navigate('Operation', {flow, date, ...(transfer ? {kind: 'transfer' as const} : {})});
  };
  const flowBox = (flow: Flow, title: string, icon: string, value: number, color: string) => <Glass style={ui.grow}>
    <Pressable accessibilityRole="button" accessibilityLabel={title + ' за выбранный день'} onPress={() => openHistory(flow)}>
      <View style={styles.boxHead}>
        <Icon source={icon} size={13} color="rgba(255,255,255,0.75)"/><Text style={[styles.onCardMuted, ui.grow]}>{title}</Text>
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={'Действия: ' + title} onPress={() => setMenu(flow)}><Icon source="dots-vertical" size={17} color="rgba(255,255,255,0.85)"/></Pressable>
      </View>
      <Text style={[styles.boxValue, {color}]} numberOfLines={1} adjustsFontSizeToFit>{money(value)}</Text>
    </Pressable>
  </Glass>;

  return <View style={ui.fill}>
    <AppHeader title="Сводка" addLabel="Добавить операцию" onAdd={() => setMenu('add')} actions={<View>
      <CircleButton icon="bell-outline" accessibilityLabel={unread ? `Уведомления, новых: ${unread}` : 'Уведомления'} onPress={() => navigation.navigate('Notifications')}/>
      {unread > 0 && <View pointerEvents="none" style={styles.badge}><Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text></View>}
    </View>}/>
    <Page>
      <View style={styles.dateRow}>
        <CircleButton icon="chevron-left" disabled={date <= '1900-01-01'} accessibilityLabel="Предыдущий день" onPress={() => changeDay(-1)}/>
        <Pressable style={styles.dateLabel} accessibilityRole="button" accessibilityLabel="Выбрать дату сводки" onPress={() => chooseDate(date, selectDay, fromDateKey(today))}>
          <Icon source="calendar-blank-outline" color={colors.secondary} size={16}/>
          <Text style={styles.dayText} numberOfLines={1}>{dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1)}</Text>
        </Pressable>
        <CircleButton icon="chevron-right" disabled={date >= today} accessibilityLabel="Следующий день" onPress={() => changeDay(1)}/>
      </View>
      <FadeIn trigger={date}><GradientCard colors={gradients.primary}>
        <Text style={styles.onCardMuted}>Итог дня · {operationCount(dailyOperations.length)}</Text>
        <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{total < 0 ? '−' : total > 0 ? '+' : ''}{money(Math.abs(total))}</Text>
        <View style={styles.boxes}>
          {flowBox('income', 'Доходы', 'arrow-bottom-left', income, colors.greenOnDark)}
          {flowBox('expense', 'Расходы', 'arrow-top-right', expense, '#FFFFFF')}
        </View>
      </GradientCard></FadeIn>
      <RatesCard/>
      <SectionHeader title="Операции за день" action="Вся история" onAction={() => navigation.navigate('History')}/>
      <HistoryList operations={dailyOperations.slice(0, count)} showDate={false}/>
      {dailyOperations.length > count && <Button onPress={() => setCount(value => value + 40)}>Показать ещё</Button>}
    </Page>
    <Sheet title={menu === 'income' ? 'Доходы за день' : menu === 'expense' ? 'Расходы за день' : 'Добавить операцию'} visible={menu !== null} onClose={() => setMenu(null)}>
      {menu === 'add' ? <>
        <Text style={[ui.muted, styles.sheetSub]}>{dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1)}</Text>
        <View style={styles.addGrid}>
          {([['income', 'Доход', 'arrow-bottom-left', colors.green, false], ['expense', 'Расход', 'arrow-top-right', colors.primary, false], ['expense', 'Перевод между счетами', 'bank-transfer', '#475569', true]] as const).map(([flow, title, icon, color, transfer]) =>
            <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} onPress={() => addOperation(flow, transfer)} style={styles.addTile}>
              <View style={styles.addIcon}><Icon source={icon} size={20} color={color}/></View>
              <Text style={styles.addText}>{title}</Text>
            </Pressable>)}
        </View>
      </> : menu && <>
        <Text style={[ui.muted, styles.sheetSub]}>{money(menu === 'income' ? income : expense)} · {operationCount(flowCount(menu))}</Text>
        <ListGroup>
          <ListRow accessibilityLabel={menu === 'income' ? 'Добавить доход' : 'Добавить расход'} onPress={() => addOperation(menu)} left={<IconTile icon="plus" color={menu === 'income' ? colors.green : colors.primary}/>} title={menu === 'income' ? 'Добавить доход' : 'Добавить расход'} right={<Icon source="chevron-right" size={20} color={colors.faint}/>}/>
          <ListRow accessibilityLabel="История за выбранный день" onPress={() => openHistory(menu)} left={<IconTile icon="history" color="#475569"/>} title="История за выбранный день" right={<Icon source="chevron-right" size={20} color={colors.faint}/>}/>
        </ListGroup>
      </>}
    </Sheet>
  </View>;
}

const styles = StyleSheet.create({
  badge: {position: 'absolute', top: -3, right: -3, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.red, borderWidth: 2, borderColor: colors.background, alignItems: 'center', justifyContent: 'center'},
  badgeText: {fontFamily, fontSize: 9, lineHeight: 11, fontWeight: '700', color: '#FFFFFF'},
  dateRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  dateLabel: {flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 37},
  dayText: {fontFamily, fontSize: 13, fontWeight: '600', color: colors.text, flexShrink: 1},
  onCardMuted: {fontFamily, fontSize: 11, color: 'rgba(255,255,255,0.78)'},
  total: {fontFamily, fontSize: 31, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6, color: '#FFFFFF', fontVariant: ['tabular-nums'], marginTop: 4, marginBottom: 12},
  boxes: {flexDirection: 'row', gap: 7},
  boxHead: {flexDirection: 'row', alignItems: 'center', gap: 4},
  boxValue: {fontFamily, fontSize: 15, fontWeight: '700', marginTop: 3, fontVariant: ['tabular-nums']},
  sheetSub: {marginTop: -6, paddingHorizontal: 3},
  addGrid: {flexDirection: 'row', gap: 7},
  addTile: {flex: 1, minHeight: 96, borderRadius: 17, backgroundColor: colors.surface, padding: 11, justifyContent: 'space-between'},
  addIcon: {width: 35, height: 35, borderRadius: 11, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center'},
  addText: {fontFamily, fontSize: 12, lineHeight: 15, fontWeight: '600', color: colors.text, marginTop: 10},
});
