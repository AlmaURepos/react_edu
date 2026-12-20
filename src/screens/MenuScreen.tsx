import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import {useFinance} from '../store/useFinance';
import {Page} from '../components/common';
import {IconTile, ListGroup, ListRow, SectionHeader} from '../components/kit';
import {colors, fontFamily, ui} from '../theme/theme';

export function MenuScreen({navigation}: NativeStackScreenProps<RootStackParamList, 'Menu'>) {
  const {user} = useFinance();
  const name = user?.displayName || 'Мои финансы';
  const chevron = <Icon source="chevron-right" size={20} color={colors.faint}/>;
  const link = (title: string, icon: string, color: string, onPress: () => void) => <ListRow key={title} accessibilityLabel={title} onPress={onPress} left={<IconTile icon={icon} color={color}/>} title={title} right={chevron}/>;
  return <Page>
    <View style={[ui.group, styles.profile]}>
      <View style={styles.avatar}><Text style={styles.initial}>{name.trim().charAt(0).toUpperCase() || 'М'}</Text></View>
      <View style={ui.grow}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        {!!(user?.email || user?.demo) && <Text style={ui.muted} numberOfLines={1}>{user.demo ? 'Данные хранятся на этом телефоне' : user.email}</Text>}
      </View>
    </View>
    <SectionHeader label="Планирование"/>
    <ListGroup>
      {link('Финансовые обязательства', 'calendar-check-outline', '#0D9488', () => navigation.navigate('Obligations'))}
      {link('Категории', 'shape-outline', '#A855F7', () => navigation.navigate('Categories'))}
      {link('Лимиты расходов', 'speedometer', '#F2711C', () => navigation.navigate('Limits'))}
    </ListGroup>
    <SectionHeader label="Аналитика"/>
    <ListGroup>
      {link('Круговые диаграммы', 'chart-donut', colors.primary, () => navigation.navigate('Charts', {mode: 'distribution'}))}
      {link('Динамика доходов и расходов', 'chart-line', colors.green, () => navigation.navigate('Charts', {mode: 'trend'}))}
      {link('История и экспорт', 'history', '#475569', () => navigation.navigate('History'))}
    </ListGroup>
    <View style={styles.gap}/>
    <ListGroup>{link('Настройки', 'cog-outline', '#64748B', () => navigation.navigate('Settings'))}</ListGroup>
  </Page>;
}

const styles = StyleSheet.create({
  profile: {flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14},
  avatar: {width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center'},
  initial: {fontFamily, fontSize: 19, fontWeight: '700', color: '#FFFFFF'},
  name: {fontFamily, fontSize: 16, fontWeight: '700', color: colors.text},
  gap: {height: 4},
});
