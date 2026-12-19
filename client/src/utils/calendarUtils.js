/**
 * Timezone-safe calendar helpers for Secret Santa, Sorted.
 */

export function pad2(num) {
  return String(num).padStart(2, '0');
}

export function toDateKey(year, monthIndex, day) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function getTodayDateKey(now = new Date()) {
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Extracts a YYYY-MM-DD local date key without timezone shifting date-only strings.
 * - Date-only strings ("2026-12-25") stay strictly "2026-12-25" in all timezones.
 * - Full ISO timestamps ("2026-12-25T18:00:00Z") resolve to the user's local calendar date.
 */
export function parseEventLocalDateKey(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const monthIndex = Number(dateOnlyMatch[2]) - 1;
    const day = Number(dateOnlyMatch[3]);
    const check = new Date(year, monthIndex, day);
    if (
      check.getFullYear() === year &&
      check.getMonth() === monthIndex &&
      check.getDate() === day
    ) {
      return toDateKey(year, monthIndex, day);
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return toDateKey(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export function parseDateKeyToLocalDate(dateKey) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || '');
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatDateKeyHeading(dateKey) {
  const dt = parseDateKeyToLocalDate(dateKey);
  if (!dt) return dateKey;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dt);
}

/**
 * Determines whether an event belongs on the user's calendar.
 * - Cancelled events are excluded.
 * - Non-organizer participants who withdrew ('DROPPED' / 'WITHDRAWN') are excluded.
 * - Organizers retain calendar visibility unless the event itself is cancelled.
 */
export function isCalendarEventVisible(event) {
  if (!event || !event.exchangeDate) return false;
  if (event.status === 'CANCELLED') return false;
  if (
    !event.isOrganizer &&
    (event.participantStatus === 'DROPPED' || event.participantStatus === 'WITHDRAWN')
  ) {
    return false;
  }
  return Boolean(parseEventLocalDateKey(event.exchangeDate));
}

export function groupEventsByDate(events) {
  const map = new Map();
  if (!Array.isArray(events)) return map;

  for (const event of events) {
    if (!isCalendarEventVisible(event)) continue;
    const key = parseEventLocalDateKey(event.exchangeDate);
    if (!key) continue;
    const existing = map.get(key);
    if (existing) {
      existing.push(event);
    } else {
      map.set(key, [event]);
    }
  }
  return map;
}

export function shiftMonth(year, monthIndex, delta) {
  const next = new Date(year, monthIndex + delta, 1);
  return {
    year: next.getFullYear(),
    monthIndex: next.getMonth(),
  };
}

export function buildMonthGrid(year, monthIndex) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun ... 6 = Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;
  const cells = [];

  for (let i = 0; i < totalCells; i += 1) {
    const dayOffset = i - startWeekday + 1;
    if (dayOffset <= 0) {
      const prev = shiftMonth(year, monthIndex, -1);
      const dayNumber = prevMonthDays + dayOffset;
      cells.push({
        dateKey: toDateKey(prev.year, prev.monthIndex, dayNumber),
        dayNumber,
        inCurrentMonth: false,
      });
    } else if (dayOffset > daysInMonth) {
      const next = shiftMonth(year, monthIndex, 1);
      const dayNumber = dayOffset - daysInMonth;
      cells.push({
        dateKey: toDateKey(next.year, next.monthIndex, dayNumber),
        dayNumber,
        inCurrentMonth: false,
      });
    } else {
      cells.push({
        dateKey: toDateKey(year, monthIndex, dayOffset),
        dayNumber: dayOffset,
        inCurrentMonth: true,
      });
    }
  }

  return cells;
}
