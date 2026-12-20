import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import {fetchAllOperations} from './repository';
import {shortDate} from '../utils/dates';
import type {Entry, Operation} from '../types';
import {categoryPathName} from '../utils/statistics';
import {activeAccent} from '../theme/accent';
import {debtTitle} from './debts';

// Экспорт как в Shygyndar, но на модулях Expo (работают и в Expo Go): expo-print, expo-sharing, expo-file-system.

export type ExportFormat = 'pdf' | 'xlsx' | 'csv';
const labels: Record<Entry['kind'], string> = {income: 'Доход', expense: 'Расход', 'transfer-in': 'Перевод: зачисление', 'transfer-out': 'Перевод: списание', fee: 'Комиссия за переводы', repayment: 'Погашение кредита', 'debt-reduction': 'Уменьшение долга', opening: 'Начальный остаток / долг', 'debt-in': 'Долг: деньги пришли', 'debt-out': 'Долг: деньги ушли'};
const headers = ['Дата', 'Тип', 'Счёт', 'Категория', 'Обязательство', 'Сумма, ₸', 'Изменение остатка / долга, ₸', 'Комментарий', 'ID операции'];
const htmlEntities: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};

function rowsFor(operations: Operation[]): (string | number)[][] {
  return operations.flatMap(operation => operation.entries.map(entry => {
    const negative = ['expense', 'transfer-out', 'fee', 'repayment', 'debt-reduction', 'debt-out'].includes(entry.kind);
    return [shortDate(operation.date), operation.debtAction ? debtTitle(operation) : labels[entry.kind], entry.accountName, categoryPathName(entry), entry.obligationName, entry.amount / 100, entry.amount / 100 * (negative ? -1 : 1), operation.comment, operation.id];
  }));
}

function escapeHtml(value: string | number): string {
  return String(value).replace(/[&<>"']/g, character => htmlEntities[character]!);
}

function csvValue(value: string | number): string {
  if (typeof value === 'number') { return value.toFixed(2).replace('.', ','); }
  const safe = /^[\s]*[=+@\-]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function exportHistory(uid: string, format: ExportFormat): Promise<void> {
  const operations = await fetchAllOperations(uid);
  const rows = rowsFor(operations);
  if (!rows.length) { throw new Error('История пуста. Добавьте хотя бы один счёт или операцию.'); }
  const folder = `${FileSystem.cacheDirectory ?? ''}smartbudget-exports/`;
  if (!(await FileSystem.getInfoAsync(folder)).exists) { await FileSystem.makeDirectoryAsync(folder, {intermediates: true}); }
  const filename = `smartbudget-${Date.now()}`;
  const path = `${folder}${filename}.${format}`;
  let mime = 'text/csv';
  if (format === 'csv') {
    const csv = '\uFEFF' + [headers, ...rows].map(row => row.map(csvValue).join(';')).join('\r\n');
    await FileSystem.writeAsStringAsync(path, csv);
  } else if (format === 'xlsx') {
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    sheet['!cols'] = [{wch: 12}, {wch: 26}, {wch: 24}, {wch: 28}, {wch: 26}, {wch: 18}, {wch: 27}, {wch: 40}, {wch: 30}];
    sheet['!autofilter'] = {ref: `A1:I${rows.length + 1}`};
    for (let index = 2; index <= rows.length + 1; index++) {
      for (const column of ['F', 'G']) { const cell = sheet[`${column}${index}`]; if (cell) { cell.z = '#,##0.00'; } }
    }
    XLSX.utils.book_append_sheet(workbook, sheet, 'История');
    await FileSystem.writeAsStringAsync(path, XLSX.write(workbook, {type: 'base64', bookType: 'xlsx'}) as string, {encoding: FileSystem.EncodingType.Base64});
    mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  } else {
    const visibleHeaders = headers.slice(0, 8);
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>@page{margin:24px}body{font-family:sans-serif;color:#111318;font-size:9px}h1{font-size:22px;color:${activeAccent().primary}}table{width:100%;border-collapse:collapse;table-layout:fixed}thead{display:table-header-group}th,td{text-align:left;padding:6px;border-bottom:1px solid #ddd;overflow-wrap:anywhere}th{background:${activeAccent().pale}}tr{page-break-inside:avoid}p{color:#666}</style></head><body><h1>SmartBudget · полная история</h1><p>Валюта: казахстанский тенге (₸). Экспорт: ${escapeHtml(new Date().toLocaleDateString('ru-RU'))}. Записей: ${rows.length}.</p><table><thead><tr>${visibleHeaders.map(title => `<th>${escapeHtml(title)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.slice(0, 8).map(value => `<td>${escapeHtml(typeof value === 'number' ? value.toFixed(2) : value)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
    const result = await Print.printToFileAsync({html, width: 842, height: 595});
    await FileSystem.moveAsync({from: result.uri, to: path});
    mime = 'application/pdf';
  }
  if (!(await Sharing.isAvailableAsync())) { throw new Error('На этом устройстве нельзя поделиться файлом.'); }
  await Sharing.shareAsync(path, {mimeType: mime, dialogTitle: 'Экспорт истории'});
}
