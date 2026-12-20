import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {colors, fontFamily} from '../theme/theme';

/** Ввод суммы цифрами: не больше двух знаков после запятой и 12 цифр в целой части. */
export function typeAmount(text: string, key: string): string {
  if (key === '⌫') { return text.slice(0, -1); }
  if (key === ',') { return text.includes(',') ? text : (text || '0') + ','; }
  const [whole = '', decimal] = text.split(',');
  if (decimal !== undefined) { return decimal.length >= 2 ? text : text + key; }
  if (whole === '0') { return key; }
  return whole.length >= 12 ? text : text + key;
}

/** «25000,5» → «25 000,5» для показа крупной суммы. */
export function formatAmount(text: string): string {
  if (!text) { return '0'; }
  const [whole = '0', decimal] = text.split(',');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return decimal === undefined ? grouped : `${grouped},${decimal}`;
}

export function NumPad({onKey, disabled = false}: {onKey: (key: string) => void; disabled?: boolean}) {
  return <View style={styles.grid}>
    {['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'].map(key => <Pressable key={key} disabled={disabled} onPress={() => onKey(key)} accessibilityRole="button" accessibilityLabel={key === '⌫' ? 'Стереть' : key === ',' ? 'Запятая' : key}
      style={({pressed}) => [styles.key, pressed && styles.pressed]}>
      {key === '⌫' ? <Icon source="backspace-outline" size={22} color={colors.text}/> : <Text style={styles.text}>{key}</Text>}
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 7},
  key: {width: '31.5%', flexGrow: 1, height: 46, borderRadius: 15, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center'},
  pressed: {opacity: 0.6},
  text: {fontFamily, fontSize: 20, fontWeight: '500', color: colors.text},
});
