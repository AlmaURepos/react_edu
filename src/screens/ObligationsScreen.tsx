import React, {useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {Button, SegmentedButtons, TextInput} from '../components/controls';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {Flow, Obligation} from '../types';
import {useFinance} from '../store/useFinance';
import {newId} from '../services/backend';
import {archiveObligation, saveObligation} from '../services/repository';
import {money, moneyInput, parseMoney} from '../utils/money';
import {useAction} from '../utils/useAction';
import {AppHeader, EmptyState, ErrorNotice, MoneyField, Page, Sheet, Tabs} from '../components/common';
import {GradientCard, IconTile, SectionHeader} from '../components/kit';
import {colors, fontFamily, gradients, ui} from '../theme/theme';
import {financeIcon} from '../theme/presentation';
import {fromDateKey} from '../utils/dates';

export function ObligationsScreen({navigation}: NativeStackScreenProps<RootStackParamList, 'Obligations'>) {
  const {obligations, completions, user, today} = useFinance();
  const [flow, setFlow] = useState<Flow>('expense');
  const [formFlow, setFormFlow] = useState<Flow>('expense');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Obligation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const id = useRef('');
  const action = useAction();
  const month = today.slice(0, 7);
  const monthDate = fromDateKey(today);
  const monthName = monthDate.toLocaleDateString('ru-RU', {month: 'long'});
  const monthTitle = monthName.charAt(0).toUpperCase() + monthName.slice(1) + ' ' + monthDate.getFullYear();
  const items = obligations.filter(item => item.active && item.flow === flow).sort((a, b) => a.createdAt - b.createdAt);
  const done = (item: Obligation) => completions.some(completion => completion.month === month && completion.obligationId === item.id);
  const planned = items.reduce((sum, item) => sum + item.amount, 0);
  const remaining = items.filter(item => !done(item)).reduce((sum, item) => sum + item.amount, 0);
  const doneCount = items.filter(done).length;
  const begin = (item: Obligation | null) => {
    id.current = item?.id ?? newId(user!.uid); setEditing(item); setDeleting(false);
    setName(item?.name ?? ''); setDescription(item?.description ?? ''); setAmount(item ? moneyInput(item.amount) : '');
    setFormFlow(item?.flow ?? flow); action.clearError(); setOpen(true);
  };
  return <View style={ui.fill}>
    <AppHeader title="Обязательства" back addLabel="Добавить обязательство" onAdd={() => begin(null)}/>
    <Page>
      <Tabs segmented value={flow} onChange={setFlow} items={[{value: 'expense', label: 'Расходы'}, {value: 'income', label: 'Доходы'}]}/>
      <GradientCard colors={gradients.primary}>
        <View style={ui.between}><Text style={styles.onMuted}>{monthTitle}</Text><Text style={styles.onMuted}>{doneCount} из {items.length} выполнено</Text></View>
        <Text style={[styles.onMuted, {marginTop: 10}]}>На месяц</Text>
        <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{money(planned)}</Text>
        <View style={styles.track}><View style={[styles.bar, {width: `${planned > 0 ? (planned - remaining) / planned * 100 : 0}%`}]}/></View>
        <View style={ui.between}><Text style={styles.onMuted}>Осталось по плану</Text><Text style={styles.remaining}>{money(remaining)}</Text></View>
      </GradientCard>
      {!items.length && <EmptyState icon="calendar-check-outline" title="Нет обязательств" detail="Добавьте аренду, тариф или другой ежемесячный доход либо расход."/>}
      {!!items.length && <SectionHeader title="Этот месяц"/>}
      {!!items.length && <View style={ui.group}>{items.map((item, index) => {
        const completed = done(item);
        return <View key={item.id}>
          {index > 0 && <View style={ui.itemDivider}/>}
          <View style={styles.item}>
            <IconTile name={item.name} icon={financeIcon(item.name, 'calendar-check-outline')}/>
            <View style={ui.grow}>
              <View style={styles.line}>
                <Text style={[ui.itemTitle, ui.grow]} numberOfLines={2}>{item.name}</Text>
                <Text style={ui.itemAmount}>{money(item.amount)}</Text>
              </View>
              <Text style={ui.itemSub} numberOfLines={2}>{item.description ? item.description + ' · ' : ''}{month}</Text>
              <View style={styles.actions}>
                {completed
                  ? <View style={styles.done}><Icon source="check" size={13} color="#15803D"/><Text style={styles.doneText}>Выполнено</Text></View>
                  : <Button mode="outlined" compact onPress={() => navigation.navigate('Operation', {flow: item.flow, obligationId: item.id, categoryId: item.categoryId})}>{flow === 'expense' ? 'Оплатить' : 'Получить'}</Button>}
                <View style={ui.grow}/>
                <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={'Изменить ' + item.name} onPress={() => begin(item)}><Icon source="dots-vertical" size={20} color={colors.muted}/></Pressable>
              </View>
            </View>
          </View>
        </View>;
      })}</View>}
      <Text style={ui.note}>Каждое обязательство выполняется один раз в месяц. В следующем месяце оно снова доступно. Дата берётся из записанной операции.</Text>
    </Page>
    <Sheet title={deleting ? 'Удалить обязательство?' : editing ? 'Изменить обязательство' : 'Новое обязательство'} visible={open} onClose={() => { if (!action.busy) { setOpen(false); } }}>
      {deleting ? <Text style={[ui.label, {color: colors.secondary}]}>«{editing?.name}» больше не будет появляться в следующих месяцах. Сохранённые операции останутся в истории. Автоматический лимит будет пересчитан.</Text> : <>
        <TextInput mode="flat" label="Название подкатегории" placeholder="Например, аренда" value={name} onChangeText={setName} maxLength={80} disabled={action.busy} style={ui.field}/>
        <MoneyField value={amount} onChange={setAmount} disabled={action.busy}/>
        <TextInput mode="flat" label="Описание" value={description} onChangeText={setDescription} maxLength={300} disabled={action.busy} style={ui.field}/>
        <SegmentedButtons value={formFlow} onValueChange={value => setFormFlow(value as Flow)} buttons={[{value: 'expense', label: 'Расход', disabled: !!editing || action.busy}, {value: 'income', label: 'Доход', disabled: !!editing || action.busy}]}/>
      </>}
      <ErrorNotice text={action.error}/>
      <Button mode="contained" buttonColor={deleting ? colors.red : undefined} disabled={action.busy} loading={action.busy} onPress={() => action.run(async () => {
        if (deleting) { await archiveObligation(user!.uid, id.current); }
        else { await saveObligation(user!.uid, {id: id.current, name, description, flow: formFlow, amount: parseMoney(amount)}); }
        setOpen(false);
      })}>{deleting ? 'Удалить' : 'Сохранить'}</Button>
      {!!editing && !deleting && <Button textColor={colors.red} disabled={action.busy} onPress={() => { action.clearError(); setDeleting(true); }}>Удалить обязательство</Button>}
    </Sheet>
  </View>;
}

const styles = StyleSheet.create({
  onMuted: {fontFamily, fontSize: 11, color: 'rgba(255,255,255,0.78)'},
  total: {fontFamily, fontSize: 29, lineHeight: 36, fontWeight: '700', letterSpacing: -0.5, color: '#FFFFFF', fontVariant: ['tabular-nums']},
  track: {height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden', marginTop: 10, marginBottom: 8},
  bar: {height: '100%', borderRadius: 3, backgroundColor: colors.greenOnDark},
  remaining: {fontFamily, fontSize: 12, fontWeight: '600', color: '#FFFFFF', fontVariant: ['tabular-nums']},
  item: {flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingHorizontal: 13, paddingVertical: 11},
  line: {flexDirection: 'row', alignItems: 'center', gap: 8},
  actions: {flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8},
  done: {flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.greenSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5},
  doneText: {fontFamily, fontSize: 11, fontWeight: '600', color: '#15803D'},
});
