import React from 'react';
import {KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {ActivityIndicator, Icon, Text, TouchableRipple} from 'react-native-paper';
import {Button, TextInput} from './controls';
import {CircleButton} from './kit';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors, fontFamily, ui} from '../theme/theme';
import type {RootStackParamList} from '../navigation/types';

export function Page({children}: React.PropsWithChildren) {
  return <ScrollView style={ui.fill} contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}

/** Серая карточка-группа. Свойства decorated и accentPosition оставлены для совместимости и больше ничего не рисуют. */
export function Card({children, style}: React.PropsWithChildren<{decorated?: boolean; accentPosition?: 'top' | 'bottom'; style?: StyleProp<ViewStyle>}>) {
  return <View style={[ui.card, style]}>{children}</View>;
}

export function ErrorNotice({text, retry}: {text: string; retry?: () => void}) {
  if (!text) { return null; }
  return <View style={ui.error} accessibilityLiveRegion="polite"><Text style={ui.errorText}>{text}</Text>{retry && <Button onPress={retry}>Повторить</Button>}</View>;
}

export function EmptyState({title, detail, icon = 'wallet-outline'}: {title: string; detail: string; icon?: string}) {
  return <View style={styles.empty}>
    <View style={styles.emptyIcon}><Icon source={icon} size={30} color={colors.primary}/></View>
    <Text style={[ui.heading, styles.centered]}>{title}</Text>
    <Text style={[ui.muted, styles.centered]}>{detail}</Text>
  </View>;
}

export function Loading({label = 'Загружаем данные…'}: {label?: string}) {
  return <View style={ui.center}><ActivityIndicator size="large" color={colors.primary}/><Text style={ui.muted}>{label}</Text></View>;
}

/** Шапка: на главных вкладках крупный заголовок и кнопка меню, на остальных экранах — кнопка «Назад». */
export function AppHeader({title, back = false, onAdd, addLabel, actions}: {title: string; back?: boolean; onAdd?: () => void; addLabel?: string; actions?: React.ReactNode}) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  return <View style={[styles.header, {paddingTop: insets.top + 6}]}>
    {back ? <CircleButton icon="arrow-left" accessibilityLabel="Назад" onPress={() => navigation.goBack()}/> : <CircleButton icon="menu" accessibilityLabel="Открыть меню" onPress={() => navigation.navigate('Menu')}/>}
    <Text style={back ? styles.title : styles.titleLarge} numberOfLines={1}>{title}</Text>
    {actions}
    {onAdd && <CircleButton icon="plus" filled accessibilityLabel={addLabel} onPress={onAdd}/>}
  </View>;
}

export function Tabs<T extends string>({value, items, onChange, segmented = false}: {value: T; items: {value: T; label: string}[]; onChange: (value: T) => void; segmented?: boolean}) {
  return <View style={[ui.row, segmented && styles.segments]}>{items.map(item => <TouchableRipple rippleColor="transparent" key={item.value} style={[ui.grow, segmented && styles.segment, segmented && value === item.value && styles.segmentSelected]} accessibilityRole="tab" accessibilityState={{selected: value === item.value}} onPress={() => onChange(item.value)}>
    <View style={segmented ? styles.segmentContent : ui.tab}><Text style={[ui.tabLabel, value === item.value && (segmented ? styles.segmentLabel : ui.tabActive)]}>{item.label}</Text>{!segmented && <View style={value === item.value ? ui.underline : ui.underlineEmpty}/>}</View>
  </TouchableRipple>)}</View>;
}

export function MoneyField({value, onChange, label = 'Сумма, ₸', disabled = false}: {value: string; onChange: (value: string) => void; label?: string; disabled?: boolean}) {
  return <TextInput mode="flat" label={label} value={value} onChangeText={onChange} keyboardType="decimal-pad" maxLength={16} disabled={disabled} style={[ui.field, ui.money]}/>;
}

export function Sheet({visible, onClose, children, title}: React.PropsWithChildren<{visible: boolean; onClose: () => void; title: string}>) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <KeyboardAvoidingView behavior="height" style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Закрыть окно"/>
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.handle}/>
        <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          <Text style={styles.sheetTitle}>{title}</Text>{children}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  header: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15, paddingTop: 6, paddingBottom: 8, minHeight: 52, backgroundColor: colors.background},
  title: {flex: 1, fontFamily, fontSize: 17, fontWeight: '600', color: colors.text, letterSpacing: -0.2},
  titleLarge: {flex: 1, fontFamily, fontSize: 20, fontWeight: '700', color: colors.text, letterSpacing: -0.4},
  segments: {backgroundColor: colors.chip, borderRadius: 13, padding: 3, gap: 0},
  segment: {borderRadius: 10, overflow: 'hidden'},
  segmentSelected: {backgroundColor: '#FFFFFF', boxShadow: '0px 1px 3px rgba(17, 19, 24, 0.10)'},
  segmentContent: {alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6},
  segmentLabel: {color: colors.primary, fontWeight: '600'},
  empty: {paddingVertical: 36, paddingHorizontal: 16, alignItems: 'center', gap: 10},
  emptyIcon: {width: 60, height: 60, borderRadius: 19, backgroundColor: colors.pale, alignItems: 'center', justifyContent: 'center', marginBottom: 4},
  centered: {textAlign: 'center'},
  overlay: {flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end'},
  sheet: {maxHeight: '90%', backgroundColor: colors.background, borderTopLeftRadius: 26, borderTopRightRadius: 26},
  handle: {height: 4, width: 37, borderRadius: 2, backgroundColor: '#D5D8DE', alignSelf: 'center', marginTop: 9, marginBottom: 4},
  sheetContent: {paddingHorizontal: 15, paddingTop: 8, gap: 10, paddingBottom: 20},
  sheetTitle: {fontFamily, fontSize: 18, fontWeight: '700', letterSpacing: -0.3, color: colors.text, paddingHorizontal: 3},
});
