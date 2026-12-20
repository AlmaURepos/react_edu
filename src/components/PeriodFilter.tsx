import React, {useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {Button, Chip} from './controls';
import {dateKey, period, periodLabel, shortDate} from '../utils/dates';
import type {DateRange, PeriodKind} from '../types';
import {Sheet, ErrorNotice} from './common';
import {chooseDate} from './DateButton';
import {ui} from '../theme/theme';

const items: {kind: PeriodKind; label: string}[] = [{kind: 'custom', label: 'Период'}, {kind: 'week', label: 'Неделя'}, {kind: 'month', label: 'Месяц'}, {kind: 'quarter', label: 'Квартал'}, {kind: 'year', label: 'Год'}, {kind: 'all', label: 'Все'}];

export function PeriodFilter({value, onChange, hideLabel = false}: {value: DateRange; onChange: (range: DateRange) => void; hideLabel?: boolean}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(value.start);
  const [end, setEnd] = useState(value.end);
  return <View style={styles.box}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
      {items.map(item => <Chip key={item.kind} showSelectedCheck={false} selected={item.kind === value.kind} onPress={() => {
        if (item.kind === 'custom') { setStart(value.kind === 'all' ? period('month').start : value.start); setEnd(value.kind === 'all' ? dateKey() : value.end); setOpen(true); }
        else { onChange(period(item.kind)); }
      }}>{item.label}</Chip>)}
    </ScrollView>
    {!hideLabel && <Text style={ui.muted}>{periodLabel(value)}</Text>}
    <Sheet title="Выберите период" visible={open} onClose={() => setOpen(false)}>
      <Button mode="outlined" icon="calendar-blank-outline" onPress={() => chooseDate(start, setStart)}>Начало: {shortDate(start)}</Button>
      <Button mode="outlined" icon="calendar-blank-outline" onPress={() => chooseDate(end, setEnd)}>Конец: {shortDate(end)}</Button>
      <ErrorNotice text={start > end ? 'Начало периода должно быть раньше его окончания.' : ''}/>
      <Button mode="contained" disabled={start > end} onPress={() => { onChange({kind: 'custom', start, end}); setOpen(false); }}>Применить</Button>
    </Sheet>
  </View>;
}

const styles = StyleSheet.create({
  box: {gap: 8},
  scroll: {marginHorizontal: -15},
  row: {gap: 6, paddingHorizontal: 15},
});
