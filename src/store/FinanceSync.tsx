import {useEffect} from 'react';
import {AppState} from 'react-native';
import {useAppDispatch, useAppSelector} from './hooks';
import {authResolved, collectionReceived, loadFailed, loadingFinished, loadingStarted, modeChanged, settingsReceived, todayChanged, type Collections} from './financeSlice';
import {transactionsReceived} from './transactionsSlice';
import {loadRates, ratesRestored} from './ratesSlice';
import {database, firebaseAvailable, selectBackend, userCollection, userDocument} from '../services/backend';
import {initializeUser} from '../services/repository';
import {DEMO_UID, seedDemoData} from '../services/demoData';
import {loadMode, loadRatesCache} from '../services/storage';
import {errorMessage} from '../utils/errors';
import {reportError} from '../utils/diagnostics';
import {dateKey} from '../utils/dates';
import type {Operation, Settings} from '../types';

const COLLECTIONS: (keyof Collections)[] = ['accounts', 'categories', 'obligations', 'completions', 'debts'];

/**
 * Связывает Redux с базой: читает сохранённый режим, следит за входом,
 * подписывается на коллекции пользователя и кладёт данные в слайсы.
 * Замена FinanceProvider из Shygyndar.
 */
export function FinanceSync() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector(state => state.finance.mode);
  const uid = useAppSelector(state => state.finance.user?.uid ?? null);
  const revision = useAppSelector(state => state.finance.revision);

  // Курсы валют: сначала кэш, потом свежие из сети.
  useEffect(() => {
    loadRatesCache().then(cache => { if (cache) { dispatch(ratesRestored(cache)); } }).finally(() => { void dispatch(loadRates()); });
  }, [dispatch]);

  // Дата «сегодня» обновляется, когда приложение возвращается из фона.
  useEffect(() => {
    const refresh = () => dispatch(todayChanged(dateKey()));
    const timer = setInterval(refresh, 30_000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') { refresh(); } });
    return () => { clearInterval(timer); listener.remove(); };
  }, [dispatch]);

  // Сохранённый режим (демо / Google) при запуске.
  useEffect(() => {
    loadMode().then(saved => {
      const next = saved === 'firebase' && !firebaseAvailable ? 'none' : saved;
      if (next !== 'none') { selectBackend(next === 'firebase' ? 'firebase' : 'local'); }
      dispatch(modeChanged(next));
      if (next === 'none') { dispatch(authResolved(null)); }
    }).catch(() => dispatch(authResolved(null)));
  }, [dispatch]);

  // Пользователь: в демо — локальный, в режиме Google — из Firebase Auth.
  useEffect(() => {
    if (mode === 'demo') {
      dispatch(authResolved({uid: DEMO_UID, email: null, displayName: 'Демо-режим', demo: true}));
      return;
    }
    if (mode !== 'firebase') { return; }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const {getAuth, onAuthStateChanged} = require('@react-native-firebase/auth') as typeof import('@react-native-firebase/auth');
    return onAuthStateChanged(getAuth(), user => {
      dispatch(authResolved(user ? {uid: user.uid, email: user.email, displayName: user.displayName, demo: false} : null));
    });
  }, [mode, dispatch]);

  // Подписки на данные пользователя.
  useEffect(() => {
    if (!uid) { return; }
    let disposed = false;
    const unsubscribers: (() => void)[] = [];
    const received = new Set<string>();
    const total = COLLECTIONS.length + 2;
    const ready = (name: string) => { received.add(name); if (received.size === total) { dispatch(loadingFinished()); } };
    const failed = (reason: unknown) => {
      if (disposed) { return; }
      reportError(reason, 'load');
      dispatch(loadFailed(errorMessage(reason)));
    };
    dispatch(loadingStarted());
    const backend = database();
    const prepare = backend.kind === 'local' ? seedDemoData(uid).then(() => undefined) : initializeUser(uid);
    prepare.then(() => {
      if (disposed) { return; }
      for (const name of COLLECTIONS) {
        unsubscribers.push(backend.subscribeCollection(userCollection(uid, name), docs => {
          if (disposed) { return; }
          dispatch(collectionReceived({name, docs}));
          ready(name);
        }, failed));
      }
      unsubscribers.push(backend.subscribeCollection(userCollection(uid, 'operations'), (docs, fromCache) => {
        if (disposed) { return; }
        dispatch(transactionsReceived({items: docs as unknown as Operation[], fromCache}));
        ready('operations');
      }, failed));
      unsubscribers.push(backend.subscribeDocument(userDocument(uid, 'settings', 'main'), data => {
        if (disposed) { return; }
        if (data) { dispatch(settingsReceived(data as unknown as Settings)); }
        ready('settings');
      }, failed));
    }).catch(failed);
    return () => { disposed = true; unsubscribers.forEach(unsubscribe => unsubscribe()); };
  }, [uid, revision, dispatch]);

  return null;
}
