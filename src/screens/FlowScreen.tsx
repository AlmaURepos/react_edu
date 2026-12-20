import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {Button, Switch} from '../components/controls';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {DateRange, Flow} from '../types';
import {useFinance} from '../store/useFinance';
import {period, periodLabel} from '../utils/dates';
import {categoryGroups, categoryLimit, flowTotal, type CategoryGroup} from '../utils/statistics';
import {money} from '../utils/money';
import {FEE_CATEGORY} from '../utils/constants';
import {AppHeader, Page} from '../components/common';
import {IconTile} from '../components/kit';
import {PeriodFilter} from '../components/PeriodFilter';
import {colors, ui} from '../theme/theme';
import {financeTone} from '../theme/presentation';

export function FlowScreen({flow}: {flow: Flow}) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {categories, operations, obligations, today} = useFinance();
  const [range, setRange] = useState<DateRange>(() => period('month'));
  const [showLimit, setShowLimit] = useState(false);
  useEffect(() => { setRange(previous => previous.kind === 'custom' ? previous : period(previous.kind)); }, [today]);
  const groups = categoryGroups(operations, flow, range);
  const total = flowTotal(operations, flow, range);
  const title = flow === 'expense' ? 'Расходы' : 'Доходы';

  const addButton = (categoryId: string, name: string) => <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={`Добавить: ${name}`} onPress={() => navigation.navigate('Operation', {flow, categoryId})} style={styles.add}>
    <Icon source="plus" size={17} color={colors.primary}/>
  </Pressable>;

  const renderGroup = (group: CategoryGroup, child = false): React.ReactNode => {
    const category = categories.find(item => item.id === group.scope.id);
    const parent = categories.find(item => item.id === category?.parentId);
    const currentPlacement = category?.active && category.name === group.scope.name && (category.parentId ?? null) === group.scope.parentId && (parent?.name ?? '') === group.scope.parentName;
    const limit = category ? categoryLimit(category, obligations) : null;
    const current = flowTotal(operations, 'expense', period('month'), group.scope.id);
    const exceeded = limit !== null && current > limit;
    const limitInfo = flow === 'expense' && showLimit && currentPlacement;
    return <View key={group.key}>
      <View style={[styles.row, child && styles.childRow]}>
        {!child && <IconTile name={group.scope.name}/>}
        <Pressable style={ui.grow} accessibilityRole="button" accessibilityLabel={'История категории ' + group.scope.name} onPress={() => navigation.navigate('History', {categoryScope: group.scope, flow, range: {...range}})}>
          <View style={styles.line}>
            <View style={ui.grow}>
              <Text style={[ui.itemTitle, child && styles.childTitle]} numberOfLines={2}>{group.scope.name}</Text>
              {limitInfo && <Text style={[ui.itemSub, exceeded && {color: colors.red}]} numberOfLines={1}>{limit === null ? 'Без лимита' : `${exceeded ? 'Превышен' : 'Лимит'} · ${money(current)} / ${money(limit)}`}</Text>}
            </View>
            <Text style={[ui.itemAmount, child && styles.childAmount]}>{money(group.value)}</Text>
          </View>
          {limitInfo && limit !== null && <View style={styles.track}><View style={[styles.bar, {width: `${(limit > 0 ? Math.min(current / limit, 1) : current > 0 ? 1 : 0) * 100}%`, backgroundColor: exceeded ? colors.red : colors.primary}]}/></View>}
        </Pressable>
        {currentPlacement && category.id !== FEE_CATEGORY ? addButton(category.id, category.name) : <View style={styles.addSpace}/>}
      </View>
      {!!group.children.length && group.direct > 0 && <Pressable accessibilityRole="button" onPress={() => navigation.navigate('History', {categoryScope: {...group.scope, branch: false}, flow, range: {...range}})} style={[styles.row, styles.childRow]}>
        <Text style={[ui.itemTitle, styles.childTitle, ui.grow, {color: colors.secondary}]}>Без подкатегории</Text>
        <Text style={[ui.itemAmount, styles.childAmount, {color: colors.secondary}]}>{money(group.direct)}</Text>
        <View style={styles.addSpace}/>
      </Pressable>}
      {group.children.map(item => renderGroup(item, true))}
    </View>;
  };

  const shares = total > 0 ? groups.map(group => ({key: group.key, width: group.value / total * 100, color: financeTone(group.scope.name)})).filter(item => item.width > 0) : [];

  return <View style={ui.fill}>
    <AppHeader title={title} addLabel={flow === 'income' ? 'Добавить доход' : 'Добавить расход'} onAdd={() => navigation.navigate('Operation', {flow})}/>
    <Page>
      <PeriodFilter value={range} onChange={setRange} hideLabel/>
      <View>
        <Text style={ui.muted}>{title} · {periodLabel(range)}</Text>
        <Text style={ui.bigAmount} numberOfLines={1} adjustsFontSizeToFit>{money(total)}</Text>
      </View>
      {flow === 'income' && shares.length > 1 && <View style={styles.shares}>{shares.map(item => <View key={item.key} style={{width: `${item.width}%`, backgroundColor: item.color}}/>)}</View>}
      {flow === 'expense' && <View style={styles.limitRow}>
        <Text style={[ui.label, ui.grow, {fontWeight: '500'}]}>Показать лимиты</Text>
        <Switch accessibilityLabel="Показать лимиты расходов" value={showLimit} onValueChange={setShowLimit}/>
        <Button mode="outlined" compact onPress={() => navigation.navigate('Limits')}>Лимиты</Button>
      </View>}
      <View style={ui.group}>
        {!groups.length && <Text style={[ui.muted, styles.empty]}>За выбранный период операций нет.</Text>}
        {groups.map((group, index) => <React.Fragment key={group.key}>{index > 0 && <View style={ui.itemDivider}/>}{renderGroup(group)}</React.Fragment>)}
      </View>
      <Button onPress={() => navigation.navigate('Categories', {flow})}>Управлять категориями</Button>
    </Page>
  </View>;
}

export const IncomeScreen = () => <FlowScreen flow="income"/>;
export const ExpensesScreen = () => <FlowScreen flow="expense"/>;

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 9, minHeight: 51},
  childRow: {paddingLeft: 59, minHeight: 40, paddingVertical: 6},
  line: {flexDirection: 'row', alignItems: 'center', gap: 8},
  childTitle: {fontSize: 12, fontWeight: '400'},
  childAmount: {fontSize: 12, fontWeight: '500'},
  add: {width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3E5E9', alignItems: 'center', justifyContent: 'center'},
  addSpace: {width: 28},
  track: {height: 5, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginTop: 6},
  bar: {height: '100%', borderRadius: 3},
  shares: {flexDirection: 'row', height: 7, borderRadius: 4, overflow: 'hidden', gap: 2},
  limitRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  empty: {padding: 14},
});
