import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Menu, Text} from 'react-native-paper';
import {Button} from '../components/controls';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useFinance} from '../store/useFinance';
import {archiveAccount} from '../services/repository';
import {balances, repaymentTotal} from '../utils/statistics';
import {dueDate, shortDate} from '../utils/dates';
import {money} from '../utils/money';
import {useAction} from '../utils/useAction';
import type {Account, AccountKind} from '../types';
import type {RootStackParamList} from '../navigation/types';
import {AppHeader, EmptyState, ErrorNotice, Page, Sheet} from '../components/common';
import {Glass, GradientCard, IconTile, SectionHeader} from '../components/kit';
import {colors, fontFamily, gradients, ui} from '../theme/theme';
import {accountGradient, financeIcon} from '../theme/presentation';

const groups: {kind: AccountKind; name: string}[] = [{kind: 'bank', name: 'Банковские счета'}, {kind: 'deposit', name: 'Депозиты'}, {kind: 'credit', name: 'Кредиты'}];

export function AccountsScreen() {
  const {accounts, operations, settings, user, today} = useFinance();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [menu, setMenu] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);
  const action = useAction();
  const totals = balances(accounts);
  const active = accounts.filter(account => account.active).sort((a, b) => a.createdAt - b.createdAt);
  const closeMenu = (callback: () => void) => { setMenu(null); callback(); };

  // Стопка как в Apple Wallet: счёт по умолчанию лежит сверху и виден целиком.
  const stacked = (list: Account[]) => [...list.filter(account => account.id !== settings.defaultAccountId), ...list.filter(account => account.id === settings.defaultAccountId)];
  const openHistory = (account: Account) => navigation.navigate('History', {accountId: account.id});
  const menuItem = (title: string, icon: string, onPress: () => void, danger = false) => <Menu.Item rippleColor="transparent" titleStyle={[ui.listTitle, danger && {color: colors.red}]} theme={{colors: {onSurfaceVariant: danger ? colors.red : colors.secondary}}} title={title} leadingIcon={icon} onPress={onPress}/>;
  const accountMenu = (account: Account) => <Menu contentStyle={ui.menu} elevation={0} visible={menu === account.id} onDismiss={() => setMenu(null)} anchor={<Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={'Действия со счётом ' + account.name} onPress={() => setMenu(account.id)}><Icon source="dots-vertical" size={20} color="rgba(255,255,255,0.9)"/></Pressable>}>
    {account.kind !== 'credit' && menuItem('Пополнить', 'plus', () => closeMenu(() => navigation.navigate('Operation', {flow: 'income', accountId: account.id})))}
    {account.kind !== 'credit' && menuItem('Перевести', 'bank-transfer', () => closeMenu(() => navigation.navigate('Operation', {kind: 'transfer', accountId: account.id})))}
    {menuItem(account.kind === 'credit' ? 'Настройки кредита' : 'Название и комиссия', 'pencil-outline', () => closeMenu(() => navigation.navigate('AccountForm', {id: account.id})))}
    {menuItem('Удалить', 'trash-can-outline', () => closeMenu(() => { action.clearError(); setDeleting(account); }), true)}
  </Menu>;
  const cardHead = (account: Account, icon: string) => <View style={styles.head}>
    <View style={styles.chip}><Icon source={icon} size={17} color="#FFFFFF"/></View>
    <Text style={styles.name} numberOfLines={1}>{account.name}{settings.defaultAccountId === account.id ? ' ★' : ''}</Text>
    {accountMenu(account)}
  </View>;

  return <View style={ui.fill}>
    <AppHeader title="Счета" addLabel="Добавить счёт" onAdd={() => navigation.navigate('AccountForm')}/>
    <Page>
      {!active.length && <EmptyState title="Ваши счета" detail="Добавьте банковский счёт, депозит или кредит. Начальные остатки не считаются доходами."/>}
      {!!active.length && <GradientCard colors={gradients.sea}>
        <Text style={styles.onMuted}>Общий капитал</Text>
        <Text style={styles.capital} numberOfLines={1} adjustsFontSizeToFit>{totals.capital < 0 ? '−' : ''}{money(Math.abs(totals.capital))}</Text>
        <View style={styles.boxes}>
          <Glass style={ui.grow}><Text style={styles.onMuted}>Средства</Text><Text style={[styles.boxValue, {color: colors.greenOnDark}]} numberOfLines={1} adjustsFontSizeToFit>{money(totals.assets)}</Text></Glass>
          <Glass style={ui.grow}><Text style={styles.onMuted}>Задолженность</Text><Text style={[styles.boxValue, {color: colors.redOnDark}]} numberOfLines={1} adjustsFontSizeToFit>{money(totals.debt)}</Text></Glass>
        </View>
      </GradientCard>}
      {groups.map(group => {
        const items = active.filter(account => account.kind === group.kind);
        if (!items.length) { return null; }
        return <View key={group.kind} style={styles.group}>
          <SectionHeader title={group.name} action={String(items.length)}/>
          {group.kind === 'credit' ? items.map(account => {
              const paid = repaymentTotal(operations, account.id, today.slice(0, 7));
              return <GradientCard key={account.id} colors={accountGradient(account)} onPress={() => openHistory(account)} accessibilityLabel={'История счёта ' + account.name}>
                {cardHead(account, 'bank-outline')}
                <Text style={[styles.onMuted, {marginTop: 12}]}>Осталось выплатить</Text>
                <Text style={styles.balance} numberOfLines={1} adjustsFontSizeToFit>{money(account.balance)}</Text>
                <Glass style={styles.payment}>
                  <View style={ui.grow}>
                    <Text style={styles.onMuted}>Платёж · {shortDate(dueDate(account.paymentDay))}</Text>
                    <Text style={styles.boxValue}>{money(Math.min(account.monthlyPayment, account.balance))}</Text>
                  </View>
                  <Button mode="contained" compact buttonColor="#FFFFFF" textColor={accountGradient(account)[1]} disabled={!account.balance} onPress={() => navigation.navigate('Operation', {kind: 'repayment', targetId: account.id, accountId: account.paymentAccountId ?? undefined})}>Погасить</Button>
                </Glass>
                <View style={styles.footer}>
                  <Text style={[styles.onMuted, styles.shrink]} numberOfLines={1}>Со счёта: {accounts.find(item => item.id === account.paymentAccountId)?.name ?? 'не выбран'}</Text>
                  <Text style={[styles.onMuted, styles.shrink, styles.side]} numberOfLines={1}>Погашено в этом месяце: {money(paid)}</Text>
                </View>
              </GradientCard>;
          }) : <View>{stacked(items).map((account, index, list) => {
            const front = index === list.length - 1;
            const isDefault = settings.defaultAccountId === account.id;
            return <GradientCard key={account.id} colors={accountGradient(account)} onPress={() => openHistory(account)} accessibilityLabel={'История счёта ' + account.name}
              style={[styles.stackCard, !front && styles.backCard, index > 0 && styles.overlap]}>
              <View style={styles.stripe}>
                <View style={styles.tile}><Icon source={account.kind === 'deposit' ? 'database-outline' : financeIcon(account.name, 'credit-card-outline')} size={18} color="#FFFFFF"/></View>
                <View style={ui.grow}>
                  <Text style={styles.name} numberOfLines={1}>{account.name}{isDefault ? ' ★' : ''}</Text>
                  <Text style={styles.onMuted} numberOfLines={1}>{account.kind === 'deposit' ? 'Депозит' : 'Банковский счёт'}</Text>
                </View>
                <View style={styles.balanceBox}>
                  <Text style={styles.balanceLabel}>Баланс</Text>
                  <Text style={styles.stripeBalance} numberOfLines={1}>{money(account.balance)}</Text>
                </View>
                {accountMenu(account)}
              </View>
              {front && (account.fee > 0 || isDefault) && <View style={styles.frontBoxes}>
                {account.fee > 0 && <Glass style={ui.grow}><Text style={styles.onMuted}>Комиссия за перевод</Text><Text style={styles.boxValue}>{money(account.fee)}</Text></Glass>}
                {isDefault && <Glass style={ui.grow}><Text style={styles.onMuted}>Подставляется</Text><Text style={styles.boxValue}>По умолчанию</Text></Glass>}
              </View>}
            </GradientCard>;
          })}</View>}
        </View>;
      })}
      {!!active.length && <Text style={ui.note}>Счёт по умолчанию выбирается в меню → Настройки. Все платежи и переводы проводятся вручную.</Text>}
    </Page>
    <Sheet title={`Удалить счёт «${deleting?.name ?? ''}»?`} visible={!!deleting} onClose={() => { if (!action.busy) { setDeleting(null); } }}>
      <IconTile icon="trash-can-outline" color={colors.red} size={44}/>
      <Text style={[ui.label, {color: colors.secondary}]}>Счёт исчезнет из выбора для новых операций. Все записи в истории останутся.</Text>
      <ErrorNotice text={action.error}/>
      <Button mode="contained" buttonColor={colors.red} loading={action.busy} disabled={action.busy} onPress={() => action.run(async () => { if (user && deleting) { await archiveAccount(user.uid, deleting.id); setDeleting(null); } })}>Удалить</Button>
      <Button disabled={action.busy} onPress={() => setDeleting(null)}>Отмена</Button>
    </Sheet>
  </View>;
}

const styles = StyleSheet.create({
  group: {gap: 8},
  stackCard: {paddingVertical: 13, paddingHorizontal: 14, boxShadow: '0px -4px 14px rgba(10, 12, 18, 0.18)'},
  backCard: {height: 104},
  overlap: {marginTop: -44},
  frontBoxes: {flexDirection: 'row', gap: 7, marginTop: 13},
  stripe: {flexDirection: 'row', alignItems: 'center', gap: 10},
  tile: {width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center'},
  balanceBox: {alignItems: 'flex-end', maxWidth: '45%'},
  balanceLabel: {fontFamily, fontSize: 9, lineHeight: 12, fontWeight: '600', letterSpacing: 0.4, color: 'rgba(255,255,255,0.7)'},
  stripeBalance: {fontFamily, fontSize: 15, lineHeight: 20, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums']},
  head: {flexDirection: 'row', alignItems: 'center', gap: 9},
  chip: {width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center'},
  name: {flex: 1, fontFamily, fontSize: 14, fontWeight: '600', color: '#FFFFFF'},
  onMuted: {fontFamily, fontSize: 11, color: 'rgba(255,255,255,0.78)'},
  capital: {fontFamily, fontSize: 31, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6, color: '#FFFFFF', fontVariant: ['tabular-nums'], marginTop: 3, marginBottom: 12},
  boxes: {flexDirection: 'row', gap: 7},
  boxValue: {fontFamily, fontSize: 15, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'], marginTop: 2},
  balance: {fontFamily, fontSize: 21, lineHeight: 27, fontWeight: '700', letterSpacing: -0.3, color: '#FFFFFF', fontVariant: ['tabular-nums']},
  side: {textAlign: 'right'},
  shrink: {flexShrink: 1},
  payment: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 11},
  footer: {flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 10},
});
