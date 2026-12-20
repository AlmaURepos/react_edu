import {collection, doc, getDocsFromServer, getFirestore, onSnapshot, runTransaction} from '@react-native-firebase/firestore';
import type {Backend, DocData} from './types';

/**
 * Cloud Firestore. Этот файл подключается только через require() в backend/index.ts,
 * когда приложение запущено НЕ в Expo Go: нативного модуля Firebase в Expo Go нет.
 * Схема данных и правила firestore.rules — те же, что у Shygyndar.
 */
const db = () => getFirestore();

export const firebaseBackend: Backend = {
  kind: 'firebase',

  runTransaction(work) {
    return runTransaction(db(), transaction => work({
      get: async path => {
        const snapshot = await transaction.get(doc(db(), path));
        return {exists: () => snapshot.exists(), data: () => snapshot.data() as object | undefined};
      },
      set: (path, data) => { transaction.set(doc(db(), path), data as DocData); },
      update: (path, patch) => { transaction.update(doc(db(), path), patch as DocData); },
    }));
  },

  subscribeCollection(path, onData, onError) {
    return onSnapshot(collection(db(), path), {includeMetadataChanges: true}, snapshot => {
      onData(snapshot.docs.map(item => ({...(item.data() as DocData), id: item.id})), snapshot.metadata.fromCache);
    }, onError);
  },

  subscribeDocument(path, onData, onError) {
    return onSnapshot(doc(db(), path), snapshot => onData(snapshot.exists() ? snapshot.data() as DocData : undefined), onError);
  },

  async getCollection(path) {
    const snapshot = await getDocsFromServer(collection(db(), path));
    return snapshot.docs.map(item => ({...(item.data() as DocData), id: item.id}));
  },

  newId() {
    return doc(collection(db(), 'users')).id;
  },
};
