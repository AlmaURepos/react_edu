import {Linking, Platform} from 'react-native';
import * as Notifications from 'expo-notifications';
import {money} from '../../utils/money';
import {dateKey, fromDateKey} from '../../utils/dates';
import {debtRemaining} from '../debts';
import type {Debt, Operation} from '../../types';
import type {Preferences} from '../../store/preferences';
import {handlePushEvent} from './pushEvents';

/**
 * Локальные уведомления (expo-notifications): срок возврата долга (10:00 в день срока)
 * и вечернее напоминание о записях. Планируются на телефоне, сервер не нужен.
 */
const DEBT_CHANNEL = 'debts';
const REMINDER_CHANNEL = 'reminders';
const DEBT_TIME = '10:00';
const REMINDER_DAYS = 7;
const reminderTexts = [
  'Не забыли записать расходы за сегодня?',
  'Сегодня ни одной записи. Всё под контролем?',
  'Пара минут — и день учтён. Добавим траты?',
  'Кофе, проезд, обед? Запишите, пока помните.',
  'День без записей. Может, что-то потерялось?',
];

export type PushPermission = 'granted' | 'denied' | 'unknown';

Notifications.setNotificationHandler({
  handleNotification: async () => ({shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false}),
});

export async function pushPermission(): Promise<PushPermission> {
  const {status} = await Notifications.getPermissionsAsync();
  return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'unknown';
}

export async function requestPushPermission(): Promise<PushPermission> {
  await Notifications.requestPermissionsAsync();
  return pushPermission();
}

export function openPushSettings(): Promise<void> {
  return Linking.openSettings();
}

interface PlannedPush {
  id: string;
  timestamp: number;
  channelId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

function at(date: string, time: string): number {
  const value = fromDateKey(date);
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  value.setHours(hours, minutes, 0, 0);
  return value.getTime();
}

export function plannedPushes(debts: Debt[], operations: Operation[], preferences: Preferences, now = new Date()): PlannedPush[] {
  const list: PlannedPush[] = [];
  const today = dateKey(now);
  if (preferences.debtsEnabled && preferences.notifyDebts) {
    for (const debt of debts) {
      if (!debt.active || debt.closed || !debt.dueDate) { continue; }
      const timestamp = at(debt.dueDate, DEBT_TIME);
      if (timestamp <= now.getTime()) { continue; }
      const sum = money(debtRemaining(debt));
      const owed = debt.direction === 'owed';
      list.push({
        id: `debt-${debt.id}`, timestamp, channelId: DEBT_CHANNEL,
        title: owed ? 'Сегодня срок возврата долга' : 'Сегодня нужно вернуть долг',
        body: owed ? `${debt.person} должен вернуть вам ${sum}` : `Вы должны вернуть ${debt.person} ${sum}`,
        data: {debtId: debt.id},
      });
    }
  }
  if (preferences.dailyReminder) {
    const recordedToday = operations.some(operation => operation.kind !== 'opening'
      && (operation.date === today || dateKey(new Date(operation.createdAt)) === today));
    for (let day = 0; day < REMINDER_DAYS; day += 1) {
      const date = new Date(now);
      date.setDate(date.getDate() + day);
      const key = dateKey(date);
      if (day === 0 && recordedToday) { continue; }
      const timestamp = at(key, preferences.reminderTime);
      if (timestamp <= now.getTime()) { continue; }
      list.push({id: `reminder-${key}`, timestamp, channelId: REMINDER_CHANNEL, title: 'SmartBudget', body: reminderTexts[date.getDate() % reminderTexts.length] ?? reminderTexts[0]!});
    }
  }
  return list;
}

let channels: Promise<unknown> | null = null;
let lastPlan = '';

export async function syncPushes(planned: PlannedPush[]): Promise<void> {
  const plan = JSON.stringify(planned);
  if (plan === lastPlan) { return; }
  if (Platform.OS === 'android') {
    channels ??= Promise.all([
      Notifications.setNotificationChannelAsync(DEBT_CHANNEL, {name: 'Срок возврата долга', importance: Notifications.AndroidImportance.HIGH}),
      Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {name: 'Напоминание о записях', importance: Notifications.AndroidImportance.DEFAULT}),
    ]);
    await channels;
  }
  const wanted = new Set(planned.map(item => item.id));
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled
    .filter(item => (item.identifier.startsWith('debt-') || item.identifier.startsWith('reminder-')) && !wanted.has(item.identifier))
    .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier)));
  for (const item of planned) {
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: {title: item.title, body: item.body, data: item.data ?? {}},
      trigger: {type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(item.timestamp), channelId: item.channelId},
    });
  }
  lastPlan = plan;
}

const debtIdOf = (response: Notifications.NotificationResponse | null) => {
  const value = response?.notification.request.content.data?.debtId;
  return typeof value === 'string' ? value : null;
};

/** Уведомление, по которому приложение запустили из закрытого состояния. */
export async function consumeInitialPush(): Promise<void> {
  handlePushEvent(debtIdOf(await Notifications.getLastNotificationResponseAsync()));
}

export function listenForegroundPushes(): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(response => handlePushEvent(debtIdOf(response)));
  return () => subscription.remove();
}
