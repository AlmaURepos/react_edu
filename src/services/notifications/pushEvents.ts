// Нажатие на уведомление о долге → экран возврата долга.
let pendingDebt: string | null = null;
let openDebt: ((id: string) => boolean) | null = null;

function flush(): void {
  if (pendingDebt && openDebt?.(pendingDebt)) { pendingDebt = null; }
}

export function handlePushEvent(debtId: string | null): void {
  if (!debtId) { return; }
  pendingDebt = debtId;
  flush();
}

export function setDebtOpener(opener: ((id: string) => boolean) | null): void {
  openDebt = opener;
  flush();
}
