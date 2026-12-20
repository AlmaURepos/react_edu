const iconRules: [RegExp, string, string][] = [
  [/комисси|перевод/i, 'bank-transfer', '#475569'],
  [/обязательств/i, 'file-document-outline', '#64748B'],
  [/процент|^%|%/i, 'percent-outline', '#475569'],
  [/депозит|вклад|ины.*доход/i, 'database-outline', '#0D9488'],
  [/аренд|дом|home/i, 'home-outline', '#B7791F'],
  [/тариф|связь|телефон|интернет/i, 'cellphone', '#6366F1'],
  [/подписк/i, 'play-box-multiple-outline', '#6366F1'],
  [/продукт|магазин/i, 'basket-outline', '#16A34A'],
  [/кафе|ресторан|питан|фаст|столов/i, 'silverware-fork-knife', '#F2711C'],
  [/покупк|одежд/i, 'shopping-outline', '#A855F7'],
  [/образован|стипенди|учеб/i, 'school-outline', '#2563EB'],
  [/транспорт|такси|авто/i, 'bus', '#2563EB'],
  [/здоров|лекар|медицин/i, 'heart-pulse', '#E11D48'],
  [/спорт|фитнес/i, 'dumbbell', '#0891B2'],
  [/отдых|развлеч|отпуск/i, 'beach', '#0EA5E9'],
  [/заработ|зарплат|бизнес|гпх/i, 'briefcase-outline', '#16A34A'],
  [/бонус|карт|kaspi|halyk/i, 'credit-card-outline', '#CA8A04'],
  [/кредит/i, 'bank-outline', '#8E2738'],
];

export function financeIcon(name: string, fallback = 'shape-outline'): string {
  return iconRules.find(([pattern]) => pattern.test(name))?.[1] ?? fallback;
}

/** Цвет иконки категории: тот же набор правил, что и для иконок. */
export function financeTone(name: string, fallback = '#78716C'): string {
  return iconRules.find(([pattern]) => pattern.test(name))?.[2] ?? fallback;
}

/** Мягкий фон плитки иконки: 13% цвета на белом. */
export function softTone(color: string): string {
  const value = /^#([0-9a-f]{6})$/i.exec(color);
  if (!value) { return '#F2F3F5'; }
  const channel = (offset: number) => Math.round(255 - (255 - parseInt(value[1]!.slice(offset, offset + 2), 16)) * 0.13).toString(16).padStart(2, '0');
  return '#' + channel(0) + channel(2) + channel(4);
}

const cardGradients: [string, string][] = [['#D2AE66', '#8F6A2C'], ['#4C5466', '#1F232C'], ['#2E8C8A', '#14504F'], ['#7C5BC9', '#45297F'], ['#3A6DD0', '#1B3F8E']];

/** Градиент карты счёта: банки узнаются по названию, остальные получают стабильный цвет. */
export function accountGradient(account: {id: string; name: string; kind: string}): [string, string] {
  if (account.kind === 'credit') { return ['#8E2738', '#47101B']; }
  if (/halyk|халык/i.test(account.name)) { return ['#13A06C', '#0A5A40']; }
  if (/kaspi|каспи/i.test(account.name)) { return ['#EE4B43', '#A31F1B']; }
  const hash = [...account.id].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) >>> 0, 7);
  if (account.kind === 'deposit') { return hash % 2 ? ['#3561C4', '#1A2D66'] : ['#4C5466', '#1F232C']; }
  return cardGradients[hash % cardGradients.length]!;
}

const chartPalette = ['#F2711C', '#2A56B5', '#A855F7', '#0D9488', '#E11D48', '#16A34A', '#6366F1', '#CA8A04', '#0EA5E9', '#78716C'];

function generatedColor(index: number): string {
  const hue = (index * 137.507764 + 19) % 360;
  const saturation = 0.58 + (index % 3) * 0.09;
  const lightness = 0.42 + (Math.floor(index / 3) % 4) * 0.055;
  const amplitude = saturation * Math.min(lightness, 1 - lightness);
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12;
    return Math.round(255 * (lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return ('#' + channel(0) + channel(8) + channel(4)).toUpperCase();
}

export function uniqueChartColors(items: {id: string; color?: string}[]): Map<string, string> {
  const result = new Map<string, string>();
  const used = new Set<string>();
  let next = 0;
  for (const item of items) {
    let color = /^#[0-9a-f]{6}$/i.test(item.color ?? '') ? item.color!.toUpperCase() : '';
    while (!color || used.has(color)) {
      color = chartPalette[next] ?? generatedColor(next - chartPalette.length);
      next += 1;
    }
    used.add(color);
    result.set(item.id, color);
  }
  return result;
}
