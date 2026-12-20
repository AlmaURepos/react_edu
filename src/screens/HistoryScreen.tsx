import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Icon, Text} from 'react-native-paper';
import {Button, Chip} from '../components/controls';
import {useFinance} from '../store/useFinance';
import {exportHistory, type ExportFormat} from '../services/export';
import {inRange, isFlow, matchesCategory, matchesCategoryScope} from '../utils/statistics';
import {periodLabel} from '../utils/dates';
import type {Entry} from '../types';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import {useAction} from '../utils/useAction';
import {groupHistory, HistoryDay, type HistoryDayGroup, type HistoryItem} from '../components/HistoryList';
import {loadReceipts, type ReceiptMap} from '../services/receipts';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {loadRates} from '../store/ratesSlice';
import {EmptyState, ErrorNotice, Sheet} from '../components/common';
import {IconTile, ListGroup, ListRow} from '../components/kit';
import {colors, fontFamily, ui} from '../theme/theme';

const formats: {format: ExportFormat; title: string; subtitle: string; icon: string; color: string}[] = [
  {format: 'pdf', title: 'PDF', subtitle: 'Для печати и просмотра', icon: 'file-pdf-box', color: colors.red},
  {format: 'xlsx', title: 'Excel (.xlsx)', subtitle: 'Для таблиц и расчётов', icon: 'microsoft-excel', color: colors.green},
  {format: 'csv', title: 'CSV', subtitle: 'Для импорта в другие сервисы', icon: 'file-delimited-outline', color: '#475569'},
];

export function HistoryScreen({route}: NativeStackScreenProps<RootStackParamList, 'History'>) {
  const {operations, accounts, categories, user, retry} = useFinance();
  const dispatch = useAppDispatch();
  const refreshing = useAppSelector(state => state.rates.status === 'loading');
  const [receipts, setReceipts] = useState<ReceiptMap>({});
  const [receipt, setReceipt] = useState<HistoryItem | null>(null);
  useFocusEffect(useCallback(() => { loadReceipts().then(setReceipts).catch(() => undefined); }, []));
  const refresh = () => { retry(); void dispatch(loadRates()); loadReceipts().then(setReceipts).catch(() => undefined); };
  const {accountId, categoryId, categoryScope, flow, range} = route.params ?? {};
  const [allPlacements, setAllPlacements] = useState(false);
  const scoped = Boolean(accountId || categoryId || categoryScope || flow || range);
  const title = categoryScope ? (categoryScope.parentId ? `${categoryScope.parentName} → ` : '') + categoryScope.name : accountId ? accounts.find(account => account.id === accountId)?.name ?? 'История счёта' : categoryId ? categories.find(category => category.id === categoryId)?.name ?? 'История категории' : flow === 'income' ? 'Доходы' : flow === 'expense' ? 'Расходы' : '';
  const [filter, setFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [count, setCount] = useState(40);
  const [open, setOpen] = useState(false);
  const action = useAction();
  useEffect(() => { setFilter('all'); setCount(40); setAllPlacements(false); }, [accountId, categoryId, categoryScope, flow, range?.start, range?.end]);
  const matchesEntry = (entry: Entry) => (!accountId || entry.accountId === accountId)
    && (!categoryId || matchesCategory(entry, categoryId))
    && (!categoryScope || (allPlacements ? matchesCategory(entry, categoryScope.id) : matchesCategoryScope(entry, categoryScope)))
    && (!flow || isFlow(entry, flow))
    && (filter === 'income' || filter === 'expense' ? isFlow(entry, filter) : true);
  const selected = operations.filter(operation => (!range || inRange(operation, range))
    && (filter !== 'transfer' || ['transfer', 'repayment'].includes(operation.kind))
    && operation.entries.some(matchesEntry)).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const download = (format: ExportFormat) => action.run(async () => { await exportHistory(user!.uid, format); setOpen(false); });
  const days: HistoryDayGroup[] = groupHistory(selected.slice(0, count), matchesEntry);
  const header = <View style={ui.gap}>
    {!!title && <Text style={styles.title}>{title}</Text>}
    {!!categoryScope && <Button mode="outlined" compact onPress={() => { setAllPlacements(value => !value); setCount(40); }}>{allPlacements ? 'Только выбранная группа' : 'Вся история категории за период'}</Button>}
    {allPlacements && <Text style={ui.note}>Показаны все названия и положения этой категории за выбранный период. Каждая запись сохраняет свою исходную структуру.</Text>}
    <View style={ui.between}>
      <Text style={[ui.muted, ui.grow]}>{range ? periodLabel(range) : 'За всё время'}</Text>
      {!scoped && <Button mode="outlined" compact icon="export-variant" onPress={() => { action.clearError(); setOpen(true); }}>Экспорт</Button>}
    </View>
    {!categoryId && !flow && <View style={ui.wrap}>{([{id: 'all', title: 'Все'}, {id: 'expense', title: 'Расходы'}, {id: 'income', title: 'Доходы'}, {id: 'transfer', title: 'Переводы'}] as const).map(item => <Chip key={item.id} selected={filter === item.id} showSelectedCheck={false} onPress={() => { setFilter(item.id); setCount(40); }}>{item.title}</Chip>)}</View>}
  </View>;
  return <>
    <FlatList
      style={ui.fill}
      contentContainerStyle={ui.page}
      data={days}
      keyExtractor={day => day.date || 'all'}
      renderItem={({item}) => <HistoryDay day={item} receipts={receipts} onOpen={setReceipt}/>}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState icon="history" title="Операций пока нет" detail="За выбранный период нет подходящих записей."/>}
      ListFooterComponent={selected.length > count ? <Button onPress={() => setCount(value => value + 40)}>Показать ещё ({selected.length - count})</Button> : undefined}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} tintColor={colors.primary}/>}
      initialNumToRender={6}
      windowSize={7}
    />
    <Sheet visible={receipt !== null} onClose={() => setReceipt(null)} title="Фото чека">
      {receipt && <Image source={{uri: receipts[receipt.operation.id]}} style={styles.receipt} resizeMode="contain" accessibilityLabel="Фото чека"/>}
      {receipt && <Text style={ui.muted}>{receipt.operation.date} · {receipt.entry.accountName}{receipt.operation.comment ? ' · ' + receipt.operation.comment : ''}</Text>}
    </Sheet>
    <Sheet visible={open} onClose={() => { if (!action.busy) { setOpen(false); } }} title="Экспорт всей истории">
      <Text style={[ui.label, {color: colors.secondary}]}>В файл попадут все операции за всё время, включая переводы, комиссии, начальные остатки и историю удалённых счетов и категорий. Фильтр на экране не ограничивает экспорт. Для получения полной истории нужен интернет.</Text>
      <ErrorNotice text={action.error}/>
      <ListGroup>{formats.map(item => <ListRow key={item.format} accessibilityLabel={'Экспорт в ' + item.title} onPress={action.busy ? undefined : () => download(item.format)} left={<IconTile icon={item.icon} color={item.color}/>} title={item.title} subtitle={item.subtitle} right={<Icon source="export-variant" size={19} color={colors.faint}/>} style={action.busy ? styles.busy : undefined}/>)}</ListGroup>
      {action.busy && <View style={styles.progress}><ActivityIndicator color={colors.primary}/><Text style={ui.muted}>Подготовка файла…</Text></View>}
    </Sheet>
  </>;
}

const styles = StyleSheet.create({
  title: {fontFamily, fontSize: 18, fontWeight: '700', letterSpacing: -0.3, color: colors.text},
  busy: {opacity: 0.5},
  receipt: {width: '100%', height: 360, borderRadius: 16, backgroundColor: colors.surface},
  progress: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 6},
});
