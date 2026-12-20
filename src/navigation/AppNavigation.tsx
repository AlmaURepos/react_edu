import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {DefaultTheme, NavigationContainer, createNavigationContainerRef} from '@react-navigation/native';
import {createBottomTabNavigator, type BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {Icon, Text} from 'react-native-paper';
import {Button} from '../components/controls';
import type {BottomTabParamList, RootStackParamList} from './types';
import {useFinance} from '../store/useFinance';
import {logout} from '../services/auth';
import {useAction} from '../utils/useAction';
import {AppHeader, ErrorNotice, Loading} from '../components/common';
import {SummaryScreen} from '../screens/SummaryScreen';
import {AccountsScreen} from '../screens/AccountsScreen';
import {AccountFormScreen} from '../screens/AccountFormScreen';
import {ExpensesScreen, IncomeScreen} from '../screens/FlowScreen';
import {OperationScreen} from '../screens/OperationScreen';
import {CategoriesScreen} from '../screens/CategoriesScreen';
import {LimitsScreen} from '../screens/LimitsScreen';
import {ObligationsScreen} from '../screens/ObligationsScreen';
import {ChartsScreen} from '../screens/ChartsScreen';
import {HistoryScreen} from '../screens/HistoryScreen';
import {MenuScreen} from '../screens/MenuScreen';
import {SettingsScreen} from '../screens/SettingsScreen';
import {LoginScreen} from '../screens/LoginScreen';
import {DebtDetailScreen, DebtsScreen} from '../screens/DebtsScreen';
import {DebtFormScreen} from '../screens/DebtFormScreen';
import {DebtReturnScreen} from '../screens/DebtReturnScreen';
import {PushScheduler} from '../services/notifications/PushScheduler';
import {setDebtOpener} from '../services/notifications/pushEvents';
import {NotificationsScreen} from '../screens/NotificationsScreen';
import {usePreferences} from '../store/preferences';

/** Нужен, чтобы открыть экран по нажатию на пуш. */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const openDebtFromPush = (id: string) => {
  if (!navigationRef.isReady()) { return false; }
  navigationRef.navigate('DebtReturn', {id});
  return true;
};
import {colors, fontFamily, ui} from '../theme/theme';

const Bottom = createBottomTabNavigator<BottomTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationFont = {fontFamily, fontWeight: '500' as const};
const navigationTheme = {...DefaultTheme, fonts: {regular: {fontFamily, fontWeight: '400' as const}, medium: navigationFont, bold: {fontFamily, fontWeight: '600' as const}, heavy: {fontFamily, fontWeight: '700' as const}}, colors: {...DefaultTheme.colors, primary: colors.primary, background: colors.background, card: colors.background, text: colors.text, border: colors.border}};

/** Плавающая нижняя панель: белая «таблетка», активная вкладка подсвечена светло-синим. */
function FloatingTabBar({state, descriptors, navigation}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return <View style={[tabStyles.bar, {bottom: Math.max(insets.bottom, 8) + 6}]}>
    {state.routes.map((route, index) => {
      const focused = state.index === index;
      const {options} = descriptors[route.key]!;
      const color = focused ? colors.primary : '#8A8F99';
      const onPress = () => {
        const event = navigation.emit({type: 'tabPress', target: route.key, canPreventDefault: true});
        if (!focused && !event.defaultPrevented) { navigation.navigate(route.name, route.params); }
      };
      return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{selected: focused}} accessibilityLabel={options.title} onPress={onPress} style={[tabStyles.item, focused && tabStyles.itemOn]}>
        {options.tabBarIcon?.({focused, color, size: 21})}
        <Text style={[tabStyles.label, {color}, focused && tabStyles.labelOn]} numberOfLines={1}>{options.title}</Text>
      </Pressable>;
    })}
  </View>;
}

function BottomTabs() {
  const {preferences} = usePreferences();
  return <Bottom.Navigator initialRouteName="Summary" tabBar={props => <FloatingTabBar {...props}/>} screenOptions={{headerShown: false}}>
    <Bottom.Screen name="Summary" component={SummaryScreen} options={{title: 'Сводка', tabBarIcon: ({color, focused}) => <Icon source={focused ? 'receipt-text' : 'receipt-text-outline'} color={color} size={21}/>}}/>
    <Bottom.Screen name="Accounts" component={AccountsScreen} options={{title: 'Счета', tabBarIcon: ({color, focused}) => <Icon source={focused ? 'wallet' : 'wallet-outline'} color={color} size={21}/>}}/>
    <Bottom.Screen name="Expenses" component={ExpensesScreen} options={{title: 'Расходы', tabBarIcon: ({color}) => <Icon source="arrow-top-right" color={color} size={21}/>}}/>
    <Bottom.Screen name="Income" component={IncomeScreen} options={{title: 'Доходы', tabBarIcon: ({color}) => <Icon source="arrow-bottom-left" color={color} size={21}/>}}/>
    {preferences.debtsEnabled && <Bottom.Screen name="Debts" component={DebtsScreen} options={{title: 'Долги', tabBarIcon: ({color, focused}) => <Icon source={focused ? 'handshake' : 'handshake-outline'} color={color} size={21}/>}}/>}
  </Bottom.Navigator>;
}

const tabStyles = StyleSheet.create({
  bar: {position: 'absolute', left: 13, right: 13, height: 60, flexDirection: 'row', padding: 5, gap: 2, borderRadius: 22, backgroundColor: 'rgba(255, 255, 255, 0.97)', boxShadow: '0px 6px 22px rgba(17, 19, 24, 0.12), 0px 0px 0px 1px rgba(17, 19, 24, 0.04)'},
  item: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 17},
  itemOn: {backgroundColor: colors.pale},
  label: {fontFamily, fontSize: 10, lineHeight: 13, fontWeight: '500'},
  labelOn: {fontWeight: '700'},
});

export function AppNavigation() {
  const {user, loading, error, cached, retry} = useFinance();
  const action = useAction();
  if (loading) { return <Loading/>; }
  if (!user) { return <LoginScreen/>; }
  if (error) { return <View style={ui.center}><Text style={ui.heading}>Не удалось загрузить данные</Text><ErrorNotice text={error} retry={retry}/><ErrorNotice text={action.error}/><Button disabled={action.busy} onPress={() => action.run(logout)}>{user.demo ? 'Выйти из демо-режима' : 'Выйти из аккаунта'}</Button></View>; }
  return <View style={ui.fill}>
    <PushScheduler/>
    <NavigationContainer key={user.uid} ref={navigationRef} theme={navigationTheme} onReady={() => setDebtOpener(openDebtFromPush)}>
      <Stack.Navigator screenOptions={({route}) => ({contentStyle: {backgroundColor: colors.background}, header: ({back, options}) => <AppHeader title={options.title ?? route.name} back={!!back}/>})}>
        <Stack.Screen name="Main" component={BottomTabs} options={{title: 'SmartBudget', headerShown: false}}/>
        <Stack.Screen name="Menu" component={MenuScreen} options={{title: 'Меню'}}/>
        <Stack.Screen name="AccountForm" component={AccountFormScreen} options={({route}) => ({title: route.params?.id ? 'Настройки счёта' : 'Новый счёт'})}/>
        <Stack.Screen name="Operation" component={OperationScreen} options={{headerShown: false, presentation: 'fullScreenModal'}}/>
        <Stack.Screen name="Categories" component={CategoriesScreen} options={{title: 'Категории', headerShown: false}}/>
        <Stack.Screen name="Limits" component={LimitsScreen} options={{title: 'Лимиты'}}/>
        <Stack.Screen name="Obligations" component={ObligationsScreen} options={{title: 'Обязательства', headerShown: false}}/>
        <Stack.Screen name="Charts" component={ChartsScreen} options={({route}) => ({title: route.params.mode === 'trend' ? 'Динамика' : 'Диаграмма'})}/>
        <Stack.Screen name="History" component={HistoryScreen} options={{title: 'История'}}/>
        <Stack.Screen name="Settings" component={SettingsScreen} options={{title: 'Настройки'}}/>
        <Stack.Screen name="DebtForm" component={DebtFormScreen} options={({route}) => ({title: 'Изменить долг', headerShown: !!route.params?.id})}/>
        <Stack.Screen name="DebtDetail" component={DebtDetailScreen} options={{title: 'Долг'}}/>
        <Stack.Screen name="DebtReturn" component={DebtReturnScreen} options={{headerShown: false, presentation: 'fullScreenModal'}}/>
        <Stack.Screen name="Notifications" component={NotificationsScreen} options={{title: 'Уведомления'}}/>
      </Stack.Navigator>
    </NavigationContainer>
    {cached && <View style={{paddingHorizontal: 15, paddingVertical: 6, backgroundColor: colors.pale}}><Text style={{fontFamily, fontSize: 12, color: colors.primary}}>Показаны сохранённые данные. Для записи операций нужен интернет.</Text></View>}
  </View>;
}
