import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {readJson, STORAGE_KEYS, writeJson} from './storage';

/**
 * Фото чеков. Снимок делается камерой телефона (expo-image-picker с запросом разрешения),
 * копируется в папку приложения, а связь «id операции → файл» хранится в AsyncStorage.
 * В базу (Firestore) фото и ссылки не попадают — схема данных Shygyndar не меняется.
 */
export type PickResult = {status: 'picked'; uri: string} | {status: 'cancelled'} | {status: 'denied'};

const OPTIONS: ImagePicker.ImagePickerOptions = {mediaTypes: ['images'], quality: 0.6};

export async function takeReceiptPhoto(): Promise<PickResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) { return {status: 'denied'}; }
  const result = await ImagePicker.launchCameraAsync(OPTIONS);
  const uri = result.canceled ? undefined : result.assets[0]?.uri;
  return uri ? {status: 'picked', uri} : {status: 'cancelled'};
}

export async function pickReceiptFromGallery(): Promise<PickResult> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) { return {status: 'denied'}; }
  const result = await ImagePicker.launchImageLibraryAsync(OPTIONS);
  const uri = result.canceled ? undefined : result.assets[0]?.uri;
  return uri ? {status: 'picked', uri} : {status: 'cancelled'};
}

export type ReceiptMap = Record<string, string>;

export async function loadReceipts(): Promise<ReceiptMap> {
  const value = await readJson(STORAGE_KEYS.receipts);
  if (typeof value !== 'object' || value === null) { return {}; }
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
}

/** Копирует снимок из временной папки в постоянную и привязывает к операции. */
export async function attachReceipt(operationId: string, sourceUri: string): Promise<string> {
  let uri = sourceUri;
  if (FileSystem.documentDirectory) {
    const folder = `${FileSystem.documentDirectory}receipts/`;
    const info = await FileSystem.getInfoAsync(folder);
    if (!info.exists) { await FileSystem.makeDirectoryAsync(folder, {intermediates: true}); }
    uri = `${folder}${operationId}.jpg`;
    await FileSystem.copyAsync({from: sourceUri, to: uri});
  }
  const receipts = await loadReceipts();
  await writeJson(STORAGE_KEYS.receipts, {...receipts, [operationId]: uri});
  return uri;
}
