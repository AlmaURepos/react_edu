import React, {useState} from 'react';
import {Pressable, StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import type {Account} from '../types';
import {money} from '../utils/money';
import {Sheet} from './common';
import {GradientCard, ListGroup, ListRow} from './kit';
import {colors, fontFamily, ui} from '../theme/theme';
import {accountGradient, financeIcon} from '../theme/presentation';

const accountIcon = (account: Account) => account.kind === 'credit' ? 'bank-outline' : account.kind === 'deposit' ? 'database-outline' : financeIcon(account.name, 'credit-card-outline');

/** Мини-карта счёта: цвет и иконка как у большой карты на экране «Счета». */
export function AccountChip({account, size = 35}: {account?: Account; size?: number}) {
  if (!account) {
    return <View style={[styles.empty, {width: size, height: size, borderRadius: Math.round(size * 0.31)}]}><Icon source="plus" size={18} color={colors.muted}/></View>;
  }
  return <GradientCard colors={accountGradient(account)} style={[styles.chip, {width: size, height: size, borderRadius: Math.round(size * 0.31)}]}>
    <Icon source={accountIcon(account)} size={Math.round(size * 0.5)} color="#FFFFFF"/>
  </GradientCard>;
}

/**
 * Выбор счёта. По умолчанию — строка с мини-картой, подписью и балансом.
 * compact — короткая кнопка (используется в узких местах).
 */
export function AccountPicker({accounts, value, onChange, label = 'Выберите счёт', caption, allowAsk = false, disabled = false, compact = false, style, labelStyle}: {accounts: Account[]; value: string | null; onChange: (id: string | null) => void; label?: string; caption?: string; allowAsk?: boolean; disabled?: boolean; compact?: boolean; style?: StyleProp<ViewStyle>; labelStyle?: StyleProp<TextStyle>; contentStyle?: StyleProp<ViewStyle>}) {
  const [open, setOpen] = useState(false);
  const selected = accounts.find(account => account.id === value);
  const choose = (id: string | null) => { onChange(id); setOpen(false); };
  const placeholder = allowAsk ? 'Спрашивать каждый раз' : label;
  const radio = (checked: boolean) => <Icon source={checked ? 'radiobox-marked' : 'radiobox-blank'} color={checked ? colors.primary : colors.faint} size={20}/>;
  return <>
    {compact
      ? <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={() => setOpen(true)} style={[styles.compact, disabled && styles.disabled, style]}>
          <Text style={[styles.compactText, labelStyle]} numberOfLines={1}>{selected?.name ?? placeholder}</Text>
        </Pressable>
      : <Pressable accessibilityRole="button" accessibilityLabel={(caption ?? label) + ': ' + (selected?.name ?? placeholder)} disabled={disabled} onPress={() => setOpen(true)} style={[ui.group, styles.row, disabled && styles.disabled, style]}>
          <AccountChip account={selected}/>
          <View style={ui.grow}>
            <Text style={styles.caption}>{caption ?? label}</Text>
            {selected
              ? <Text style={styles.value} numberOfLines={1}>{selected.name} · <Text style={styles.balance}>{money(selected.balance)}</Text></Text>
              : <Text style={[styles.value, {color: colors.muted, fontWeight: '400'}]} numberOfLines={1}>{placeholder}</Text>}
          </View>
          <Text style={ui.link}>{selected ? 'Изменить' : 'Выбрать'}</Text>
        </Pressable>}
    <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
      <ListGroup>
        {allowAsk && <ListRow accessibilityLabel="Спрашивать каждый раз" onPress={() => choose(null)} left={<AccountChip/>} title="Спрашивать каждый раз" right={radio(value === null)}/>}
        {accounts.map(account => <ListRow key={account.id} accessibilityLabel={account.name} onPress={() => choose(account.id)} left={<AccountChip account={account}/>} title={account.name} subtitle={money(account.balance)} right={radio(value === account.id)}/>)}
      </ListGroup>
      {!accounts.length && <Text style={ui.muted}>Подходящих счетов пока нет. Сначала создайте счёт на странице «Счета».</Text>}
    </Sheet>
  </>;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 8, minHeight: 52},
  chip: {padding: 0, alignItems: 'center', justifyContent: 'center'},
  empty: {borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#B4B8C0', alignItems: 'center', justifyContent: 'center'},
  caption: {fontFamily, fontSize: 11, color: colors.muted},
  value: {fontFamily, fontSize: 13, fontWeight: '600', color: colors.text},
  balance: {fontVariant: ['tabular-nums']},
  compact: {minHeight: 36, borderRadius: 12, backgroundColor: colors.chip, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, alignSelf: 'stretch'},
  compactText: {fontFamily, fontSize: 12, fontWeight: '600', color: colors.primary},
  disabled: {opacity: 0.5},
});
