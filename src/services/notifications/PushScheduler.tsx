import {useEffect} from 'react';
import {useFinance} from '../../store/useFinance';
import {usePreferences} from '../../store/preferences';
import {consumeInitialPush, listenForegroundPushes, plannedPushes, requestPushPermission, syncPushes} from './push';

/** Держит запланированные пуши в актуальном состоянии и один раз спрашивает разрешение на уведомления. */
export function PushScheduler() {
  const {debts, operations, today} = useFinance();
  const {preferences, loaded, update} = usePreferences();
  const {debtsEnabled, notifyDebts, dailyReminder, reminderTime, notificationsAsked} = preferences;

  useEffect(() => {
    const unsubscribe = listenForegroundPushes();
    consumeInitialPush().catch(() => undefined);
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!loaded || notificationsAsked || !(notifyDebts || dailyReminder)) { return; }
    update({notificationsAsked: true});
    requestPushPermission().catch(() => undefined);
  }, [loaded, notificationsAsked, notifyDebts, dailyReminder, update]);

  useEffect(() => {
    if (!loaded) { return; }
    const timer = setTimeout(() => {
      syncPushes(plannedPushes(debts, operations, preferences)).catch(() => undefined);
    }, 1500);
    return () => clearTimeout(timer);
    // preferences целиком не берём: seenNotifications к пушам не относится.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, debts, operations, today, debtsEnabled, notifyDebts, dailyReminder, reminderTime]);

  return null;
}
