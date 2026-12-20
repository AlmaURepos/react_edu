import React, {useRef, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import {useFinance} from '../store/useFinance';
import {newId} from '../services/backend';
import {debtRemaining, returnDebt} from '../services/debts';
import {money, moneyInput, parseMoney} from '../utils/money';
import {useAction} from '../utils/useAction';
import {Button} from '../components/controls';
import {EmptyState, ErrorNotice} from '../components/common';
import {CircleButton, GradientCard} from '../components/kit';
import {AccountPicker} from '../components/AccountPicker';
import {NumPad, formatAmount, typeAmount} from '../components/NumPad';
import {DebtAvatar, debtGradients, dueText} from '../components/debtUi';
import {colors, fontFamily, ui} from '../theme/theme';

/** Возврат долга: сумма (вся или часть) и счёт. Комментарий не нужен. */
export function DebtReturnScreen({route, navigation}: NativeStackScreenProps<RootStackParamList, 'DebtReturn'>) {
  const {debts, accounts, user, today} = useFinance();
  const debt = debts.find(item => item.id === route.params.id);
  const operationId = useRef(newId(user!.uid));
  const usable = accounts.filter(account => account.active && account.kind !== 'credit');
  const remaining = debt ? debtRemaining(debt) : 0;
  const [part, setPart] = useState(false);
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<string | null>(debt && usable.some(account => account.id === debt.accountId) ? debt.accountId : usable[0]?.id ?? null);
  const action = useAction();
  if (!debt || !debt.active || debt.closed) {
    return <SafeAreaView style={ui.fill}><EmptyState icon="handshake-outline" title="Долг уже закрыт" detail="Возврат по нему записывать не нужно."/><Button onPress={() => navigation.goBack()}>Назад</Button></SafeAreaView>;
  }
  const owed = debt.direction === 'owed';
  const cents = part ? (() => { try { return parseMoney(amount || '0'); } catch { return 0; } })() : remaining;
  const account = usable.find(item => item.id === accountId);
  const left = remaining - cents;
  const save = () => action.run(async () => {
    await returnDebt(user!.uid, debt.id, cents, accountId ?? '', operationId.current);
    navigation.goBack();
  });
  const pill = (value: boolean, label: string) => <Pressable accessibilityRole="tab" accessibilityState={{selected: part === value}} onPress={() => { setPart(value); if (value && !amount) { setAmount(moneyInput(remaining).replace('.', ',')); } }} style={[styles.pill, part === value && styles.pillOn]}>
    <Text style={[styles.pillText, part === value && styles.pillTextOn]}>{label}</Text>
  </Pressable>;

  return <SafeAreaView style={ui.fill} edges={['top', 'bottom']}>
    <View style={styles.header}>
      <CircleButton icon="close" accessibilityLabel="Закрыть" disabled={action.busy} onPress={() => navigation.goBack()}/>
      <Text style={styles.headerTitle}>{owed ? 'Возврат долга' : 'Отдаю долг'}</Text>
      <View style={styles.spacer}/>
    </View>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <GradientCard colors={debtGradients[debt.direction]} style={styles.summary}>
        <DebtAvatar name={debt.person} size={36} onCard/>
        <View style={ui.grow}><Text style={styles.onTitle} numberOfLines={1}>{debt.person}</Text><Text style={styles.onMuted} numberOfLines={1}>{owed ? 'Мне должен' : 'Я должен'} · {dueText(debt, today).text.toLowerCase()}</Text></View>
        <View style={styles.right}><Text style={styles.onMuted}>Осталось</Text><Text style={styles.onAmount}>{money(remaining)}</Text></View>
      </GradientCard>
      <View style={styles.amountBox}>
        <Text style={ui.muted}>{owed ? 'Сколько вернули' : 'Сколько отдаёте'}</Text>
        <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{part ? formatAmount(amount) : formatAmount(moneyInput(remaining).replace('.', ','))}<Text style={styles.currency}> ₸</Text></Text>
        <View style={styles.pills}>{pill(false, 'Всю сумму')}{pill(true, 'Часть')}</View>
      </View>
      <AccountPicker accounts={usable} value={accountId} onChange={setAccountId} label={owed ? 'Куда вернулись деньги' : 'Откуда отдаёте'} disabled={action.busy}/>
      {!!account && cents > 0 && <Text style={ui.note}>Это возврат долга, а не {owed ? 'доход' : 'расход'}: баланс «{account.name}» {owed ? 'увеличится' : 'уменьшится'} на {money(cents)}{left > 0 ? `, останется ${money(left)}.` : ', долг закроется.'}</Text>}
      {cents > remaining && <Text style={[ui.note, {color: colors.red}]}>Сумма больше остатка долга: {money(remaining)}.</Text>}
      <ErrorNotice text={action.error}/>
    </ScrollView>
    <View style={styles.bottom}>
      {part && <NumPad onKey={key => setAmount(text => typeAmount(text, key))} disabled={action.busy}/>}
      <Button mode="contained" icon="check" disabled={!account || cents <= 0 || cents > remaining || action.busy} loading={action.busy} onPress={save}>Готово</Button>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingTop: 6, paddingBottom: 8},
  headerTitle: {flex: 1, textAlign: 'center', fontFamily, fontSize: 17, fontWeight: '600', color: colors.text},
  spacer: {width: 37},
  content: {paddingHorizontal: 15, paddingBottom: 16, gap: 12},
  summary: {flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13},
  right: {alignItems: 'flex-end'},
  onTitle: {fontFamily, fontSize: 14, lineHeight: 19, fontWeight: '700', color: '#FFFFFF'},
  onMuted: {fontFamily, fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.78)'},
  onAmount: {fontFamily, fontSize: 14, lineHeight: 19, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums']},
  amountBox: {alignItems: 'center', marginTop: 14, gap: 2},
  amount: {fontFamily, fontSize: 48, lineHeight: 58, fontWeight: '700', letterSpacing: -1.2, color: colors.text, fontVariant: ['tabular-nums']},
  currency: {fontFamily, fontSize: 28, color: colors.faint, fontWeight: '600'},
  pills: {flexDirection: 'row', gap: 6, marginTop: 8},
  pill: {paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.chip},
  pillOn: {backgroundColor: colors.primary},
  pillText: {fontFamily, fontSize: 12, fontWeight: '500', color: '#3A3F4A'},
  pillTextOn: {color: '#FFFFFF'},
  bottom: {paddingHorizontal: 11, paddingTop: 6, paddingBottom: 8, gap: 8, backgroundColor: colors.background},
});
