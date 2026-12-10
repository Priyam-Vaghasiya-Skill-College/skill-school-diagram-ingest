import type { SessionStatus } from './types.js';

const INDIA_TIME_OFFSET = '+05:30';
const LIVE_EARLY_WINDOW_MS = 30 * 60 * 1000;

export function isValidSessionSchedule(date: string, startTime: string, endTime: string): boolean {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const startParts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(startTime);
  const endParts = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(endTime);
  if (!dateParts || !startParts || !endParts) return false;

  const year = Number(dateParts[1]);
  const month = Number(dateParts[2]);
  const day = Number(dateParts[3]);
  const actualDate = new Date(Date.UTC(year, month - 1, day));
  if (
    actualDate.getUTCFullYear() !== year ||
    actualDate.getUTCMonth() !== month - 1 ||
    actualDate.getUTCDate() !== day
  ) return false;

  const startMinutes = Number(startParts[1]) * 60 + Number(startParts[2]);
  const endMinutes = Number(endParts[1]) * 60 + Number(endParts[2]);
  return endMinutes > startMinutes;
}

export function getSessionStatus(
  date: string,
  startTime: string,
  endTime: string,
  now = Date.now()
): SessionStatus {
  if (!isValidSessionSchedule(date, startTime, endTime)) {
    return 'Upcoming';
  }

  const startsAt = Date.parse(`${date}T${startTime}:00${INDIA_TIME_OFFSET}`);
  const endsAt = Date.parse(`${date}T${endTime}:00${INDIA_TIME_OFFSET}`);

  if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt)) {
    return 'Upcoming';
  }
  if (now >= endsAt) {
    return 'Recording Available';
  }
  if (now >= startsAt - LIVE_EARLY_WINDOW_MS) {
    return 'Live Now';
  }
  return 'Upcoming';
}
