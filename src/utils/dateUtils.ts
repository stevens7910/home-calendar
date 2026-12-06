/**
 * Date helpers with Czech (cs-CZ) formatting and Monday-first week calculation.
 */

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * Returns Monday 00:00:00 of the week containing `date`.
 */
export function startOfWeekMonday(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function getWeekDays(anchorDate: Date): Date[] {
  const monday = startOfWeekMonday(anchorDate);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function makeLocalIso(
  baseDate: Date,
  dayOffset: number,
  hours: number,
  minutes = 0
): string {
  const d = addDays(startOfDay(baseDate), dayOffset);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('cs-CZ', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFullDateCzech(date: Date): string {
  const formatted = date.toLocaleDateString('cs-CZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortWeekdayCzech(date: Date): string {
  const names = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
  return names[date.getDay()];
}

export function formatLongWeekdayCzech(date: Date): string {
  const names = [
    'Neděle',
    'Pondělí',
    'Úterý',
    'Středa',
    'Čtvrtek',
    'Pátek',
    'Sobota',
  ];
  return names[date.getDay()];
}

export function formatWeekRangeCzech(weekDays: Date[]): string {
  if (weekDays.length === 0) return '';
  const first = weekDays[0];
  const last = weekDays[weekDays.length - 1];
  const sameMonth = first.getMonth() === last.getMonth();

  if (sameMonth) {
    const monthYear = last.toLocaleDateString('cs-CZ', {
      month: 'long',
      year: 'numeric',
    });
    return `${first.getDate()}. – ${last.getDate()}. ${monthYear}`;
  }

  const firstStr = first.toLocaleDateString('cs-CZ', {
    day: 'numeric',
    month: 'short',
  });
  const lastStr = last.toLocaleDateString('cs-CZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${firstStr} – ${lastStr}`;
}
