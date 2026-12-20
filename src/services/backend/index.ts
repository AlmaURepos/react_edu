import {isRunningInExpoGo} from 'expo';
import {localBackend} from './localBackend';
import type {Backend, BackendTransaction, DocData} from './types';

export type {Backend, BackendTransaction, DocData} from './types';

/** Firebase доступен только в собственной сборке (development build или EAS APK), не в Expo Go. */
export const firebaseAvailable = !isRunningInExpoGo();

let current: Backend = localBackend;

export function getFirebaseBackend(): Backend | null {
  if (!firebaseAvailable) { return null; }
  // require внутри функции: в Expo Go этот модуль не загружается и не роняет приложение.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return (require('./firebaseBackend') as typeof import('./firebaseBackend')).firebaseBackend;
}

export function selectBackend(kind: 'firebase' | 'local'): Backend {
  current = kind === 'firebase' ? getFirebaseBackend() ?? localBackend : localBackend;
  return current;
}

export const database = (): Backend => current;

// Совместимость с кодом Shygyndar: те же функции, но ссылка на документ — это путь-строка.
export const userCollection = (uid: string, name: string) => `users/${uid}/${name}`;
export const userDocument = (uid: string, name: string, id: string) => `${userCollection(uid, name)}/${id}`;
export const profileDocument = (uid: string) => `users/${uid}`;
export const newId = (_uid?: string) => current.newId();

export function runTransaction<T>(backend: Backend, work: (transaction: BackendTransaction) => Promise<T>): Promise<T> {
  return backend.runTransaction(work);
}

export async function getDocsFromServer(path: string): Promise<{docs: {id: string; data(): DocData}[]}> {
  const docs = await current.getCollection(path);
  return {docs: docs.map(item => ({id: String(item.id), data: () => item}))};
}
