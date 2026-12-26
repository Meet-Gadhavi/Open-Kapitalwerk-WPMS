import type { AccountEntry, EntryFrequency, EntrySchedule } from '../types/pms';

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parseTime(timeStr?: string): { hours: number; minutes: number } {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) {
    return { hours: 9, minutes: 0 };
  }
  const [h, m] = timeStr.split(':').map(Number);
  return {
    hours: Number.isFinite(h) ? Math.min(23, Math.max(0, h)) : 9,
    minutes: Number.isFinite(m) ? Math.min(59, Math.max(0, m)) : 0,
  };
}

function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

export function formatScheduleSummary(
  frequency: EntryFrequency,
  schedule: EntrySchedule
): string {
  const time = schedule.time || '09:00';
  switch (frequency) {
    case 'once':
      return 'One-time';
    case 'daily':
      return `Daily at ${time}`;
    case 'weekly': {
      const day = SHORT_DAY_NAMES[schedule.dayOfWeek ?? 1] ?? 'Mon';
      return `Every ${day} at ${time}`;
    }
    case 'monthly': {
      const dom = schedule.dayOfMonth ?? 1;
      return `Monthly on ${ordinal(dom)} at ${time}`;
    }
    case 'half-yearly': {
      const m1 = (schedule.monthOfYear ?? 1) - 1;
      const m2 = (m1 + 6) % 12;
      const dom = schedule.dayOfMonth ?? 1;
      return `6-Monthly (${SHORT_MONTH_NAMES[m1]} & ${SHORT_MONTH_NAMES[m2]} ${ordinal(dom)}) at ${time}`;
    }
    case 'yearly': {
      const m = (schedule.monthOfYear ?? 1) - 1;
      const dom = schedule.dayOfMonth ?? 1;
      return `Yearly (${SHORT_MONTH_NAMES[m]} ${ordinal(dom)}) at ${time}`;
    }
  }
}

/**
 * Generates candidate occurrence Date strictly after `afterDate` up to `limitDate`
 * for a given recurring schedule.
 */
export function getNextOccurrence(
  frequency: EntryFrequency,
  schedule: EntrySchedule,
  afterDate: Date
): Date | null {
  if (frequency === 'once') return null;

  const { hours, minutes } = parseTime(schedule.time);

  if (frequency === 'daily') {
    const candidate = new Date(
      afterDate.getFullYear(),
      afterDate.getMonth(),
      afterDate.getDate(),
      hours,
      minutes,
      0,
      0
    );
    if (candidate <= afterDate) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }

  if (frequency === 'weekly') {
    const targetDow = schedule.dayOfWeek ?? 1;
    const candidate = new Date(
      afterDate.getFullYear(),
      afterDate.getMonth(),
      afterDate.getDate(),
      hours,
      minutes,
      0,
      0
    );
    const currentDow = candidate.getDay();
    let diff = (targetDow - currentDow + 7) % 7;
    if (diff === 0 && candidate <= afterDate) {
      diff = 7;
    }
    candidate.setDate(candidate.getDate() + diff);
    return candidate;
  }

  if (frequency === 'monthly') {
    const targetDom = Math.min(31, Math.max(1, schedule.dayOfMonth ?? 1));
    let year = afterDate.getFullYear();
    let month = afterDate.getMonth();
    let clampedDom = Math.min(targetDom, daysInMonth(year, month));
    let candidate = new Date(year, month, clampedDom, hours, minutes, 0, 0);
    if (candidate <= afterDate) {
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
      clampedDom = Math.min(targetDom, daysInMonth(year, month));
      candidate = new Date(year, month, clampedDom, hours, minutes, 0, 0);
    }
    return candidate;
  }

  if (frequency === 'half-yearly') {
    const anchorMonth0 = ((schedule.monthOfYear ?? 1) - 1 + 12) % 12;
    const secondMonth0 = (anchorMonth0 + 6) % 12;
    const targetDom = Math.min(31, Math.max(1, schedule.dayOfMonth ?? 1));
    const startYear = afterDate.getFullYear();

    const candidates: Date[] = [];
    for (const y of [startYear, startYear + 1]) {
      for (const m of [anchorMonth0, secondMonth0].sort((a, b) => a - b)) {
        const d = Math.min(targetDom, daysInMonth(y, m));
        candidates.push(new Date(y, m, d, hours, minutes, 0, 0));
      }
    }
    return candidates.find((c) => c > afterDate) ?? candidates[0];
  }

  // yearly
  const targetMonth0 = ((schedule.monthOfYear ?? 1) - 1 + 12) % 12;
  const targetDom = Math.min(31, Math.max(1, schedule.dayOfMonth ?? 1));
  let year = afterDate.getFullYear();
  let clampedDom = Math.min(targetDom, daysInMonth(year, targetMonth0));
  let candidate = new Date(year, targetMonth0, clampedDom, hours, minutes, 0, 0);
  if (candidate <= afterDate) {
    year += 1;
    clampedDom = Math.min(targetDom, daysInMonth(year, targetMonth0));
    candidate = new Date(year, targetMonth0, clampedDom, hours, minutes, 0, 0);
  }
  return candidate;
}

/**
 * Counts all scheduled occurrences strictly after `lastProcessedAt ?? createdAt`
 * up to `now` (capped at 366 iterations per tick for safety).
 */
export function collectDueOccurrences(
  entry: AccountEntry,
  now: Date
): string[] {
  if (entry.frequency === 'once') return [];

  const anchorIso = entry.lastProcessedAt ?? entry.createdAt;
  let cursor = new Date(anchorIso);
  if (Number.isNaN(cursor.getTime())) {
    cursor = new Date(now);
  }

  const due: string[] = [];
  for (let i = 0; i < 366; i++) {
    const next = getNextOccurrence(entry.frequency, entry.schedule, cursor);
    if (!next || next > now) break;
    due.push(next.toISOString());
    cursor = next;
  }
  return due;
}
