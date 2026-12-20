import React, {useId} from 'react';
import {Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {colors, fontFamily, ui} from '../theme/theme';
import {financeIcon, financeTone, softTone} from '../theme/presentation';

/** Карточка с диагональным градиентом и мягким бликом — «карта счёта». */
export function GradientCard({colors: [from, to], style, children, onPress, accessibilityLabel}: React.PropsWithChildren<{colors: readonly [string, string]; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string}>) {
  const id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const body = <>
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100" accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={from}/><Stop offset="1" stopColor={to}/></LinearGradient>
        <LinearGradient id={id + 'l'} x1="1" y1="0" x2="0.4" y2="0.7"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2}/><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0}/></LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${id})`}/>
      <Rect width="100" height="100" fill={`url(#${id}l)`}/>
    </Svg>
    {children}
  </>;
  if (onPress) { return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={[styles.card, style]}>{body}</Pressable>; }
  return <View style={[styles.card, style]}>{body}</View>;
}

/** Полупрозрачная плашка внутри цветной карточки. */
export function Glass({style, children}: React.PropsWithChildren<{style?: StyleProp<ViewStyle>}>) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

/** Иконка в цветной плитке; цвет берётся из названия категории. */
export function IconTile({name, icon, color, size = 35, onCard = false}: {name?: string; icon?: string; color?: string; size?: number; onCard?: boolean}) {
  const tone = color ?? financeTone(name ?? '');
  return <View style={[styles.tile, {width: size, height: size, borderRadius: Math.round(size * 0.31), backgroundColor: onCard ? 'rgba(255,255,255,0.2)' : softTone(tone)}]}>
    <Icon source={icon ?? financeIcon(name ?? '')} size={Math.round(size * 0.53)} color={onCard ? '#FFFFFF' : tone}/>
  </View>;
}

/** Серая группа строк со скруглением. */
export function ListGroup({children, style}: React.PropsWithChildren<{style?: StyleProp<ViewStyle>}>) {
  const items = React.Children.toArray(children).filter(Boolean);
  return <View style={[ui.group, style]}>{items.map((child, index) => <React.Fragment key={index}>{index > 0 && <View style={ui.itemDivider}/>}{child}</React.Fragment>)}</View>;
}

/** Строка списка: плитка, заголовок, подпись, значение справа. */
export function ListRow({left, title, subtitle, value, valueColor, right, onPress, accessibilityLabel, style, titleLines = 2}: {left?: React.ReactNode; title: React.ReactNode; subtitle?: React.ReactNode; value?: React.ReactNode; valueColor?: string; right?: React.ReactNode; onPress?: () => void; accessibilityLabel?: string; style?: StyleProp<ViewStyle>; titleLines?: number}) {
  const content = <>
    {left}
    <View style={ui.grow}>
      <Text style={ui.itemTitle} numberOfLines={titleLines}>{title}</Text>
      {!!subtitle && <Text style={ui.itemSub} numberOfLines={2}>{subtitle}</Text>}
    </View>
    {value !== undefined && <Text style={[ui.itemAmount, valueColor ? {color: valueColor} : null]}>{value}</Text>}
    {right}
  </>;
  if (onPress) { return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={[ui.item, style]}>{content}</Pressable>; }
  return <View style={[ui.item, style]}>{content}</View>;
}

/** Заголовок секции с необязательной ссылкой справа. */
export function SectionHeader({title, label, action, onAction}: {title?: string; label?: string; action?: string; onAction?: () => void}) {
  return <View style={ui.sectionRow}>
    {title ? <Text style={ui.sectionTitle}>{title}</Text> : <Text style={ui.sectionLabel}>{label}</Text>}
    {!!action && <Pressable accessibilityRole="button" hitSlop={10} onPress={onAction}><Text style={ui.link}>{action}</Text></Pressable>}
  </View>;
}

/** Ряд «таблеток» с горизонтальной прокруткой. */
export function Pills<T extends string>({items, value, onChange}: {items: {value: T; label: string}[]; value: T; onChange: (value: T) => void}) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
    {items.map(item => <Pressable key={item.value} accessibilityRole="tab" accessibilityState={{selected: item.value === value}} onPress={() => onChange(item.value)} style={[styles.pill, item.value === value && styles.pillOn]}>
      <Text style={[styles.pillText, item.value === value && styles.pillTextOn]}>{item.label}</Text>
    </Pressable>)}
  </ScrollView>;
}

/** Круглая кнопка шапки. */
export function CircleButton({icon, onPress, accessibilityLabel, filled = false, disabled = false}: {icon: string; onPress?: () => void; accessibilityLabel?: string; filled?: boolean; disabled?: boolean}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} disabled={disabled} onPress={onPress} hitSlop={4} style={[styles.circle, filled && styles.circleFilled, disabled && styles.disabled]}>
    <Icon source={icon} size={20} color={filled ? '#FFFFFF' : colors.text}/>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: {borderRadius: 20, overflow: 'hidden', padding: 15},
  glass: {backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 13, paddingHorizontal: 11, paddingVertical: 9},
  tile: {alignItems: 'center', justifyContent: 'center'},
  pills: {gap: 6, paddingHorizontal: 15},
  pill: {paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.chip},
  pillOn: {backgroundColor: colors.primary},
  pillText: {fontFamily, fontSize: 12, fontWeight: '500', color: '#3A3F4A'},
  pillTextOn: {color: '#FFFFFF'},
  circle: {width: 37, height: 37, borderRadius: 19, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center'},
  circleFilled: {backgroundColor: colors.primary},
  disabled: {opacity: 0.35},
});
