import React, {useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {Button, SegmentedButtons, TextInput} from '../components/controls';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import {useFinance} from '../store/useFinance';
import {newId} from '../services/backend';
import {createAccount, updateAccount} from '../services/repository';
import {money, moneyInput, parseMoney} from '../utils/money';
import {useAction} from '../utils/useAction';
import type {AccountKind} from '../types';
import {ErrorNotice, MoneyField, Page} from '../components/common';
import {AccountPicker} from '../components/AccountPicker';
import {GradientCard} from '../components/kit';
import {colors, fontFamily, ui} from '../theme/theme';
import {accountGradient, financeIcon} from '../theme/presentation';

export function AccountFormScreen({route, navigation}: NativeStackScreenProps<RootStackParamList, 'AccountForm'>) {
  const {accounts, settings, user} = useFinance();
  const existing = accounts.find(account => account.id === route.params?.id);
  const id = useRef(existing?.id ?? newId(user!.uid));
  const [kind, setKind] = useState<AccountKind>(existing?.kind ?? 'bank');
  const [name, setName] = useState(existing?.name ?? '');
  const [balance, setBalance] = useState(existing ? moneyInput(existing.openingBalance) : '');
  const [fee, setFee] = useState(moneyInput(existing?.fee ?? 0));
  const [monthly, setMonthly] = useState(existing ? moneyInput(existing.monthlyPayment) : '');
  const [day, setDay] = useState(String(existing?.paymentDay ?? 1));
  const [source, setSource] = useState<string | null>(existing?.paymentAccountId ?? null);
  const action = useAction();
  const save = () => action.run(async () => {
    const input = {id: id.current, kind, name, openingBalance: existing?.openingBalance ?? parseMoney(balance || '0', kind !== 'credit'), fee: kind === 'credit' ? 0 : parseMoney(fee || '0', true), monthlyPayment: kind === 'credit' ? parseMoney(monthly) : 0, paymentDay: Number(day), paymentAccountId: source};
    if (existing) { await updateAccount(user!.uid, existing.id, input); }
    else { await createAccount(user!.uid, input); }
    navigation.goBack();
  });
  const title = kind === 'credit' ? existing?.name ?? `Кредит ${settings.nextCreditNumber}` : name.trim() || (kind === 'deposit' ? 'Депозит' : 'Название счёта');
  const previewAmount = (() => {
    if (existing) { return money(existing.balance); }
    try { return money(parseMoney(balance || '0', kind !== 'credit')); } catch { return money(0); }
  })();

  return <Page>
    {!existing && <SegmentedButtons value={kind} onValueChange={value => setKind(value as AccountKind)} buttons={[{value: 'bank', label: 'Счёт', disabled: action.busy}, {value: 'deposit', label: 'Депозит', disabled: action.busy}, {value: 'credit', label: 'Кредит', disabled: action.busy}]}/>}
    <GradientCard colors={accountGradient({id: id.current, name, kind})} style={styles.preview}>
      <View style={styles.head}>
        <View style={styles.chip}><Icon source={kind === 'credit' ? 'bank-outline' : kind === 'deposit' ? 'database-outline' : financeIcon(name, 'credit-card-outline')} size={17} color="#FFFFFF"/></View>
        <Text style={styles.name} numberOfLines={1}>{title}</Text>
      </View>
      <Text style={styles.onMuted}>{existing ? 'Текущий остаток' : kind === 'credit' ? 'Оставшийся долг' : 'Начальная сумма'}</Text>
      <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{previewAmount}</Text>
    </GradientCard>
    <View style={styles.fields}>
      {kind !== 'credit' && <TextInput mode="flat" label="Название счёта" value={name} onChangeText={setName} maxLength={80} disabled={action.busy} style={ui.field}/>}
      {!existing && <MoneyField label={kind === 'credit' ? 'Оставшийся долг, ₸' : 'Начальная сумма, ₸'} value={balance} onChange={setBalance} disabled={action.busy}/>}
      {existing && <Text style={ui.note}>Остаток изменяется только операциями. Начальную сумму после создания редактировать нельзя.</Text>}
      {kind !== 'credit' && <><MoneyField label="Комиссия за исходящий перевод, ₸" value={fee} onChange={setFee} disabled={action.busy}/><Text style={ui.note}>0 — без комиссии. Комиссия списывается дополнительно к сумме перевода.{kind === 'deposit' && !existing ? ' Начальный остаток не считается доходом.' : ''}</Text></>}
      {kind === 'credit' && <>
        <MoneyField label="Ежемесячный платёж, ₸" value={monthly} onChange={setMonthly} disabled={action.busy}/>
        <TextInput mode="flat" label="Число платежа (1–31)" keyboardType="number-pad" value={day} onChangeText={setDay} maxLength={2} disabled={action.busy} style={ui.field}/>
        <Text style={ui.note}>Если такого числа в месяце нет, берётся последний день месяца. Автоматического списания нет.</Text>
        <AccountPicker accounts={accounts.filter(account => account.active && account.kind === 'bank')} value={source} onChange={setSource} label="Счёт погашения" disabled={action.busy}/>
        <Text style={ui.note}>При каждом погашении можно выбрать другой счёт. Проценты отдельно не рассчитываются.</Text>
      </>}
    </View>
    <ErrorNotice text={action.error}/>
    <Button mode="contained" loading={action.busy} disabled={action.busy} onPress={save} style={styles.save}>Сохранить</Button>
  </Page>;
}

const styles = StyleSheet.create({
  preview: {gap: 2},
  head: {flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 18},
  chip: {width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center'},
  name: {flex: 1, fontFamily, fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.9)'},
  onMuted: {fontFamily, fontSize: 11, color: 'rgba(255,255,255,0.78)'},
  amount: {fontFamily, fontSize: 21, lineHeight: 27, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums']},
  fields: {gap: 8},
  save: {marginTop: 6},
});
void colors;
