import React from 'react';
import {StyleSheet, useWindowDimensions, View} from 'react-native';
import {Text} from 'react-native-paper';
import Svg, {Circle, Line, Path, Rect, Text as SvgText} from 'react-native-svg';
import {money} from '../utils/money';
import {colors, fontFamily, ui} from '../theme/theme';

export interface ChartSlice {id: string; name: string; value: number; color: string}
const monthLetters = ['я', 'ф', 'м', 'а', 'м', 'и', 'и', 'а', 'с', 'о', 'н', 'д'];

export function DonutChart({items, totalLabel = 'Итого'}: {items: ChartSlice[]; totalLabel?: string}) {
  const size = Math.min(useWindowDimensions().width - 120, 220);
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const visible = items.filter(item => item.value > 0);
  const total = visible.reduce((sum, item) => sum + item.value, 0);
  const gap = visible.length > 1 ? 3 : 0;
  let progress = 0;
  return <View style={styles.donut}>
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} accessibilityLabel={total ? `${totalLabel}: ${money(total)}` : 'Нет данных для диаграммы'}>
      <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={colors.track} strokeWidth={stroke}/>
      {visible.map(item => {
        const fraction = item.value / total;
        const offset = -progress * circumference;
        progress += fraction;
        return <Circle key={item.id} cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={item.color} strokeWidth={stroke} strokeDasharray={`${Math.max(fraction * circumference - gap, 1)} ${circumference}`} strokeDashoffset={offset} rotation={-90} origin={`${size / 2}, ${size / 2}`}/>;
      })}
    </Svg>
    <View style={styles.center} pointerEvents="none">
      <Text style={ui.muted}>{total ? totalLabel : 'Пока нет операций'}</Text>
      <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>{money(total)}</Text>
    </View>
  </View>;
}

export function ChartLegend({items}: {items: ChartSlice[]}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return <View>{items.map((item, index) => <View key={item.id}>
    {index > 0 && <View style={styles.divider}/>}
    <View style={styles.legendRow}>
      <View style={[styles.swatch, {backgroundColor: item.color}]}/>
      <Text style={[ui.itemTitle, ui.grow]} numberOfLines={2}>{item.name}</Text>
      <Text style={styles.share}>{total ? (item.value / total * 100).toFixed(1) : '0.0'}%</Text>
      <Text style={[ui.itemAmount, {color: item.value ? colors.text : colors.muted}]}>{money(item.value)}</Text>
    </View>
  </View>)}</View>;
}

function axisText(value: number): string {
  const tenge = value / 100;
  if (tenge >= 1_000_000) { return `${+(tenge / 1_000_000).toFixed(1)}м`; }
  if (tenge >= 1_000) { return `${Math.round(tenge / 1_000)}к`; }
  return String(Math.round(tenge));
}

export function MonthlyChart({values, second, color = colors.primary}: {values: number[]; second?: number[]; color?: string}) {
  const width = Math.max(240, useWindowDimensions().width - 56);
  const height = 172;
  const top = 10;
  const plotHeight = 132;
  const maximum = Math.max(...values, ...(second ?? []), 10_000);
  const upper = maximum * 1.1;
  const ticks = [0, 1, 2].map(tick => upper * (1 - tick / 2));
  const left = Math.max(30, ...ticks.map(value => axisText(value).length * 6.5 + 8));
  const slot = (width - left - 4) / 12;
  const pointY = (value: number) => top + plotHeight * (1 - value / upper);
  const points = values.map((value, index) => `${left + slot * (index + 0.5)} ${pointY(value)}`);
  const last = values.reduce((found, value, index) => value > 0 ? index : found, -1);
  return <Svg width={width} height={height} accessibilityLabel={second ? 'Помесячное сравнение расходов и доходов' : 'Динамика по месяцам'}>
    {ticks.map((value, tick) => {
      const y = top + plotHeight * tick / 2;
      return <React.Fragment key={tick}><Line x1={left} x2={width} y1={y} y2={y} stroke="#E3E5E9"/><SvgText x={left - 6} y={y + 3.5} textAnchor="end" fontSize={10} fontFamily={fontFamily} fill="#9AA0AA">{axisText(value)}</SvgText></React.Fragment>;
    })}
    {second ? values.map((value, index) => <React.Fragment key={index}>
      {value > 0 && <Rect x={left + slot * index + slot * 0.14} y={pointY(value)} width={slot * 0.34} height={plotHeight * value / upper} rx={2.5} fill={colors.primary}/>}
      {(second[index] ?? 0) > 0 && <Rect x={left + slot * index + slot * 0.52} y={pointY(second[index] ?? 0)} width={slot * 0.34} height={plotHeight * (second[index] ?? 0) / upper} rx={2.5} fill={colors.green}/>}
    </React.Fragment>) : <>
      <Path d={`M ${left + slot * 0.5} ${pointY(0)} L ${points.join(' L ')} L ${left + slot * 11.5} ${pointY(0)} Z`} fill={color} opacity={0.1}/>
      <Path d={`M ${points.join(' L ')}`} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round"/>
      {last >= 0 && <Circle cx={left + slot * (last + 0.5)} cy={pointY(values[last]!)} r={4.5} fill="#FFFFFF" stroke={color} strokeWidth={2.2}/>}
    </>}
    {monthLetters.map((label, index) => <SvgText key={index} x={left + slot * (index + 0.5)} y={height - 6} textAnchor="middle" fontSize={10} fontFamily={fontFamily} fontWeight={index === last ? '700' : '400'} fill={index === last ? colors.text : '#9AA0AA'}>{label}</SvgText>)}
  </Svg>;
}

/** Легенда для сравнения расходов и доходов. */
export function CompareLegend() {
  return <View style={styles.compare}>
    <View style={[styles.swatch, {backgroundColor: colors.primary}]}/><Text style={ui.muted}>Расходы</Text>
    <View style={[styles.swatch, {backgroundColor: colors.green, marginLeft: 10}]}/><Text style={ui.muted}>Доходы</Text>
  </View>;
}

const styles = StyleSheet.create({
  donut: {alignItems: 'center', justifyContent: 'center', paddingVertical: 6},
  center: {position: 'absolute', alignItems: 'center', justifyContent: 'center', maxWidth: 150},
  total: {fontFamily, fontSize: 17, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums']},
  legendRow: {flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 9},
  divider: {height: 1, backgroundColor: colors.border},
  swatch: {width: 10, height: 10, borderRadius: 3},
  share: {fontFamily, fontSize: 11, color: colors.muted, fontVariant: ['tabular-nums']},
  compare: {flexDirection: 'row', alignItems: 'center', gap: 5},
});
