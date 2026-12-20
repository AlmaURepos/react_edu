import React, {useRef, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {DebtDirection} from '../types';
import {useFinance} from '../store/useFinance';
import {newId} from '../services/backend';
import {createDebt, updateDebt} from '../services/debts';
import {dateKey, fromDateKey} from '../utils/dates';
import {money, parseMoney} from '../utils/money';
import {useAction} from '../utils/useAction';
import {Button, Chip, TextInput} from '../components/controls';
import {ErrorNotice, Page} from '../components/common';
import {CircleButton, GradientCard, IconTile} from '../components/kit';
import {AccountChip} from '../components/AccountPicker';
import {chooseDateAnyTime} from '../components/DateButton';
import {NumPad, formatAmount, typeAmount} from '../components/NumPad';
import {DebtAvatar, debtGradients, debtTitles, longDate} from '../components/debtUi';
import {colors, fontFamily, ui} from '../theme/theme';

function addDays(date: string, days: number): string {
  const value = fromDateKey(date);
  value.setDate(value.getDate() + days);
  return dateKey(value);
}

function addMonth(date: string): string {
  const value = fromDateKey(date);
  value.setMonth(value.getMonth() + 1);
  return dateKey(value);
}

/** Выбор срока: без срока, через неделю, через месяц или конкретная дата. */
function DuePicker({value, onChange, today, disabled}: {value: string | null; onChange: (value: string | null) => void; today: string; disabled?: boolean}) {
  const week = addDays(today, 7);
  const month = addMonth(today);
  const custom = value !== null && value !== week && value !== month;
  return <View style={ui.wrap}>
    <Chip selected={value === null} showSelectedCheck={false} disabled={disabled} onPress={() => onChange(null)}>Без срока</Chip>
    <Chip selected={value === week} showSelectedCheck={false} disabled={disabled} onPress={() => onChange(week)}>Через неделю · {longDate(week, today)}</Chip>
    <Chip selected={value === month} showSelectedCheck={false} disabled={disabled} onPress={() => onChange(month)}>Через месяц · {longDate(month, today)}</Chip>
    <Chip selected={custom} showSelectedCheck={false} icon="calendar-blank-outline" disabled={disabled} onPress={() => chooseDateAnyTime(value ?? today, onChange, fromDateKey(today))}>{custom && value ? longDate(value, today) : 'Выбрать дату'}</Chip>
  </View>;
}

export function DebtFormScreen(props: NativeStackScreenProps<RootStackParamList, 'DebtForm'>) {
  return props.route.params?.id ? <DebtEdit {...props} id={props.route.params.id}/> : <DebtWizard {...props}/>;
}

/** Изменение уже записанного долга: имя, срок и комментарий. Сумма и счёт уже проведены по балансу. */
function DebtEdit({navigation, id}: NativeStackScreenProps<RootStackParamList, 'DebtForm'> & {id: string}) {
  const {debts, user, today} = useFinance();
  const debt = debts.find(item => item.id === id);
  const [person, setPerson] = useState(debt?.person ?? '');
  const [dueDate, setDueDate] = useState<string | null>(debt?.dueDate ?? null);
  const [comment, setComment] = useState(debt?.comment ?? '');
  const action = useAction();
  if (!debt) { return <Page><Text style={ui.muted}>Долг не найден.</Text></Page>; }
  return <Page>
    <TextInput mode="flat" label="Имя" value={person} onChangeText={setPerson} maxLength={80} disabled={action.busy} style={ui.field}/>
    <Text style={ui.sectionLabel}>Вернуть до</Text>
    <DuePicker value={dueDate} onChange={setDueDate} today={today} disabled={action.busy}/>
    <TextInput mode="flat" label="Комментарий" value={comment} onChangeText={setComment} maxLength={300} disabled={action.busy} style={ui.field}/>
    <Text style={ui.note}>Сумму и счёт изменить нельзя: они уже проведены по балансу. Если ошиблись, удалите долг и запишите заново.</Text>
    <ErrorNotice text={action.error}/>
    <Button mode="contained" loading={action.busy} disabled={action.busy} onPress={() => action.run(async () => { await updateDebt(user!.uid, debt.id, {person, dueDate, comment}); navigation.goBack(); })}>Сохранить</Button>
  </Page>;
}

/** Мастер «Новый долг»: тип → кто и сколько → счёт → срок. */
function DebtWizard({route, navigation}: NativeStackScreenProps<RootStackParamList, 'DebtForm'>) {
  const {accounts, debts, settings, user, today} = useFinance();
  const debtId = useRef(newId(user!.uid));
  const operationId = useRef(newId(user!.uid));
  const [step, setStep] = useState(route.params?.direction ? 2 : 1);
  const [direction, setDirection] = useState<DebtDirection>(route.params?.direction ?? 'owed');
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const usable = accounts.filter(account => account.active && account.kind !== 'credit').sort((a, b) => a.createdAt - b.createdAt);
  const [accountId, setAccountId] = useState<string | null>(usable.some(account => account.id === settings.defaultAccountId) ? settings.defaultAccountId : usable[0]?.id ?? null);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const action = useAction();
  const owed = direction === 'owed';
  const account = usable.find(item => item.id === accountId);
  const recent = [...new Set(debts.filter(debt => debt.active).sort((a, b) => b.createdAt - a.createdAt).map(debt => debt.person))].slice(0, 6);
  const cents = (() => { try { return parseMoney(amount || '0'); } catch { return 0; } })();
  const ready = step === 1 || (step === 2 ? person.trim().length > 0 && cents > 0 : step === 3 ? !!account : true);

  const next = () => {
    action.clearError();
    if (step < 4) { setStep(step + 1); return; }
    action.run(async () => {
      await createDebt(user!.uid, {id: debtId.current, direction, person, amount: parseMoney(amount), accountId: accountId ?? '', dueDate, comment}, operationId.current);
      navigation.goBack();
    });
  };
  const back = () => { action.clearError(); if (step > 1 && !(step === 2 && route.params?.direction)) { setStep(step - 1); } else { navigation.goBack(); } };
  const summary = <GradientCard colors={debtGradients[direction]} style={styles.summary}>
    <DebtAvatar name={person || '?'} size={34} onCard/>
    <View style={ui.grow}><Text style={styles.onTitle} numberOfLines={1}>{person.trim() || 'Имя'}</Text><Text style={styles.onMuted}>{debtTitles[direction]}</Text></View>
    <Text style={styles.onAmount}>{money(cents)}</Text>
  </GradientCard>;

  return <SafeAreaView style={ui.fill} edges={['top', 'bottom']}>
    <View style={styles.header}>
      <CircleButton icon={step > 1 && !(step === 2 && route.params?.direction) ? 'arrow-left' : 'close'} accessibilityLabel="Назад" disabled={action.busy} onPress={back}/>
      <Text style={styles.headerTitle}>Новый долг</Text>
      <View style={styles.spacer}/>
    </View>
    <View style={styles.steps}>{[1, 2, 3, 4].map(index => <View key={index} style={[styles.step, index <= step && styles.stepOn]}/>)}</View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {step === 1 && <>
        <Text style={styles.question}>Что записываем?</Text>
        {(['owed', 'owe'] as const).map(side => <Pressable key={side} accessibilityRole="radio" accessibilityState={{checked: direction === side}} onPress={() => setDirection(side)} style={[styles.option, direction === side && styles.optionOn]}>
          <IconTile icon={side === 'owed' ? 'arrow-bottom-left' : 'arrow-top-right'} color={side === 'owed' ? colors.green : colors.red} size={44}/>
          <View style={ui.grow}><Text style={styles.optionTitle}>{debtTitles[side]}</Text><Text style={ui.muted}>{side === 'owed' ? 'Дал в долг' : 'Взял в долг'}</Text></View>
          <Icon source={direction === side ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={direction === side ? colors.primary : colors.faint}/>
        </Pressable>)}
        <Text style={ui.note}>Кредиты и рассрочки позже тоже появятся здесь.</Text>
      </>}
      {step === 2 && <>
        <Text style={styles.question}>Кто и сколько?</Text>
        <TextInput mode="flat" label="Имя" value={person} onChangeText={setPerson} maxLength={80} style={ui.field} autoCapitalize="words"/>
        {!!recent.length && <View style={ui.wrap}>{recent.map(name => <Chip key={name} selected={person === name} showSelectedCheck={false} onPress={() => setPerson(name)}>{name}</Chip>)}</View>}
        <View style={styles.amountBox}><Text style={ui.muted}>Сумма</Text><Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{formatAmount(amount)}<Text style={styles.currency}> ₸</Text></Text></View>
      </>}
      {step === 3 && <>
        {summary}
        <Text style={styles.question}>{owed ? 'Откуда дали деньги?' : 'Куда пришли деньги?'}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.accounts}>
          {usable.map(item => <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{checked: item.id === accountId}} accessibilityLabel={item.name} onPress={() => setAccountId(item.id)} style={[styles.accountRing, item.id === accountId && styles.accountRingOn]}>
            <View style={styles.accountCard}><AccountChip account={item} size={40}/><Text style={styles.accountName} numberOfLines={1}>{item.name}</Text><Text style={ui.muted} numberOfLines={1}>{money(item.balance)}</Text></View>
          </Pressable>)}
        </ScrollView>
        {!usable.length && <Text style={ui.muted}>Сначала создайте банковский счёт на странице «Счета».</Text>}
        {!!account && <Text style={ui.note}>{owed ? `При сохранении с «${account.name}» сразу спишется ${money(cents)}.` : `При сохранении на «${account.name}» сразу поступит ${money(cents)}.`} Это не {owed ? 'расход' : 'доход'}: деньги двигаются как при переводе между своими счетами.</Text>}
      </>}
      {step === 4 && <>
        {summary}
        <Text style={styles.question}>{owed ? 'Когда вернут?' : 'Когда вернуть?'}</Text>
        <DuePicker value={dueDate} onChange={setDueDate} today={today} disabled={action.busy}/>
        <TextInput mode="flat" label="Комментарий (необязательно)" value={comment} onChangeText={setComment} maxLength={300} disabled={action.busy} style={ui.field}/>
        <View style={[ui.group, styles.totals]}>
          {[['Кто', `${person.trim()} · ${owed ? 'мне должен' : 'я должен'}`], ['Сумма', money(cents)], ['Счёт', `${account?.name ?? ''}, ${owed ? 'списание' : 'зачисление'} сейчас`], ['Вернуть до', dueDate ? longDate(dueDate, today) : 'без срока'], ...(dueDate ? [['Напомню', `${longDate(dueDate, today)} в 10:00`]] : [])].map(([label, value]) =>
            <View key={label} style={styles.total}><Text style={ui.muted}>{label}</Text><Text style={styles.totalValue} numberOfLines={1}>{value}</Text></View>)}
        </View>
      </>}
      <ErrorNotice text={action.error}/>
    </ScrollView>
    <View style={styles.bottom}>
      {step === 2 && <NumPad onKey={key => setAmount(text => typeAmount(text, key))}/>}
      <Button mode="contained" disabled={!ready || action.busy} loading={action.busy} onPress={next}>{step === 4 ? 'Сохранить' : 'Далее'}</Button>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingTop: 6, paddingBottom: 6},
  headerTitle: {flex: 1, textAlign: 'center', fontFamily, fontSize: 17, fontWeight: '600', color: colors.text},
  spacer: {width: 37},
  steps: {flexDirection: 'row', gap: 6, paddingHorizontal: 15, paddingBottom: 8},
  step: {flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.track},
  stepOn: {backgroundColor: colors.primary},
  content: {paddingHorizontal: 15, paddingBottom: 16, gap: 10},
  question: {fontFamily, fontSize: 21, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4, color: colors.text, marginTop: 6, marginBottom: 2},
  option: {flexDirection: 'row', alignItems: 'center', gap: 13, padding: 15, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 2, borderColor: 'transparent'},
  optionOn: {backgroundColor: colors.pale, borderColor: colors.primary},
  optionTitle: {fontFamily, fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.text},
  amountBox: {alignItems: 'center', marginTop: 18},
  amount: {fontFamily, fontSize: 48, lineHeight: 58, fontWeight: '700', letterSpacing: -1.2, color: colors.text, fontVariant: ['tabular-nums']},
  currency: {fontFamily, fontSize: 28, color: colors.faint, fontWeight: '600'},
  summary: {flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13},
  onTitle: {fontFamily, fontSize: 14, lineHeight: 19, fontWeight: '700', color: '#FFFFFF'},
  onMuted: {fontFamily, fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.78)'},
  onAmount: {fontFamily, fontSize: 19, lineHeight: 25, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums']},
  bleed: {marginHorizontal: -15},
  accounts: {gap: 8, paddingHorizontal: 15, paddingVertical: 4},
  accountRing: {borderRadius: 20, borderWidth: 2, borderColor: 'transparent', padding: 2},
  accountRingOn: {borderColor: colors.primary},
  accountCard: {width: 128, borderRadius: 17, backgroundColor: colors.surface, padding: 11, gap: 6},
  accountName: {fontFamily, fontSize: 13, lineHeight: 17, fontWeight: '600', color: colors.text},
  totals: {paddingVertical: 6, paddingHorizontal: 4},
  total: {flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingHorizontal: 10, paddingVertical: 6},
  totalValue: {fontFamily, fontSize: 13, fontWeight: '600', color: colors.text, flexShrink: 1, textAlign: 'right'},
  bottom: {paddingHorizontal: 11, paddingTop: 6, paddingBottom: 8, gap: 8, backgroundColor: colors.background},
});

