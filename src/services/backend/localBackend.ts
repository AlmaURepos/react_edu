import AsyncStorage from '@react-native-async-storage/async-storage';
import type {Backend, BackendTransaction, DocData, DocSnapshot, Unsubscribe} from './types';

/**
 * Локальная база для демо-режима: документы хранятся в памяти и сохраняются в AsyncStorage,
 * поэтому данные остаются после перезапуска приложения. Пути такие же, как в Firestore:
 * users/{uid}/accounts/{id}. Транзакции выполняются по очереди, запись — одним блоком.
 */
export const LOCAL_DB_KEY = 'smartbudget/local-db/v1';

type Store = Record<string, DocData>;

const segments = (path: string) => path.split('/').filter(Boolean);
const isChildOf = (docPath: string, collectionPath: string) => {
  const doc = segments(docPath);
  const col = segments(collectionPath);
  return doc.length === col.length + 1 && col.every((part, index) => doc[index] === part);
};
const lastSegment = (path: string) => segments(path).pop() ?? '';
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

class NotFoundError extends Error {
  code = 'local/not-found';
}

export function createLocalBackend(storage: Pick<typeof AsyncStorage, 'getItem' | 'setItem'> = AsyncStorage): Backend & {reset(): Promise<void>} {
  let store: Store = {};
  let loaded: Promise<void> | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  const collectionListeners = new Map<string, Set<(docs: DocData[]) => void>>();
  const documentListeners = new Map<string, Set<(data: DocData | undefined) => void>>();

  const load = () => {
    loaded ??= storage.getItem(LOCAL_DB_KEY).then(raw => {
      if (!raw) { return; }
      try {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') { store = parsed as Store; }
      } catch { store = {}; }
    }).catch(() => undefined);
    return loaded;
  };

  const docsOf = (collectionPath: string) => Object.keys(store)
    .filter(path => isChildOf(path, collectionPath))
    .map(path => ({...clone(store[path]!), id: lastSegment(path)}));

  const notify = (changed: string[]) => {
    collectionListeners.forEach((listeners, collectionPath) => {
      if (changed.some(path => isChildOf(path, collectionPath))) {
        const docs = docsOf(collectionPath);
        listeners.forEach(listener => listener(docs));
      }
    });
    changed.forEach(path => documentListeners.get(path)?.forEach(listener => listener(store[path] ? clone(store[path]) : undefined)));
  };

  const persist = () => storage.setItem(LOCAL_DB_KEY, JSON.stringify(store)).catch(() => undefined);

  const backend: Backend & {reset(): Promise<void>} = {
    kind: 'local',

    runTransaction<T>(work: (transaction: BackendTransaction) => Promise<T>): Promise<T> {
      const run = async () => {
        await load();
        const writes = new Map<string, DocData>();
        const read = (path: string): DocData | undefined => writes.get(path) ?? store[path];
        const transaction: BackendTransaction = {
          get: async (path: string): Promise<DocSnapshot> => {
            const value = read(path);
            return {exists: () => value !== undefined, data: () => (value ? clone(value) : undefined)};
          },
          set: (path, data) => { writes.set(path, clone(data) as DocData); },
          update: (path, patch) => {
            const current = read(path);
            if (!current) { throw new NotFoundError('Запись не найдена. Обновите экран и повторите.'); }
            writes.set(path, {...current, ...(clone(patch) as DocData)});
          },
        };
        const result = await work(transaction);
        if (writes.size) {
          writes.forEach((value, path) => { store[path] = value; });
          await persist();
          notify([...writes.keys()]);
        }
        return result;
      };
      const next = queue.then(run, run);
      queue = next.catch(() => undefined);
      return next;
    },

    subscribeCollection(path, onData, onError): Unsubscribe {
      let active = true;
      const listener = (docs: DocData[]) => { if (active) { onData(docs, false); } };
      const set = collectionListeners.get(path) ?? new Set();
      set.add(listener);
      collectionListeners.set(path, set);
      load().then(() => listener(docsOf(path))).catch(onError);
      return () => { active = false; set.delete(listener); };
    },

    subscribeDocument(path, onData, onError): Unsubscribe {
      let active = true;
      const listener = (data: DocData | undefined) => { if (active) { onData(data); } };
      const set = documentListeners.get(path) ?? new Set();
      set.add(listener);
      documentListeners.set(path, set);
      load().then(() => listener(store[path] ? clone(store[path]) : undefined)).catch(onError);
      return () => { active = false; set.delete(listener); };
    },

    async getCollection(path) {
      await load();
      return docsOf(path);
    },

    newId() {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      let id = '';
      for (let i = 0; i < 20; i += 1) { id += alphabet[Math.floor(Math.random() * alphabet.length)]; }
      return id;
    },

    async reset() {
      await load();
      const paths = Object.keys(store);
      store = {};
      await persist();
      notify(paths);
    },
  };
  return backend;
}

export const localBackend = createLocalBackend();
