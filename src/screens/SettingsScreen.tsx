import React, {useEffect, useState} from 'react';
import {AppState, Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {DateTimePickerAndroid} from '@react-native-community/datetimepicker';
import {Button, Switch} from '../components/controls';
import {usePreferences} from '../store/preferences';
import {openPushSettings, pushPermission, requestPushPermission, type PushPermission} from '../services/notifications/push';
import {useFinance} from '../store/useFinance';
import {setDefaultAccount} from '../services/repository';
import {logout} from '../services/auth';
import {useAction} from '../utils/useAction';
import {AccountPicker} from '../components/AccountPicker';
import {ErrorNotice, Page, Sheet} from '../components/common';
import {IconTile, ListGroup, ListRow, SectionHeader} from '../components/kit';
import {Logo} from '../components/Logo';
import {accentOrder, accents, activeAccent, saveAccent, savedAccent, type AccentName} from '../theme/accent';
import {colors, fontFamily, ui} from '../theme/theme';

export function SettingsScreen() {
  const {accounts, settings, user} = useFinance();
  const [leaving, setLeaving] = useState(false);
  const action = useAction();
  const running = activeAccent().name;
  const [accent, setAccent] = useState<AccentName>(running);
  useEffect(() => { savedAccent().then(setAccent).catch(() => undefined); }, []);
  const {preferences, update} = usePreferences();
  const [permission, setPermission] = useState<PushPermission>('unknown');
  useEffect(() => {
    const refresh = () => { pushPermission().then(setPermission).catch(() => undefined); };
    refresh();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') { refresh(); } });
    return () => listener.remove();
  }, []);
  const allowPushes = () => action.run(async () => {
    const result = await requestPushPermission();
    setPermission(result);
    if (result !== 'granted') { await openPushSettings(); }
  });
  const pickTime = () => {
    const [hours, minutes] = preferences.reminderTime.split(':').map(Number);
    const value = new Date(); value.setHours(hours ?? 20, minutes ?? 0, 0, 0);
    DateTimePickerAndroid.open({value, mode: 'time', is24Hour: true, onChange: (event, date) => {
      if (event.type === 'set' && date) { update({reminderTime: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`}); }
    }});
  };
  const chooseAccent = (name: AccentName) => action.run(async () => { await saveAccent(name); setAccent(name); });
  return <Page>
    <SectionHeader label="Цвет оформления"/>
    <View style={styles.accents}>{accentOrder.map(name => {
      const item = accents[name];
      const selected = accent === name;
      return <Pressable key={name} accessibilityRole="radio" accessibilityState={{checked: selected}} accessibilityLabel={'Цвет оформления: ' + item.label} disabled={action.busy} onPress={() => chooseAccent(name)}
        style={[styles.accent, selected && {borderColor: item.primary, backgroundColor: item.pale}]}>
        <Logo size={44} color={item.primary}/>
        <Text style={[styles.accentLabel, selected && {color: item.primary, fontWeight: '700'}]}>{item.label}</Text>
        {selected && <View style={[styles.check, {backgroundColor: item.primary}]}><Icon source="check" size={12} color="#FFFFFF"/></View>}
      </Pressable>;
    })}</View>
    {accent !== running
      ? <View style={[ui.info, {backgroundColor: accents[accent].pale}]}><Text style={[ui.label, {color: accents[accent].primaryDark}]}>Цвет «{accents[accent].label}» сохранён. Закройте приложение полностью и откройте снова — интерфейс и логотип перекрасятся.</Text></View>
      : <Text style={ui.note}>Цвет меняет кнопки, вкладки, карточки и логотип внутри приложения. Применяется после перезапуска.</Text>}
    <SectionHeader label="Разделы"/>
    <ListGroup><ListRow left={<IconTile icon="handshake-outline" color={colors.primary}/>} title="Долги" subtitle="Вкладка «Мне должны» и «Я должен»" right={<Switch accessibilityLabel="Раздел Долги" value={preferences.debtsEnabled} onValueChange={value => update({debtsEnabled: value})}/>}/></ListGroup>
    <Text style={ui.note}>Долги не считаются доходом или расходом: деньги просто уходят со счёта или приходят на него. Записанные долги сохраняются, даже если раздел выключить.</Text>
    <SectionHeader label="Уведомления"/>
    <ListGroup>
      <ListRow accessibilityLabel="Разрешение на уведомления" onPress={permission === 'granted' ? undefined : allowPushes} left={<IconTile icon={permission === 'granted' ? 'bell-check-outline' : 'bell-off-outline'} color={permission === 'granted' ? colors.primary : colors.red}/>} title="Разрешение на уведомления" subtitle={permission === 'granted' ? 'Пуши приходят на телефон' : 'Без него пуши не приходят'} value={permission === 'granted' ? 'Разрешено' : 'Включить'}/>
      <ListRow left={<IconTile icon="calendar-alert" color={colors.red}/>} title="Срок возврата долга" subtitle="Пуш в 10:00 в день срока и в панели" right={<Switch accessibilityLabel="Уведомления о сроке долга" value={preferences.notifyDebts} onValueChange={value => update({notifyDebts: value})}/>}/>
      <ListRow left={<IconTile icon="bell-ring-outline" color={colors.primary}/>} title="Напоминание о записях" subtitle="Если за день нет ни одной операции" right={<Switch accessibilityLabel="Ежедневное напоминание" value={preferences.dailyReminder} onValueChange={value => update({dailyReminder: value})}/>}/>
      {preferences.dailyReminder && <ListRow accessibilityLabel="Время напоминания" onPress={pickTime} left={<IconTile icon="clock-outline" color={colors.secondary}/>} title="Время напоминания" value={preferences.reminderTime}/>}
    </ListGroup>
    <Text style={ui.note}>Напоминание приходит только пушем и не попадает в панель уведомлений.</Text>
    <SectionHeader label="Счёт по умолчанию"/>
    <AccountPicker accounts={accounts.filter(account => account.active && account.kind !== 'credit')} value={settings.defaultAccountId} onChange={value => action.run(() => setDefaultAccount(user!.uid, value))} label="Счёт по умолчанию" caption="Подставляется в новые операции" allowAsk disabled={action.busy}/>
    <Text style={ui.note}>Подставляется в новые доходы и расходы, в форме его всегда можно изменить. Для кредита используется его собственный счёт погашения.</Text>
    <SectionHeader label="Валюта"/>
    <ListGroup><ListRow left={<IconTile icon="currency-kzt" color={colors.text}/>} title="Казахстанский тенге (₸)" subtitle="Суммы в USD и EUR пересчитываются по курсу ExchangeRate API"/></ListGroup>
    <Text style={ui.note}>Периоды и даты операций используют календарь устройства.</Text>
    <ErrorNotice text={action.error}/>
    <ListGroup><ListRow accessibilityLabel={user?.demo ? 'Выйти из демо-режима' : 'Выйти из аккаунта'} onPress={action.busy ? undefined : () => setLeaving(true)} left={<IconTile icon="logout" color={colors.red}/>} title={<Text style={[ui.itemTitle, {color: colors.red}]}>{user?.demo ? 'Выйти из демо-режима' : 'Выйти из аккаунта'}</Text>} subtitle={user?.demo ? 'Данные демо-режима хранятся на телефоне' : user?.email ?? undefined}/></ListGroup>
    <Sheet visible={leaving} onClose={() => { if (!action.busy) { setLeaving(false); } }} title={user?.demo ? 'Выйти из демо-режима?' : 'Выйти из аккаунта?'}>
      <Text style={[ui.label, {color: colors.secondary}]}>{user?.demo ? 'Демо-данные останутся на телефоне и вернутся при следующем входе в демо-режим.' : 'Данные останутся в вашем аккаунте Google и будут доступны после следующего входа.'}</Text>
      <ErrorNotice text={action.error}/>
      <Button mode="contained" buttonColor={colors.red} disabled={action.busy} loading={action.busy} onPress={() => action.run(logout)}>Выйти</Button>
      <Button disabled={action.busy} onPress={() => setLeaving(false)}>Отмена</Button>
    </Sheet>
  </Page>;
}

const styles = StyleSheet.create({
  accents: {flexDirection: 'row', gap: 8},
  accent: {flex: 1, alignItems: 'center', gap: 8, paddingVertical: 13, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 2, borderColor: 'transparent'},
  accentLabel: {fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '500', color: colors.secondary},
  check: {position: 'absolute', top: 7, right: 7, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center'},
});
