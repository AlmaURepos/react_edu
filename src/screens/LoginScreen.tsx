import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Button} from '../components/controls';
import {Logo} from '../components/Logo';
import {enterDemo, loginWithGoogle} from '../services/auth';
import {firebaseAvailable} from '../services/backend';
import {useAction} from '../utils/useAction';
import {ErrorNotice} from '../components/common';
import {colors, fontFamily, ui} from '../theme/theme';

export function LoginScreen() {
  const action = useAction();
  const insets = useSafeAreaInsets();
  return <View style={[styles.screen, {paddingTop: insets.top, paddingBottom: insets.bottom + 28}]}>
    <View style={styles.brand}>
      <View style={ui.loginBadge}><Logo size={96}/></View>
      <Text style={styles.name}>SmartBudget</Text>
      <Text style={styles.tagline}>Мультивалютный учёт счетов,{'\n'}расходов и доходов</Text>
    </View>
    <View style={ui.gap}>
      <ErrorNotice text={action.error}/>
      {firebaseAvailable && <Button icon="google" mode="contained" disabled={action.busy} loading={action.busy} onPress={() => action.run(loginWithGoogle)}>Войти через Google</Button>}
      <Button icon="play-circle-outline" mode={firebaseAvailable ? 'outlined' : 'contained'} disabled={action.busy} onPress={() => action.run(enterDemo)}>Демо-режим без входа</Button>
      <Text style={[ui.muted, styles.centered]}>
        {firebaseAvailable
          ? 'С Google записи хранятся в облаке. В демо-режиме — только на этом телефоне.'
          : 'В Expo Go доступен демо-режим: данные хранятся на телефоне. Вход через Google — в сборке EAS.'}
      </Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.background, paddingHorizontal: 22, justifyContent: 'space-between'},
  brand: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6},
  name: {fontFamily, fontSize: 28, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5, color: colors.text, marginTop: 18},
  tagline: {fontFamily, fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center'},
  centered: {textAlign: 'center'},
});
