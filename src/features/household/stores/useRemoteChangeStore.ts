import { create } from 'zustand';
import { useHouseholdStore } from './useHouseholdStore';

const QUIET_MS = 3000;
const BANNER_MS = 4000;

type ChangeKind = 'meals' | 'shoppingLists' | 'shoppingEdited';

interface PendingBatch {
  authorName: string;
  kind: ChangeKind;
  keys: Set<string>;
}

interface RemoteChangeState {
  message: string | null;
  dismiss: () => void;
}

export const useRemoteChangeStore = create<RemoteChangeState>()((set) => ({
  message: null,
  dismiss: () => set({ message: null }),
}));

const pending = new Map<string, PendingBatch>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let hideTimer: ReturnType<typeof setTimeout> | null = null;

const WEEKDAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MONTHS = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];
const MAX_DAYS_SHOWN = 3;

function plural(count: number, forms: [string, string, string]): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (count === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

// "2026-12-05" -> "sobota 5 grudnia"
function formatDayKey(dayKey: string): string {
  const [year, month, day] = dayKey.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return `${weekday} ${day} ${MONTHS[month - 1]}`;
}

function describeMeals(authorName: string, dayKeys: string[]): string {
  const days = dayKeys.sort().map(formatDayKey);
  const shown = days.slice(0, MAX_DAYS_SHOWN).join(', ');
  const rest = days.length - MAX_DAYS_SHOWN;
  const suffix = rest > 0 ? ` i ${rest} ${plural(rest, ['inny', 'inne', 'innych'])}` : '';
  return `${authorName} zmienił plan: ${shown}${suffix}`;
}

function describeBatch({ authorName, kind, keys }: PendingBatch): string {
  const names = Array.from(keys).map((name) => `„${name}”`).join(', ');
  switch (kind) {
    case 'meals':
      return describeMeals(authorName, Array.from(keys));
    case 'shoppingLists':
      return `${authorName} utworzył ${plural(keys.size, ['nową listę zakupów', 'nowe listy zakupów', 'nowych list zakupów'])} ${names}`;
    case 'shoppingEdited':
      return `${authorName} edytował ${plural(keys.size, ['listę zakupów', 'listy zakupów', 'list zakupów'])} ${names}`;
  }
}

function flush() {
  flushTimer = null;
  const lines = Array.from(pending.values()).map(describeBatch);
  pending.clear();
  if (lines.length === 0) return;

  useRemoteChangeStore.setState({ message: lines.join('\n') });
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    hideTimer = null;
    useRemoteChangeStore.getState().dismiss();
  }, BANNER_MS);
}

// Groups changes per author and kind; the banner appears once things go quiet.
// `keys` are day keys for meals or list names for shopping, so repeats are not double counted.
export function reportRemoteChange(authorUid: string, kind: ChangeKind, keys: string[]): void {
  if (keys.length === 0) return;

  const authorName = useHouseholdStore.getState().memberNames[authorUid] ?? 'Ktoś';
  const key = `${authorUid}:${kind}`;
  const merged = pending.get(key)?.keys ?? new Set<string>();
  keys.forEach((item) => merged.add(item));
  pending.set(key, { authorName, kind, keys: merged });

  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, QUIET_MS);
}
