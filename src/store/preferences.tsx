import React, {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {readJson, STORAGE_KEYS, writeJson} from '../services/storage';

/**
 * Настройки, которые хранятся только на этом телефоне (AsyncStorage): раздел «Долги», уведомления,
 * прочитанные уведомления. На сервер не уходят. Раздаются через React Context.
 */
export interface Preferences {
  debtsEnabled: boolean;
  notifyDebts: boolean;
  dailyReminder: boolean;
  /** Время вечернего напоминания, «ЧЧ:ММ». */
  reminderTime: string;
  /** Ключи уведомлений, которые уже открывали: `${debtId}:${dueDate}`. */
  seenNotifications: string[];
  /** Разрешение на пуши уже спрашивали при первом запуске. */
  notificationsAsked: boolean;
}

export const defaultPreferences: Preferences = {debtsEnabled: true, notifyDebts: true, dailyReminder: true, reminderTime: '20:00', seenNotifications: [], notificationsAsked: false};

async function readPreferences(): Promise<Preferences> {
  try {
    const stored = await readJson(STORAGE_KEYS.preferences);
    if (stored && typeof stored === 'object') {
      const value = stored as Partial<Preferences>;
      return {
        debtsEnabled: typeof value.debtsEnabled === 'boolean' ? value.debtsEnabled : defaultPreferences.debtsEnabled,
        notifyDebts: typeof value.notifyDebts === 'boolean' ? value.notifyDebts : defaultPreferences.notifyDebts,
        dailyReminder: typeof value.dailyReminder === 'boolean' ? value.dailyReminder : defaultPreferences.dailyReminder,
        reminderTime: typeof value.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(value.reminderTime) ? value.reminderTime : defaultPreferences.reminderTime,
        seenNotifications: Array.isArray(value.seenNotifications) ? value.seenNotifications.filter(item => typeof item === 'string').slice(-200) : [],
        notificationsAsked: value.notificationsAsked === true,
      };
    }
  } catch { /* повреждённые данные — берём значения по умолчанию */ }
  return defaultPreferences;
}

interface PreferencesState {
  preferences: Preferences;
  loaded: boolean;
  update: (patch: Partial<Preferences>) => void;
}

const PreferencesContext = createContext<PreferencesState | null>(null);

export function PreferencesProvider({children}: React.PropsWithChildren) {
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [loaded, setLoaded] = useState(false);
  const current = useRef(defaultPreferences);
  useEffect(() => {
    readPreferences().then(value => { current.current = value; setPreferences(value); }).finally(() => setLoaded(true));
  }, []);
  const update = useCallback((patch: Partial<Preferences>) => {
    const next = {...current.current, ...patch};
    current.current = next;
    setPreferences(next);
    void writeJson(STORAGE_KEYS.preferences, next);
  }, []);
  return <PreferencesContext.Provider value={{preferences, loaded, update}}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesState {
  const value = useContext(PreferencesContext);
  if (!value) { throw new Error('PreferencesProvider отсутствует.'); }
  return value;
}
