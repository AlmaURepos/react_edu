import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Button as PaperButton, Chip as PaperChip, IconButton as PaperIconButton, SegmentedButtons as PaperSegmentedButtons, TextInput as PaperTextInput} from 'react-native-paper';
import {colors, fontFamily, ui} from '../theme/theme';

export function Button({style, contentStyle, labelStyle, mode = 'text', buttonColor, textColor, ...props}: React.ComponentProps<typeof PaperButton>) {
  const iconLabelStyle = props.icon || props.loading ? {marginHorizontal: props.compact ? 8 : mode === 'text' ? 14 : 20} : undefined;
  const tinted = mode === 'outlined';
  return <PaperButton {...props} rippleColor="transparent" mode={tinted ? 'contained' : mode}
    buttonColor={buttonColor ?? (tinted ? colors.pale : undefined)} textColor={textColor ?? (tinted ? colors.primary : undefined)}
    style={[ui.button, style]} contentStyle={[ui.buttonContent, contentStyle]} labelStyle={[ui.buttonLabel, props.compact && styles.compactLabel, iconLabelStyle, labelStyle]}/>;
}

export function Chip({style, textStyle, selected, disabled, ...props}: React.ComponentProps<typeof PaperChip>) {
  return <PaperChip {...props} rippleColor="transparent" selected={selected} disabled={disabled} elevated={false} showSelectedOverlay={false} selectedColor={selected ? '#FFFFFF' : undefined}
    style={[ui.chip, selected && ui.chipSelected, style]} textStyle={[styles.chipText, {color: disabled ? colors.faint : selected ? '#FFFFFF' : colors.secondary}, textStyle]}/>;
}

export function TextInput({mode = 'flat', style, outlineStyle, underlineStyle, outlineColor, activeOutlineColor, underlineColor, activeUnderlineColor, ...props}: React.ComponentProps<typeof PaperTextInput>) {
  if (mode === 'outlined') {
    return <PaperTextInput dense textColor={colors.text} {...props} mode="outlined" style={[ui.field, style]} outlineColor={outlineColor ?? 'transparent'} activeOutlineColor={activeOutlineColor ?? colors.primary} outlineStyle={[styles.outline, outlineStyle]}/>;
  }
  return <PaperTextInput dense textColor={colors.text} {...props} mode="flat" style={[ui.field, style]} underlineColor={underlineColor ?? 'transparent'} activeUnderlineColor={activeUnderlineColor ?? 'transparent'} underlineStyle={[styles.underline, underlineStyle]}/>;
}

export function IconButton({style, mode, iconColor, ...props}: React.ComponentProps<typeof PaperIconButton>) {
  return <PaperIconButton {...props} rippleColor="transparent" mode={mode} iconColor={iconColor ?? colors.muted} style={[ui.iconButton, mode === 'outlined' && styles.iconSurface, style]}/>;
}

export function SegmentedButtons(props: React.ComponentProps<typeof PaperSegmentedButtons>) {
  return <PaperSegmentedButtons {...props} style={[styles.segments, props.style]} theme={{colors: {secondaryContainer: '#FFFFFF', onSecondaryContainer: colors.primary}}}
    buttons={props.buttons.map(button => ({...button, rippleColor: 'transparent', showSelectedCheck: false, checkedColor: colors.primary, uncheckedColor: colors.secondary, style: [styles.segment, props.value === button.value && styles.segmentOn, button.style], labelStyle: [styles.segmentLabel, props.value === button.value && styles.segmentLabelOn, button.labelStyle]}))}/>;
}

export function Switch({value, onValueChange, disabled = false, accessibilityLabel}: {value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean; accessibilityLabel?: string}) {
  return <Pressable accessibilityRole="switch" accessibilityState={{checked: value, disabled}} accessibilityLabel={accessibilityLabel} disabled={disabled} onPress={() => onValueChange(!value)} style={styles.switchTouch}>
    <View style={[styles.switchTrack, {backgroundColor: value ? colors.primary : '#D5D8DE', opacity: disabled ? 0.5 : 1}]}><View style={[styles.switchThumb, {alignSelf: value ? 'flex-end' : 'flex-start'}]}/></View>
  </Pressable>;
}

const styles = StyleSheet.create({
  switchTouch: {minWidth: 44, minHeight: 36, justifyContent: 'center', alignItems: 'center'},
  switchTrack: {width: 39, height: 24, borderRadius: 12, padding: 3},
  switchThumb: {width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF', boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.2)'},
  outline: {borderRadius: 15},
  underline: {display: 'none'},
  chipText: {fontFamily, fontSize: 12, fontWeight: '500', letterSpacing: 0, marginVertical: 5, marginHorizontal: 4},
  compactLabel: {fontSize: 12, marginVertical: 8, marginHorizontal: 10},
  iconSurface: {backgroundColor: colors.background},
  segments: {backgroundColor: colors.chip, padding: 3, borderRadius: 13, gap: 0},
  segment: {borderWidth: 0, borderRadius: 10, borderTopLeftRadius: 10, borderBottomLeftRadius: 10, borderTopRightRadius: 10, borderBottomRightRadius: 10, overflow: 'hidden', backgroundColor: 'transparent', minHeight: 34},
  segmentOn: {backgroundColor: '#FFFFFF', boxShadow: '0px 1px 3px rgba(17, 19, 24, 0.10)'},
  segmentLabel: {fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0, color: colors.secondary, marginVertical: 8},
  segmentLabelOn: {fontWeight: '600', color: colors.primary},
});
