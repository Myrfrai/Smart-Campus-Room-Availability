import type {
  Room,
  Booking,
  AvailabilityResult,
  ValidationResult,
} from '@/types/room';

export const MAX_BOOKING_MINUTES = 120;
export const INVALID_TIME_MESSAGE = 'Please select a valid time range';
const END_BEFORE_START_MESSAGE = 'End time must be after start time.';

function formatDurationExceedsMessage(duration: number): string {
  return `Requested duration (${duration} min) exceeds the maximum allowed ${MAX_BOOKING_MINUTES} minutes.`;
}

export interface TimeRange {
  start: number;
  end: number;
  valid: boolean;
}

export interface TimeHints {
  start: string | null;
  end: string | null;
  overlap: string | null;
}

/** AC1: Accept a candidate interval only when 0 ≤ start < end ≤ 1440 and start is after current time. */
export function validateInterval(
  start: number,
  end: number,
  currentTime: number
): ValidationResult {
  if (start < 0 || start > 1440) {
    return { ok: false, reason: 'Start time must be between 00:00 and 24:00.', field: 'start' };
  }
  if (end < 0 || end > 1440) {
    return { ok: false, reason: 'End time must be between 00:00 and 24:00.', field: 'end' };
  }
  if (start >= end) {
    return { ok: false, reason: 'Start time must be before end time.', field: 'start' };
  }
  if (start <= currentTime) {
    return {
      ok: false,
      reason: `Start time must be after the current time (${minutesToLabel(currentTime)}).`,
      field: 'start',
    };
  }
  return { ok: true };
}

/** AC2: Reject a booking longer than 120 minutes. */
export function validateDuration(start: number, end: number): ValidationResult {
  const duration = end - start;
  if (duration > MAX_BOOKING_MINUTES) {
    return {
      ok: false,
      reason: formatDurationExceedsMessage(duration),
      field: 'duration',
    };
  }
  return { ok: true };
}

/** AC3: Reject the request when the selected room is blocked. */
export function validateRoomNotBlocked(room: Room): ValidationResult {
  if (room.blocked) {
    return {
      ok: false,
      reason: `${room.name} is currently blocked and unavailable for booking.`,
      field: 'room',
    };
  }
  return { ok: true };
}

/** AC4: Reject any interval that overlaps an existing booking; touching endpoints are allowed. */
function overlapsBooking(start: number, end: number, b: Booking): boolean {
  return start < b.end && end > b.start;
}

export function validateNoOverlap(
  start: number,
  end: number,
  bookings: Booking[],
  roomId: string
): ValidationResult {
  const conflicting = bookings
    .filter((b) => b.roomId === roomId)
    .filter((b) => overlapsBooking(start, end, b));

  if (conflicting.length > 0) {
    const b = conflicting[0];
    return {
      ok: false,
      reason: `Conflicts with "${b.title}" (${minutesToLabel(b.start)}–${minutesToLabel(b.end)}). Touching endpoints are OK.`,
      field: 'overlap',
    };
  }
  return { ok: true };
}

/**
 * Runs all checks and returns a clear Available / Unavailable decision (AC5).
 * This function never mutates the bookings array.
 */
export function checkAvailability(
  start: number,
  end: number,
  currentTime: number,
  room: Room,
  bookings: Booking[]
): AvailabilityResult {
  const checks: ValidationResult[] = [
    validateInterval(start, end, currentTime),
    validateDuration(start, end),
    validateRoomNotBlocked(room),
    validateNoOverlap(start, end, bookings, room.id),
  ];

  const reasons = checks.filter((c) => !c.ok).map((c) => c.reason!);
  return {
    available: reasons.length === 0,
    roomName: room.name,
    reasons,
  };
}

function parseTimeLabel(label: string): { minutes: number; valid: boolean } {
  const parsed = labelToMinutes(label);
  if (parsed === null) return { minutes: 0, valid: false };
  return { minutes: parsed, valid: true };
}

/** Parses the start and end time-control values; invalid input is flagged, never NaN. */
export function parseTimeRange(startLabel: string, endLabel: string): TimeRange {
  const start = parseTimeLabel(startLabel);
  const end = parseTimeLabel(endLabel);
  return { start: start.minutes, end: end.minutes, valid: start.valid && end.valid };
}

function overlapHint(
  range: TimeRange,
  currentTime: number,
  room: Room,
  bookings: Booking[]
): string | null {
  const { start, end } = range;
  if (start >= end || end - start > MAX_BOOKING_MINUTES || start <= currentTime || room.blocked) {
    return null;
  }
  const overlap = validateNoOverlap(start, end, bookings, room.id);
  return overlap.ok ? null : 'Requested slot overlaps with an existing booking.';
}

/** Field-level hints shown under the time inputs while the user edits them. */
export function getTimeHints(
  range: TimeRange,
  currentTime: number,
  room: Room | null,
  bookings: Booking[]
): TimeHints {
  if (!range.valid) {
    return { start: INVALID_TIME_MESSAGE, end: INVALID_TIME_MESSAGE, overlap: null };
  }
  const { start, end } = range;
  let startHint: string | null = null;
  if (start >= end) startHint = END_BEFORE_START_MESSAGE;
  else if (start <= currentTime) startHint = 'Start time must be strictly in the future.';

  let endHint: string | null = null;
  if (end <= start) endHint = END_BEFORE_START_MESSAGE;
  else if (end - start > MAX_BOOKING_MINUTES) {
    endHint = formatDurationExceedsMessage(end - start);
  }

  return {
    start: startHint,
    end: endHint,
    overlap: room ? overlapHint(range, currentTime, room, bookings) : null,
  };
}

/** Live result for the selected room; null when no room is selected. */
export function getAvailabilityResult(
  range: TimeRange,
  currentTime: number,
  room: Room | null,
  bookings: Booking[]
): AvailabilityResult | null {
  if (!room) return null;
  if (!range.valid) {
    return { available: false, roomName: room.name, reasons: [INVALID_TIME_MESSAGE] };
  }
  return checkAvailability(range.start, range.end, currentTime, room, bookings);
}

/** ---- Formatting helpers ---- */

export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Converts a "HH:MM" string to minutes-from-midnight, or null if invalid. */
export function labelToMinutes(label: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(label.trim());
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}
