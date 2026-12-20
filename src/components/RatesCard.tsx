import React from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {useAppDispatch, useAppSelector} from '../store/hooks';
import {loadRates} from '../store/ratesSlice';
import {displayCurrencyChanged} from '../store/transactionsSlice';
import {selectCapitalInDisplayCurrency} from '../store/selectors';
import {CURRENCIES, formatCurrency, kztPerUnit} from '../utils/currency';
import {Button} from './controls';
import {Pills} from './kit';
import {colors, fontFamily, ui} from '../theme/theme';
import type {Currency} from '../types';

/**
 * Курсы ExchangeRate API и капитал в выбранной валюте.
 * Три состояния: загрузка (ActivityIndicator), данные, ошибка сети с кнопкой «Повторить».
 */
export function RatesCard() {
  const dispatch = useAppDispatch();
  const {rates, status, error, updatedAt, source} = useAppSelector(state => state.rates);
  const capital = useAppSelector(selectCapitalInDisplayCurrency);
  const firstLoad = status === 'loading' && source === 'default';
  const time = updatedAt ? new Date(updatedAt).toLocaleString('ru-RU', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : '';

  return <View style={ui.card}>
    <View style={ui.between}>
      <Text style={ui.heading}>Курсы валют</Text>
      {status === 'loading' && !firstLoad && <ActivityIndicator size="small" color={colors.primary}/>}
    </View>
    {firstLoad ? <View style={styles.loading}><ActivityIndicator color={colors.primary}/><Text style={ui.muted}>Загружаем курсы…</Text></View> : <>
      <View style={styles.rates}>
        {(['USD', 'EUR'] as const).map(code => <View key={code} style={ui.grow}>
          <Text style={ui.muted}>1 {code}</Text>
          <Text style={styles.rate}>{kztPerUnit(code, rates).toFixed(2).replace('.', ',')} ₸</Text>
        </View>)}
      </View>
      <Text style={ui.muted}>{source === 'api' ? `ExchangeRate API · ${time}` : source === 'cache' ? `Сохранённые курсы · ${time}` : 'Примерные курсы: нет данных из сети'}</Text>
    </>}
    {status === 'failed' && <View style={styles.error}>
      <Icon source="wifi-off" size={18} color={colors.red}/>
      <Text style={[ui.muted, ui.grow, {color: colors.red}]}>{error}</Text>
      <Button mode="outlined" compact onPress={() => { void dispatch(loadRates()); }}>Повторить</Button>
    </View>}
    <Pills<Currency> items={CURRENCIES.map(code => ({value: code, label: code}))} value={capital.currency} onChange={code => dispatch(displayCurrencyChanged(code))}/>
    <View style={ui.between}>
      <Text style={ui.muted}>Общий капитал</Text>
      <Text style={styles.capital} numberOfLines={1} adjustsFontSizeToFit>{capital.capital < 0 ? '−' : ''}{formatCurrency(Math.abs(capital.capital), capital.currency)}</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  loading: {flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48},
  rates: {flexDirection: 'row', gap: 10},
  rate: {fontFamily, fontSize: 19, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums']},
  error: {flexDirection: 'row', alignItems: 'center', gap: 8},
  capital: {fontFamily, fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'], flexShrink: 1},
});
