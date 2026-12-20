import React, {useRef, useState} from 'react';
import {Alert, Image, Linking, Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {Button, Chip, TextInput} from '../components/controls';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import {useFinance} from '../store/useFinance';
import {useAppSelector} from '../store/hooks';
import {attachReceipt, pickReceiptFromGallery, takeReceiptPhoto, type PickResult} from '../services/receipts';
import {CURRENCIES, CURRENCY_SYMBOLS, kztPerUnit, toKzt} from '../utils/currency';
import type {Currency} from '../types';
import {newId} from '../services/backend';
import {saveOperation} from '../services/repository';
import {calculate, money, moneyInput} from '../utils/money';
import {FEE_CATEGORY, obligationCategory} from '../utils/constants';
import {shortDate} from '../utils/dates';
import {useAction} from '../utils/useAction';
import {AccountPicker} from '../components/AccountPicker';
import {chooseDate} from '../components/DateButton';
import {ErrorNotice} from '../components/common';
import {CircleButton, IconTile} from '../components/kit';
import {colors, fontFamily, ui} from '../theme/theme';

export function OperationScreen({route, navigation}: NativeStackScreenProps<RootStackParamList, 'Operation'>) {
  const {accounts, categories, obligations, completions, operations, settings, today, user} = useFinance();
  const initial = route.params;
  const credit = accounts.find(account => account.id === initial?.targetId && account.kind === 'credit');
  const initialObligation = obligations.find(item => item.id === initial?.obligationId);
  const id = useRef(newId(user!.uid));
  const flow = initial?.flow ?? initialObligation?.flow ?? 'expense';
  const [mode, setMode] = useState<'manual' | 'transfer'>(initial?.kind ? 'transfer' : 'manual');
  const [expression, setExpression] = useState(initialObligation ? moneyInput(initialObligation.amount) : credit ? moneyInput(Math.min(credit.monthlyPayment, credit.balance)) : '');
  const [categoryId, setCategoryId] = useState<string | null>(initialObligation?.categoryId ?? initial?.categoryId ?? null);
  const [obligationId, setObligationId] = useState<string | null>(initial?.obligationId ?? null);
  const [accountId, setAccountId] = useState<string | null>(initial?.accountId ?? credit?.paymentAccountId ?? settings.defaultAccountId);
  const [targetId, setTargetId] = useState<string | null>(initial?.targetId ?? null);
  const [date, setDate] = useState(initial?.date ?? today);
  const [comment, setComment] = useState(initialObligation?.description ?? '');
  // SmartBudget: валюта ввода суммы и фото чека. В базу уходит сумма в тенге по курсу ExchangeRate API.
  const [currency, setCurrency] = useState<Currency>('KZT');
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const rates = useAppSelector(state => state.rates.rates);
  const action = useAction();
  const source = accounts.find(account => account.id === accountId && account.active);
  const target = accounts.find(account => account.id === targetId && account.active);
  const activeAccounts = accounts.filter(account => account.active);
  const sourceAccounts = activeAccounts.filter(account => target?.kind === 'credit' && mode === 'transfer' ? account.kind === 'bank' : account.kind !== 'credit');
  const flowCategories = categories.filter(category => category.active && category.flow === flow && category.id !== FEE_CATEGORY).sort((a, b) => a.order - b.order);
  const selectedCategory = flowCategories.find(category => category.id === categoryId);
  const rootCategoryId = selectedCategory?.parentId ?? categoryId;
  const subcategories = flowCategories.filter(category => category.parentId === rootCategoryId);
  const choices = obligations.filter(item => item.active && item.flow === flow);
  const keypad = ['1', '2', '3', '÷', '4', '5', '6', '×', '7', '8', '9', '−', '.', '0', '⌫', '+'];
  const title = initial?.kind === 'repayment' ? 'Погашение кредита' : mode === 'transfer' ? 'Перевод' : flow === 'income' ? 'Пополнение' : 'Расход';

  const key = (value: string) => {
    action.clearError();
    const mapped: Record<string, string> = {'−': '-', '×': '*', '÷': '/'};
    if (value === '⌫') { setExpression(text => text.slice(0, -1)); return; }
    const next = mapped[value] ?? value;
    setExpression(text => {
      if (text.length >= 40) { return text; }
      if ('+-*/'.includes(next)) { return !text ? text : /[+\-*/]$/.test(text) ? text.slice(0, -1) + next : text + next; }
      const last = text.split(/[+\-*/]/).pop() ?? '';
      if (next === '.' && last.includes('.')) { return text; }
      if (last.includes('.') && (last.split('.')[1]?.length ?? 0) >= 2) { return text; }
      return text + (next === '.' && !last ? '0.' : next);
    });
  };

  const save = () => action.run(async () => {
    const entered = calculate(expression);
    const amount = toKzt(entered, currency, rates);
    const rateNote = currency === 'KZT' ? '' : `${moneyInput(entered).replace('.', ',')} ${CURRENCY_SYMBOLS[currency]} по курсу ${kztPerUnit(currency, rates).toFixed(2).replace('.', ',')} ₸`;
    await saveOperation(user!.uid, {
      id: id.current,
      kind: mode === 'manual' ? flow : target?.kind === 'credit' ? 'repayment' : 'transfer',
      amount, date, accountId: accountId ?? '',
      targetId: mode === 'transfer' ? targetId : null,
      categoryId: mode === 'manual' ? categoryId : null,
      obligationId: mode === 'manual' ? obligationId : null,
      comment: [comment.trim(), rateNote].filter(Boolean).join(' · ').slice(0, 300),
    });
    if (receiptUri) { await attachReceipt(id.current, receiptUri).catch(() => undefined); }
    navigation.goBack();
  });

  const pickReceipt = (picker: () => Promise<PickResult>) => action.run(async () => {
    const result = await picker();
    if (result.status === 'picked') { setReceiptUri(result.uri); }
    if (result.status === 'denied') {
      Alert.alert('Нет доступа', 'Разрешите доступ в настройках телефона, чтобы прикрепить чек.', [
        {text: 'Отмена', style: 'cancel'},
        {text: 'Настройки', onPress: () => { void Linking.openSettings(); }},
      ]);
    }
  });

  const modePill = (value: 'manual' | 'transfer', label: string) => <Pressable accessibilityRole="tab" accessibilityState={{selected: mode === value}} disabled={action.busy} onPress={() => { setMode(value); action.clearError(); }} style={[styles.pill, mode === value && styles.pillOn]}>
    <Text style={[styles.pillText, mode === value && styles.pillTextOn]}>{label}</Text>
  </Pressable>;

  return <SafeAreaView style={ui.fill} edges={['top', 'bottom']}>
    <View style={styles.header}>
      <CircleButton icon="close" disabled={action.busy} onPress={() => navigation.goBack()} accessibilityLabel="Закрыть"/>
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      <View style={styles.spacer}/>
    </View>
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      {initial?.kind !== 'repayment' && <View style={styles.modes}>{modePill('manual', flow === 'income' ? 'Ручное пополнение' : 'Ручной расход')}{modePill('transfer', 'Между своими счетами')}</View>}
      <Text style={styles.expression} accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit>{expression || '0,00'}<Text style={styles.currency}> {CURRENCY_SYMBOLS[currency]}</Text></Text>
      <View style={styles.chipsRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Дата операции: ' + shortDate(date)} disabled={action.busy} onPress={() => chooseDate(date, setDate, new Date())} style={styles.dateChip}>
        <Icon source="calendar-blank-outline" size={15} color={colors.secondary}/><Text style={styles.dateText}>{shortDate(date)}</Text>
      </Pressable>
        {CURRENCIES.map(code => <Pressable key={code} accessibilityRole="radio" accessibilityState={{checked: currency === code}} accessibilityLabel={'Валюта ' + code} disabled={action.busy} onPress={() => setCurrency(code)} style={[styles.dateChip, currency === code && styles.pillOn]}>
          <Text style={[styles.dateText, currency === code && styles.pillTextOn]}>{code}</Text>
        </Pressable>)}
      </View>
      {currency !== 'KZT' && <Text style={[ui.note, styles.centered]}>1 {currency} = {kztPerUnit(currency, rates).toFixed(2).replace('.', ',')} ₸ · в учёт попадёт сумма в тенге</Text>}
      {mode === 'manual' ? <>
        <AccountPicker accounts={sourceAccounts} value={accountId} onChange={setAccountId} label="Счёт" caption={flow === 'income' ? 'Счёт зачисления' : 'Счёт списания'} disabled={action.busy}/>
        <Text style={ui.sectionLabel}>Категория</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories} style={styles.categoryScroll}>
          {flowCategories.filter(category => !category.parentId).map(category => {
            const selected = category.id === rootCategoryId;
            return <Pressable key={category.id} accessibilityRole="radio" accessibilityState={{checked: selected}} accessibilityLabel={category.name} disabled={action.busy} onPress={() => { setCategoryId(category.id); setObligationId(null); action.clearError(); }} style={styles.category}>
              <View style={[styles.ring, selected && styles.ringOn]}><IconTile name={category.name} size={46}/></View>
              <Text style={[styles.categoryText, selected && styles.categoryTextOn]} numberOfLines={2}>{category.name}</Text>
            </Pressable>;
          })}
        </ScrollView>
        {!!subcategories.length && <>
          <Text style={ui.sectionLabel}>Подкатегория</Text>
          <View style={ui.wrap}>
            <Chip disabled={action.busy} selected={categoryId === rootCategoryId} showSelectedCheck={false} onPress={() => { setCategoryId(rootCategoryId); action.clearError(); }}>Без подкатегории</Chip>
            {subcategories.map(category => <Chip key={category.id} disabled={action.busy} selected={categoryId === category.id} showSelectedCheck={false} onPress={() => { setCategoryId(category.id); setObligationId(null); action.clearError(); }}>{category.name}</Chip>)}
          </View>
        </>}
        {categoryId === obligationCategory(flow) && <>
          <Text style={ui.sectionLabel}>Обязательство · {date.slice(0, 7)}</Text>
          <View style={ui.wrap}>{choices.map(item => {
            const done = completions.some(completion => completion.obligationId === item.id && completion.month === date.slice(0, 7));
            return <Chip key={item.id} disabled={done || action.busy} selected={item.id === obligationId} showSelectedCheck={false} icon={done ? 'check' : undefined} onPress={() => { setObligationId(item.id); setExpression(moneyInput(item.amount)); setComment(item.description); action.clearError(); }}>{item.name}{done ? ' · выполнено' : ''}</Chip>;
          })}</View>
          {!choices.length && <Button mode="outlined" onPress={() => navigation.navigate('Obligations')}>Создать обязательство</Button>}
        </>}
      </> : <>
        <View style={styles.pair}>
          <AccountPicker accounts={sourceAccounts} value={accountId} onChange={setAccountId} caption="Откуда списать" label="Счёт списания" disabled={action.busy}/>
          <AccountPicker accounts={activeAccounts.filter(account => account.id !== accountId && (initial?.kind !== 'repayment' || account.kind === 'credit'))} value={targetId} onChange={setTargetId} caption="Куда зачислить" label="Счёт или кредит" disabled={action.busy}/>
        </View>
        <Text style={ui.note}>Комиссия: <Text style={[ui.note, styles.strong]}>{money(source?.fee ?? 0)}</Text>. Списывается дополнительно со счёта отправителя.{target?.kind === 'credit' ? <> Остаток долга <Text style={[ui.note, styles.strong]}>{money(target.balance)}</Text>, платёж уменьшит долг.</> : null}</Text>
      </>}
      {mode === 'manual' && flow === 'expense' && (receiptUri
        ? <View style={styles.receiptBox}>
            <Image source={{uri: receiptUri}} style={styles.receipt} resizeMode="cover" accessibilityLabel="Фото чека"/>
            <Button mode="outlined" icon="close" disabled={action.busy} onPress={() => setReceiptUri(null)}>Убрать фото чека</Button>
          </View>
        : <View style={styles.receiptRow}>
            <Button mode="outlined" icon="camera-outline" disabled={action.busy} onPress={() => pickReceipt(takeReceiptPhoto)} style={ui.grow}>Фото чека</Button>
            <Button mode="outlined" icon="image-outline" disabled={action.busy} onPress={() => pickReceipt(pickReceiptFromGallery)} style={ui.grow}>Галерея</Button>
          </View>)}
      <TextInput mode="flat" placeholder="Комментарий" accessibilityLabel="Комментарий к операции" value={comment} onChangeText={setComment} maxLength={300} disabled={action.busy} style={ui.field}/>
    </ScrollView>
    <View style={styles.keyboard}>
      <ErrorNotice text={action.error}/>
      <View style={styles.grid}>
        {keypad.map(value => {
          const operator = '÷×−+'.includes(value);
          return <Pressable key={value} disabled={action.busy} onPress={() => key(value)} onLongPress={value === '⌫' ? () => setExpression('') : undefined} accessibilityRole="button" accessibilityLabel={value === '⌫' ? 'Удалить цифру; удерживайте, чтобы очистить' : value === '.' ? 'Запятая' : value}
            style={({pressed}) => [styles.key, operator && styles.operator, pressed && styles.pressed]}>
            {value === '⌫' ? <Icon source="backspace-outline" size={22} color={colors.text}/> : <Text style={[styles.keyText, operator && styles.operatorText]}>{value === '.' ? ',' : value}</Text>}
          </Pressable>;
        })}
        <Pressable disabled={action.busy} onPress={() => action.run(async () => setExpression(moneyInput(calculate(expression))))} accessibilityRole="button" accessibilityLabel="Посчитать" style={({pressed}) => [styles.key, styles.operator, pressed && styles.pressed]}>
          <Text style={[styles.keyText, styles.operatorText]}>=</Text>
        </Pressable>
        <Button mode="contained" icon="check" disabled={action.busy} loading={action.busy} onPress={save} accessibilityLabel="Сохранить операцию" style={styles.save} contentStyle={styles.saveContent}>Сохранить</Button>
      </View>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingTop: 6, paddingBottom: 4},
  title: {flex: 1, fontFamily, fontSize: 17, fontWeight: '600', color: colors.text, textAlign: 'center'},
  spacer: {width: 37},
  form: {paddingHorizontal: 15, paddingTop: 4, gap: 11, paddingBottom: 14},
  modes: {flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap'},
  pill: {paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.chip},
  pillOn: {backgroundColor: colors.primary},
  pillText: {fontFamily, fontSize: 12, fontWeight: '500', color: '#3A3F4A'},
  pillTextOn: {color: '#FFFFFF'},
  expression: {fontFamily, fontSize: 50, lineHeight: 60, color: colors.text, fontWeight: '700', letterSpacing: -1.2, textAlign: 'center', marginTop: 8, fontVariant: ['tabular-nums']},
  currency: {fontFamily, fontSize: 29, color: colors.faint, fontWeight: '600'},
  chipsRow: {flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 4},
  centered: {textAlign: 'center'},
  receiptRow: {flexDirection: 'row', gap: 8},
  receiptBox: {gap: 8},
  receipt: {width: '100%', height: 180, borderRadius: 16},
  dateChip: {flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.chip, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6},
  dateText: {fontFamily, fontSize: 12, fontWeight: '500', color: colors.text},
  categoryScroll: {marginHorizontal: -15},
  categories: {gap: 8, paddingHorizontal: 15},
  category: {width: 66, alignItems: 'center', gap: 5},
  ring: {padding: 2, borderRadius: 18, borderWidth: 2, borderColor: 'transparent'},
  ringOn: {borderColor: colors.primary},
  categoryText: {fontFamily, fontSize: 10, lineHeight: 13, color: colors.secondary, textAlign: 'center'},
  categoryTextOn: {color: colors.text, fontWeight: '600'},
  pair: {gap: 6},
  strong: {color: colors.text, fontWeight: '600', paddingHorizontal: 0},
  keyboard: {paddingHorizontal: 11, paddingTop: 6, paddingBottom: 8, gap: 6, backgroundColor: colors.background},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 7},
  key: {width: '23.2%', flexGrow: 1, height: 46, borderRadius: 15, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center'},
  operator: {backgroundColor: '#EBEDF0'},
  pressed: {opacity: 0.6},
  keyText: {fontFamily, fontSize: 20, fontWeight: '500', color: colors.text},
  operatorText: {color: colors.secondary, fontSize: 19},
  save: {flexGrow: 3, flexBasis: '70%', borderRadius: 15},
  saveContent: {height: 46, minHeight: 46},
});
