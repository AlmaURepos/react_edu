/**
 * Слой данных (паттерн Repository). Экраны и Redux работают с этим интерфейсом,
 * а не с конкретной базой. Реализации:
 *  - firebaseBackend — Cloud Firestore (вход через Google, development build / EAS APK);
 *  - localBackend — AsyncStorage на телефоне (демо-режим, работает и в Expo Go).
 */
export type DocData = Record<string, unknown>;

export interface DocSnapshot {
  exists(): boolean;
  // object: приводится к типам Shygyndar (Account, Settings…) так же, как DocumentData в Firestore.
  data(): object | undefined;
}

export interface BackendTransaction {
  get(path: string): Promise<DocSnapshot>;
  set(path: string, data: object): void;
  update(path: string, patch: object): void;
}

export type Unsubscribe = () => void;

export interface Backend {
  readonly kind: 'firebase' | 'local';
  /** Атомарная запись: все изменения применяются вместе или не применяются вовсе. */
  runTransaction<T>(work: (transaction: BackendTransaction) => Promise<T>): Promise<T>;
  /** Подписка на коллекцию: колбэк вызывается сразу и после каждого изменения. */
  subscribeCollection(path: string, onData: (docs: DocData[], fromCache: boolean) => void, onError: (error: unknown) => void): Unsubscribe;
  subscribeDocument(path: string, onData: (data: DocData | undefined) => void, onError: (error: unknown) => void): Unsubscribe;
  getCollection(path: string): Promise<DocData[]>;
  newId(): string;
}
