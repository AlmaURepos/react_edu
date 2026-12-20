import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {Button} from '../components/controls';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {Category} from '../types';
import {useFinance} from '../store/useFinance';
import {categoryLimit, flowTotal} from '../utils/statistics';
import {period} from '../utils/dates';
import {money, moneyInput, parseMoney} from '../utils/money';
import {obligationCategory} from '../utils/constants';
import {saveLimit} from '../services/repository';
import {useAction} from '../utils/useAction';
import {ErrorNotice, MoneyField, Page, Sheet} from '../components/common';
import {IconTile} from '../components/kit';
import {colors, fontFamily, ui} from '../theme/theme';

export function LimitsScreen({navigation}: NativeStackScreenProps<RootStackParamList, 'Limits'>) {
  const {categories, operations, obligations, user, today} = useFinance();
  const [editing, setEditing] = useState<Category | null>(null);
  const [amount, setAmount] = useState('');
  const action = useAction();
  const now = new Date(`${today}T12:00:00`);
  const current = period('month', now);
  const previous = period('month', new Date(now.getFullYear(), now.getMonth() - 1, 1));
  return <Page>
    <Text style={ui.note}>Лимиты действуют каждый календарный месяц. Превышение подсвечивается, но не блокирует запись расхода.</Text>
    {categories.filter(category => category.active && category.flow === 'expense').sort((a, b) => a.order - b.order).map(category => {
      const limit = categoryLimit(category, obligations);
      const total = flowTotal(operations, 'expense', current, category.id);
      const auto = category.id === obligationCategory('expense');
      const exceeded = limit !== null && total > limit;
      const parentName = category.parentId ? categories.find(parent => parent.id === category.parentId)?.name ?? '' : '';
      const share = limit !== null && limit > 0 ? total / limit : total > 0 ? 1 : 0;
      const status = limit === null ? 'Лимит не установлен' : exceeded ? `Превышение на ${money(total - limit)}` : `Лимит ${money(limit)}`;
      return <View key={category.id} style={[ui.card, styles.card]}>
        <View style={styles.head}>
          <IconTile name={parentName || category.name}/>
          <View style={ui.grow}>
            <Text style={ui.itemTitle} numberOfLines={2}>{parentName ? `${parentName} → ` : ''}{category.name}</Text>
            <Text style={[ui.itemSub, exceeded && {color: colors.red}]}>{auto ? 'Рассчитан из обязательств' : status}</Text>
          </View>
          <Button mode="contained" compact buttonColor="#FFFFFF" textColor={colors.primary} onPress={() => {
            if (auto) { navigation.navigate('Obligations'); }
            else { action.clearError(); setEditing(category); setAmount(category.limit === null ? '' : moneyInput(category.limit)); }
          }}>{auto ? 'Обязательства' : limit === null ? 'Установить' : 'Изменить'}</Button>
        </View>
        {!!category.childIds?.length && <Text style={ui.note}>Расходы включают прямые записи и подкатегории по структуре на момент сохранения. Лимит родителя задаётся отдельно от лимитов подкатегорий.</Text>}
        {limit !== null && <>
          <View style={styles.amounts}>
            <Text style={styles.spent}>{money(total)}</Text>
            <Text style={ui.muted}>из {money(limit)} · {Math.round(share * 100)}%</Text>
          </View>
          <View style={styles.track}><View style={[styles.bar, {width: `${Math.min(share, 1) * 100}%`, backgroundColor: exceeded ? colors.red : colors.primary}]}/></View>
        </>}
        <View style={ui.between}>
          {limit === null ? <Text style={ui.muted}>Текущий месяц <Text style={styles.value}>{money(total)}</Text></Text> : <View/>}
          <Text style={ui.muted}>Прошлый месяц <Text style={styles.value}>{money(flowTotal(operations, 'expense', previous, category.id))}</Text></Text>
        </View>
      </View>;
    })}
    <Sheet title={editing?.name ?? 'Лимит'} visible={!!editing} onClose={() => { if (!action.busy) { setEditing(null); } }}>
      <MoneyField label="Ежемесячный лимит, ₸" value={amount} onChange={setAmount} disabled={action.busy}/>
      <ErrorNotice text={action.error}/>
      <Button mode="contained" disabled={action.busy} loading={action.busy} onPress={() => action.run(async () => { if (editing) { await saveLimit(user!.uid, editing.id, parseMoney(amount, true)); setEditing(null); } })}>Сохранить</Button>
      {editing?.limit !== null && <Button disabled={action.busy} onPress={() => action.run(async () => { if (editing) { await saveLimit(user!.uid, editing.id, null); setEditing(null); } })}>Убрать лимит</Button>}
    </Sheet>
  </Page>;
}

const styles = StyleSheet.create({
  card: {gap: 10},
  head: {flexDirection: 'row', alignItems: 'center', gap: 11},
  amounts: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8},
  spent: {fontFamily, fontSize: 17, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums']},
  track: {height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginTop: -4},
  bar: {height: '100%', borderRadius: 3},
  value: {color: colors.text, fontWeight: '600'},
});
