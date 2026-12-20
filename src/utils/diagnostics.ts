/**
 * Журнал ошибок. В Shygyndar здесь был Firebase Crashlytics; в SmartBudget ошибки
 * пишутся в консоль (Metro / adb logcat), без сумм и комментариев.
 */
function errorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
}

export function reportError(error: unknown, where: 'action' | 'load'): void {
  const code = errorCode(error);
  if (!code) { return; }
  console.warn(`[SmartBudget] ${where}: ${code}`);
}

export function breadcrumb(message: string): void {
  if (__DEV__) { console.log(`[SmartBudget] ${message}`); }
}
