import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {Chip} from '../components/controls';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {DateRange, Flow} from '../types';
import {useFinance} from '../store/useFinance';
import {period, periodLabel} from '../utils/dates';
import {categoryGroups, scopeTotal, balances} from '../utils/statistics';
import {money} from '../utils/money';
import {financeTone, uniqueChartColors} from '../theme/presentation';
import {ChartLegend, CompareLegend, DonutChart, MonthlyChart, type ChartSlice} from '../components/Charts';
import {Card, Page, Tabs} from '../components/common';
import {CircleButton} from '../components/kit';
import {PeriodFilter} from '../components/PeriodFilter';
import {colors, fontFamily, ui} from '../theme/theme';

export function ChartsScreen({route}: NativeStackScreenProps<RootStackParamList, 'Charts'>) {
  const {categories, accounts, operations, today} = useFinance();
  const distribution = route.params.mode === 'distribution';
  const [tab, setTab] = useState<Flow | 'accounts'>('expense');
  const [range, setRange] = useState<DateRange>(() => period('month'));
  const [year, setYear] = useState(new Date().getFullYear());
  const [categoryId, setCategoryId] = useState<string | null>(null);
  useEffect(() => { setRange(previous => previous.kind === 'custom' ? previous : period(previous.kind)); }, [today]);
  const flow: Flow = tab === 'income' ? 'income' : 'expense';
  const sortRange = distribution ? range : period('year', new Date(year, 0, 1));
  const groups = categoryGroups(operations, flow, sortRange);
  // Цвета категорий берутся из той же палитры, что и иконки, и остаются уникальными на диаграмме.
  const categoryColors = uniqueChartColors([...categories].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)).map(category => ({id: category.id, color: financeTone(category.name, '')})));
  const accountColors = uniqueChartColors([...accounts].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)));
  const categoryItems = groups.flatMap(group => [group, ...group.children]);
  const selected = categoryItems.find(group => group.key === categoryId);
  const distributionGroup = groups.find(group => group.key === categoryId);
  const distributionSlices = distributionGroup
    ? [...distributionGroup.children.map(group => ({id: group.key, name: group.scope.name, value: group.value, color: categoryColors.get(group.scope.id)!})), ...(distributionGroup.direct ? [{id: distributionGroup.key, name: 'Без подкатегории', value: distributionGroup.direct, color: categoryColors.get(distributionGroup.scope.id)!}] : [])]
    : groups.map(group => ({id: group.key, name: group.scope.name, value: group.value, color: categoryColors.get(group.scope.id)!}));
  const slices: ChartSlice[] = (tab === 'accounts'
    ? accounts.filter(account => account.active && account.kind !== 'credit').map(account => ({id: account.id, name: account.name, value: account.balance, color: accountColors.get(account.id)!}))
    : distributionSlices)
    .sort((a, b) => b.value - a.value || a.id.localeCompare(b.id));
  const monthly = (kind: Flow, scoped = false) => Array.from({length: 12}, (_, month) => scopeTotal(operations, kind, period('month', new Date(year, month, 1)), scoped ? selected?.scope : undefined));
  const totals = balances(accounts);
  const lineValues = monthly(flow, true);
  const yearTotal = lineValues.reduce((sum, value) => sum + value, 0);

  return <Page>
    <Tabs segmented value={tab} onChange={value => { setTab(value); setCategoryId(null); }} items={distribution ? [{value: 'expense', label: 'Расходы'}, {value: 'income', label: 'Доходы'}, {value: 'accounts', label: 'Счета'}] : [{value: 'expense', label: 'Расходы'}, {value: 'income', label: 'Доходы'}]}/>
    {distribution ? <>
      {tab !== 'accounts' && <PeriodFilter value={range} onChange={setRange} hideLabel/>}
      <DonutChart items={slices} totalLabel={tab === 'accounts' ? 'Средства' : 'Итого'}/>
      {tab !== 'accounts' && <Text style={[ui.muted, styles.centered]}>{periodLabel(range)}{distributionGroup ? ' · ' + distributionGroup.scope.name : ' · все категории'}</Text>}
      {tab !== 'accounts' && groups.some(group => group.children.length) && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
        <Chip selected={!distributionGroup} showSelectedCheck={false} onPress={() => setCategoryId(null)}>Все категории</Chip>
        {groups.filter(group => group.children.length).map(group => <Chip key={group.key} selected={group.key === categoryId} showSelectedCheck={false} onPress={() => setCategoryId(group.key)}>{group.scope.name}</Chip>)}
      </ScrollView>}
      <Card style={styles.legend}><ChartLegend items={slices}/>{!slices.length && <Text style={[ui.muted, styles.empty]}>{tab === 'accounts' ? 'Добавьте счёт.' : 'За выбранный период операций нет.'}</Text>}</Card>
      {tab === 'accounts' && <Card>
        <Text style={ui.note}>На круговой диаграмме — соотношение средств на банковских счетах и депозитах. Кредитная задолженность учитывается отдельно.</Text>
        <View style={ui.between}><Text style={ui.label}>Задолженность</Text><Text style={[ui.itemAmount, {color: colors.red}]}>{money(totals.debt)}</Text></View>
        <View style={ui.between}><Text style={ui.label}>Капитал</Text><Text style={ui.itemAmount}>{totals.capital < 0 ? '−' : ''}{money(Math.abs(totals.capital))}</Text></View>
      </Card>}
    </> : <>
      <View style={styles.year}>
        <CircleButton icon="chevron-left" accessibilityLabel="Предыдущий год" disabled={year <= 1900} onPress={() => setYear(value => value - 1)}/>
        <Text style={styles.yearText}>{year}</Text>
        <CircleButton icon="chevron-right" accessibilityLabel="Следующий год" disabled={year >= 2199} onPress={() => setYear(value => value + 1)}/>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
        <Chip selected={!selected} showSelectedCheck={false} onPress={() => setCategoryId(null)}>Все</Chip>
        {categoryItems.map(group => <Chip key={group.key} selected={categoryId === group.key} showSelectedCheck={false} onPress={() => setCategoryId(group.key)}>{group.scope.parentId ? `${group.scope.parentName} → ` : ''}{group.scope.name}</Chip>)}
      </ScrollView>
      <Card>
        <View style={ui.between}><Text style={[ui.muted, ui.grow]} numberOfLines={1}>{selected ? (selected.scope.parentId ? `${selected.scope.parentName} → ` : '') + selected.scope.name : flow === 'income' ? 'Все доходы за год' : 'Все расходы за год'}</Text><Text style={ui.itemAmount}>{money(yearTotal)}</Text></View>
        <MonthlyChart values={lineValues} color={selected ? categoryColors.get(selected.scope.id) : flow === 'income' ? colors.green : colors.primary}/>
        <Text style={ui.note}>Суммы в тенге · к = тысячи, м = миллионы</Text>
      </Card>
      <Card>
        <View style={ui.between}><Text style={[ui.heading, styles.small]}>Доходы и расходы за год</Text><CompareLegend/></View>
        <MonthlyChart values={monthly('expense')} second={monthly('income')}/>
        <Text style={ui.note}>Сравнение всех категорий. Переводы и погашение основного долга в доходы и расходы не входят.</Text>
      </Card>
    </>}
  </Page>;
}

const styles = StyleSheet.create({
  centered: {textAlign: 'center', marginTop: -4},
  bleed: {marginHorizontal: -15},
  chips: {gap: 6, paddingHorizontal: 15},
  legend: {paddingVertical: 4},
  empty: {paddingVertical: 10},
  year: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16},
  yearText: {fontFamily, fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums']},
  small: {fontSize: 13},
});
