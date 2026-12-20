import React, {useLayoutEffect, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp, NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {Debt, DebtDirection} from '../types';
import {useFinance} from '../store/useFinance';
import {archiveDebt, debtRemaining} from '../services/debts';
import {money} from '../utils/money';
import {useAction} from '../utils/useAction';
import {AppHeader, EmptyState, ErrorNotice, Page, Sheet, Tabs} from '../components/common';
import {Button} from '../components/controls';
import {Glass, GradientCard, IconTile, ListGroup, ListRow, SectionHeader} from '../components/kit';
import {HistoryList} from '../components/HistoryList';
import {DebtAvatar, compareDebts, debtCount, debtGradients, debtTitles, dueText, longDate} from '../components/debtUi';
import {Icon} from 'react-native-paper';
import {colors, fontFamily, ui} from '../theme/theme';

function nearest(debts: Debt[], today: string): string {
  const next = debts.filter(debt => debt.dueDate).sort(compareDebts)[0];
  if (!next?.dueDate) { return 'не задан'; }
  if (next.dueDate < today) { return `просрочено · ${next.person}`; }
  if (next.dueDate === today) { return `сегодня · ${next.person}`; }
  return `${longDate(next.dueDate, today)} · ${next.person}`;
}

/** Строка долга в списке: имя, срок, остаток, полоска частичного возврата. */
function DebtRow({debt, today, onPress}: {debt: Debt; today: string; onPress: () => void}) {
  const due = dueText(debt, today);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${debt.person}, ${money(debtRemaining(debt))}`} onPress={onPress} style={[ui.item, styles.row]}>
    <DebtAvatar name={debt.person}/>
    <View style={ui.grow}>
      <View style={styles.line}>
        <Text style={[ui.itemTitle, ui.grow, debt.closed && {color: colors.muted}]} numberOfLines={1}>{debt.person}</Text>
        <Text style={[ui.itemAmount, debt.closed && {color: colors.muted}]}>{money(debt.closed ? debt.amount : debtRemaining(debt))}</Text>
      </View>
      <Text style={[ui.itemSub, due.tone === 'late' && {color: colors.red}, due.tone === 'today' && {color: colors.primary, fontWeight: '600'}]} numberOfLines={1}>{due.text}</Text>
      {!debt.closed && debt.returned > 0 && <>
        <Text style={styles.part}>{debt.direction === 'owed' ? 'Вернули' : 'Вернул'} {money(debt.returned)} из {money(debt.amount)}</Text>
        <View style={styles.track}><View style={[styles.bar, {width: `${debt.returned / debt.amount * 100}%`}]}/></View>
      </>}
    </View>
  </Pressable>;
}

export function DebtsScreen() {
  const {debts, today} = useFinance();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [direction, setDirection] = useState<DebtDirection>('owed');
  const active = debts.filter(debt => debt.active);
  const open = (side: DebtDirection) => active.filter(debt => debt.direction === side && !debt.closed);
  const front = open(direction);
  const backSide: DebtDirection = direction === 'owed' ? 'owe' : 'owed';
  const total = (side: DebtDirection) => open(side).reduce((sum, debt) => sum + debtRemaining(debt), 0);
  const closed = active.filter(debt => debt.direction === direction && debt.closed).sort((a, b) => b.createdAt - a.createdAt);

  return <View style={ui.fill}>
    <AppHeader title="Долги" addLabel="Записать долг" onAdd={() => navigation.navigate('DebtForm', {direction})}/>
    <Page>
      <View>
        <GradientCard colors={debtGradients[backSide]} onPress={() => setDirection(backSide)} accessibilityLabel={'Показать: ' + debtTitles[backSide]} style={styles.back}>
          <View style={ui.between}><Text style={styles.backTitle}>{debtTitles[backSide]}</Text><Text style={styles.backTitle}>{money(total(backSide))}</Text></View>
        </GradientCard>
        <GradientCard colors={debtGradients[direction]} style={styles.front}>
          <View style={styles.head}>
            <View style={styles.chip}><Icon source="handshake-outline" size={20} color="#FFFFFF"/></View>
            <View style={ui.grow}><Text style={styles.title}>{debtTitles[direction]}</Text><Text style={styles.onMuted}>{front.length ? debtCount(front.length) : 'Открытых долгов нет'}</Text></View>
          </View>
          <Text style={[styles.onMuted, {marginTop: 14}]}>{direction === 'owed' ? 'Осталось вернуть' : 'Осталось отдать'}</Text>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>{money(total(direction))}</Text>
          <Glass style={styles.next}><Text style={styles.onMuted}>Ближайший срок</Text><Text style={styles.nextValue} numberOfLines={1}>{nearest(front, today)}</Text></Glass>
        </GradientCard>
      </View>
      <Tabs segmented value={direction} onChange={setDirection} items={[{value: 'owed', label: 'Мне должны'}, {value: 'owe', label: 'Я должен'}]}/>
      {!front.length && !closed.length && <EmptyState icon="handshake-outline" title={direction === 'owed' ? 'Вам никто не должен' : 'Вы никому не должны'} detail="Нажмите «+», чтобы записать долг: кто, сколько и до какого числа."/>}
      {!!front.length && <>
        <SectionHeader title={direction === 'owed' ? 'Кто должен мне' : 'Кому должен я'} action={String(front.length)}/>
        <View style={ui.group}>{[...front].sort(compareDebts).map((debt, index) => <View key={debt.id}>{index > 0 && <View style={ui.itemDivider}/>}<DebtRow debt={debt} today={today} onPress={() => navigation.navigate('DebtDetail', {id: debt.id})}/></View>)}</View>
      </>}
      {!!closed.length && <>
        <SectionHeader label="Закрытые"/>
        <View style={ui.group}>{closed.slice(0, 20).map((debt, index) => <View key={debt.id}>{index > 0 && <View style={ui.itemDivider}/>}<DebtRow debt={debt} today={today} onPress={() => navigation.navigate('DebtDetail', {id: debt.id})}/></View>)}</View>
      </>}
      <Text style={ui.note}>Выдача и возврат долга меняют баланс счёта, но не считаются доходом или расходом.</Text>
    </Page>
  </View>;
}

export function DebtDetailScreen({route, navigation}: NativeStackScreenProps<RootStackParamList, 'DebtDetail'>) {
  const {debts, operations, accounts, user, today} = useFinance();
  const debt = debts.find(item => item.id === route.params.id);
  const [deleting, setDeleting] = useState(false);
  const action = useAction();
  useLayoutEffect(() => { if (debt) { navigation.setOptions({title: debt.person}); } }, [navigation, debt?.person]);
  if (!debt || !debt.active) {
    return <Page><EmptyState icon="handshake-outline" title="Долг не найден" detail="Возможно, он удалён на другом устройстве."/></Page>;
  }
  const remaining = debtRemaining(debt);
  const history = operations.filter(operation => operation.debtId === debt.id);
  const account = accounts.find(item => item.id === debt.accountId);
  const owed = debt.direction === 'owed';
  return <View style={ui.fill}>
    <Page>
      <GradientCard colors={debtGradients[debt.direction]}>
        <View style={styles.head}><DebtAvatar name={debt.person} size={40} onCard/><View style={ui.grow}><Text style={styles.title} numberOfLines={1}>{debt.person}</Text><Text style={styles.onMuted}>{owed ? 'Мне должен' : 'Я должен'}{debt.closed ? ' · долг закрыт' : ''}</Text></View></View>
        <Text style={[styles.onMuted, {marginTop: 14}]}>{debt.closed ? 'Сумма долга' : owed ? 'Осталось вернуть' : 'Осталось отдать'}</Text>
        <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>{money(debt.closed ? debt.amount : remaining)}</Text>
        <View style={styles.cardTrack}><View style={[styles.cardBar, {width: `${debt.returned / debt.amount * 100}%`}]}/></View>
        <View style={ui.between}><Text style={styles.onMuted}>{owed ? 'Вернули' : 'Вернул'} {money(debt.returned)} из {money(debt.amount)}</Text>{!!debt.dueDate && <Text style={styles.onMuted}>до {longDate(debt.dueDate, today)}</Text>}</View>
      </GradientCard>
      <SectionHeader label="Детали"/>
      <ListGroup>
        <ListRow left={<IconTile icon="calendar-blank-outline" color={colors.text}/>} title="Вернуть до" subtitle={debt.dueDate ? `${longDate(debt.dueDate, today)} · ${dueText(debt, today).text}` : 'Без срока'}/>
        <ListRow left={<IconTile icon="wallet-outline" color={colors.primary}/>} title="Счёт" subtitle={`${owed ? 'Выдал с' : 'Получил на'} «${account?.name ?? debt.accountName}»`}/>
        {!!debt.comment && <ListRow left={<IconTile icon="text" color="#64748B"/>} title="Комментарий" subtitle={debt.comment}/>}
      </ListGroup>
      <SectionHeader label="История"/>
      <HistoryList operations={history} showDate={false}/>
      <ErrorNotice text={action.error}/>
      {!debt.closed && <Button mode="contained" icon={owed ? 'arrow-bottom-left' : 'arrow-top-right'} onPress={() => navigation.navigate('DebtReturn', {id: debt.id})}>{owed ? 'Записать возврат' : 'Отдать долг'}</Button>}
      <View style={styles.actions}>
        <Button mode="outlined" style={ui.grow} onPress={() => navigation.navigate('DebtForm', {id: debt.id})}>Изменить</Button>
        <Button mode="outlined" style={ui.grow} buttonColor={colors.redSoft} textColor={colors.red} onPress={() => { action.clearError(); setDeleting(true); }}>Удалить</Button>
      </View>
    </Page>
    <Sheet title="Удалить долг?" visible={deleting} onClose={() => { if (!action.busy) { setDeleting(false); } }}>
      <Text style={[ui.label, {color: colors.secondary}]}>Долг исчезнет из списка. Уже записанные выдача и возвраты останутся в истории, балансы счетов не изменятся.</Text>
      <ErrorNotice text={action.error}/>
      <Button mode="contained" buttonColor={colors.red} loading={action.busy} disabled={action.busy} onPress={() => action.run(async () => { await archiveDebt(user!.uid, debt.id); setDeleting(false); navigation.goBack(); })}>Удалить</Button>
      <Button disabled={action.busy} onPress={() => setDeleting(false)}>Отмена</Button>
    </Sheet>
  </View>;
}

const styles = StyleSheet.create({
  back: {height: 92, marginHorizontal: 10, paddingVertical: 12},
  backTitle: {fontFamily, fontSize: 14, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums']},
  front: {marginTop: -48, boxShadow: '0px -6px 16px rgba(10, 12, 18, 0.22)'},
  head: {flexDirection: 'row', alignItems: 'center', gap: 11},
  chip: {width: 36, height: 36, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center'},
  title: {fontFamily, fontSize: 16, lineHeight: 21, fontWeight: '700', color: '#FFFFFF'},
  onMuted: {fontFamily, fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.78)'},
  big: {fontFamily, fontSize: 31, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6, color: '#FFFFFF', fontVariant: ['tabular-nums']},
  next: {marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10},
  nextValue: {fontFamily, fontSize: 13, fontWeight: '700', color: '#FFFFFF', flexShrink: 1},
  row: {alignItems: 'flex-start', paddingVertical: 11},
  line: {flexDirection: 'row', alignItems: 'center', gap: 8},
  part: {fontFamily, fontSize: 11, color: colors.muted, marginTop: 6},
  track: {height: 5, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginTop: 4},
  bar: {height: '100%', borderRadius: 3, backgroundColor: colors.green},
  cardTrack: {height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden', marginTop: 12, marginBottom: 8},
  cardBar: {height: '100%', borderRadius: 3, backgroundColor: colors.greenOnDark},
  actions: {flexDirection: 'row', gap: 8},
});
