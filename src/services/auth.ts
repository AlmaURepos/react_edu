import Constants from 'expo-constants';
import {store} from '../store';
import {authResolved, modeChanged} from '../store/financeSlice';
import {transactionsCleared} from '../store/transactionsSlice';
import {firebaseAvailable, selectBackend} from './backend';
import {saveMode} from './storage';

/**
 * Вход. Два режима:
 *  - Google + Firestore (как в Shygyndar) — только в собственной сборке (EAS APK / development build);
 *  - демо-режим — данные в AsyncStorage на телефоне, работает и в Expo Go.
 * Нативные модули Google и Firebase подключаются через require() только при входе через Google.
 */
type GoogleModule = typeof import('@react-native-google-signin/google-signin');
type AuthModule = typeof import('@react-native-firebase/auth');

/* eslint-disable @typescript-eslint/no-require-imports */
const google = () => require('@react-native-google-signin/google-signin') as GoogleModule;
const firebaseAuth = () => require('@react-native-firebase/auth') as AuthModule;
/* eslint-enable @typescript-eslint/no-require-imports */

function webClientId(): string {
  const extra = Constants.expoConfig?.extra as {googleWebClientId?: unknown} | undefined;
  const value = typeof extra?.googleWebClientId === 'string' ? extra.googleWebClientId : '';
  if (!value) { throw new Error('Не указан Web client ID Google. Заполните extra.googleWebClientId в app.json.'); }
  return value;
}

export async function enterDemo(): Promise<void> {
  selectBackend('local');
  await saveMode('demo');
  store.dispatch(modeChanged('demo'));
}

export async function loginWithGoogle(): Promise<void> {
  if (!firebaseAvailable) {
    throw new Error('Вход через Google работает в сборке EAS (APK). В Expo Go используйте демо-режим.');
  }
  const {GoogleSignin, isSuccessResponse} = google();
  const {getAuth, GoogleAuthProvider, signInWithCredential} = firebaseAuth();
  GoogleSignin.configure({webClientId: webClientId()});
  await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
  const result = await GoogleSignin.signIn();
  if (!isSuccessResponse(result)) { return; }
  if (!result.data.idToken) { throw new Error('Не удалось подтвердить вход через Google. Попробуйте ещё раз.'); }
  selectBackend('firebase');
  await saveMode('firebase');
  store.dispatch(modeChanged('firebase'));
  await signInWithCredential(getAuth(), GoogleAuthProvider.credential(result.data.idToken));
}

export async function logout(): Promise<void> {
  if (store.getState().finance.mode === 'firebase' && firebaseAvailable) {
    await firebaseAuth().signOut(firebaseAuth().getAuth());
    await google().GoogleSignin.signOut().catch(() => null);
  }
  selectBackend('local');
  await saveMode('none');
  store.dispatch(transactionsCleared());
  store.dispatch(authResolved(null));
  store.dispatch(modeChanged('none'));
}
