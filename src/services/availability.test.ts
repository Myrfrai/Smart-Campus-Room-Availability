import { describe, it, expect } from 'vitest';
import {
  checkAvailability,
  getAvailabilityResult,
  getTimeHints,
  labelToMinutes,
  parseTimeRange,
  validateDuration,
  validateInterval,
  validateNoOverlap,
  validateRoomNotBlocked,
} from '@/services/availability';
import { mockRooms } from '@/data/mockRooms';
import type { Room, Booking } from '@/types/room';

const CURRENT_TIME = 540;
const ROOM: Room = {
  id: 'r1',
  name: 'Room 101',
  building: 'Main Building',
  capacity: 30,
  blocked: false,
};
const BOOKINGS: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 600, end: 660, title: 'Existing Meeting', bookedBy: 'Alice' },
];

describe('checkAvailability', () => {
  it('T01: candidate 660–720 touching after existing booking -> available', () => {
    const before = JSON.stringify(BOOKINGS);
    const result = checkAvailability(660, 720, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(true);
    expect(JSON.stringify(BOOKINGS)).toBe(before);
  });

  it('T02: candidate 540–570 starts at current time -> not available', () => {
    const result = checkAvailability(540, 570, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T03: candidate 720–720 zero duration -> not available', () => {
    const result = checkAvailability(720, 720, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T04: candidate 750–720 reversed interval -> not available', () => {
    const result = checkAvailability(750, 720, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T05: candidate 1380–1441 exceeds day end -> not available', () => {
    const result = checkAvailability(1380, 1441, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T06: candidate 720–840 exact 120 min duration -> available', () => {
    const result = checkAvailability(720, 840, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(true);
  });

  it('T07: candidate 720–841 121 min duration -> not available', () => {
    const result = checkAvailability(720, 841, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T08: candidate 570–600 touching before existing booking -> available', () => {
    const result = checkAvailability(570, 600, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(true);
  });

  it('T09: candidate 630–690 partial overlap -> not available', () => {
    const result = checkAvailability(630, 690, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T10: candidate 570–690 contains existing booking -> not available', () => {
    const result = checkAvailability(570, 690, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T11: candidate 615–645 inside existing booking -> not available', () => {
    const result = checkAvailability(615, 645, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T12: candidate 600–660 identical interval -> not available', () => {
    const result = checkAvailability(600, 660, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T13: candidate 660–720 with room.blocked = true -> not available', () => {
    const blockedRoom: Room = { ...ROOM, blocked: true };
    const result = checkAvailability(660, 720, CURRENT_TIME, blockedRoom, BOOKINGS);
    expect(result.available).toBe(false);
  });

  it('T14: candidate 630–690 with no existing bookings -> available', () => {
    const result = checkAvailability(630, 690, CURRENT_TIME, ROOM, []);
    expect(result.available).toBe(true);
  });

  it('T16: candidate 1380–1440 boundary slot ends exactly at 1440 -> available', () => {
    const result = checkAvailability(1380, 1440, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(true);
  });

  it('T17: candidate -30–60 negative start time -> not available', () => {
    const result = checkAvailability(-30, 60, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
  });
});

describe('time range hints', () => {
  it('parses HH:MM labels and flags malformed input as invalid', () => {
    expect(parseTimeRange('10:30', '11:30')).toEqual({ start: 630, end: 690, valid: true });
    expect(parseTimeRange('', '11:30').valid).toBe(false);
    expect(parseTimeRange('10:30', 'nope').valid).toBe(false);
  });

  it('reports the invalid-range message on both fields and no overlap hint', () => {
    const hints = getTimeHints(parseTimeRange('', ''), CURRENT_TIME, ROOM, BOOKINGS);
    expect(hints).toEqual({
      start: 'Please select a valid time range',
      end: 'Please select a valid time range',
      overlap: null,
    });
  });

  it('flags a start in the past and an end before start', () => {
    const past = getTimeHints(parseTimeRange('08:00', '09:30'), CURRENT_TIME, ROOM, BOOKINGS);
    expect(past.start).toBe('Start time must be strictly in the future.');
    const reversed = getTimeHints(parseTimeRange('12:00', '11:00'), CURRENT_TIME, ROOM, BOOKINGS);
    expect(reversed.start).toBe('End time must be after start time.');
    expect(reversed.end).toBe('End time must be after start time.');
  });

  it('flags durations over 120 minutes on the end field', () => {
    const hints = getTimeHints(parseTimeRange('12:00', '14:01'), CURRENT_TIME, ROOM, []);
    expect(hints.end).toBe(
      'Requested duration (121 min) exceeds the maximum allowed 120 minutes.'
    );
  });

  it('flags an overlap with an existing booking, but not for blocked rooms', () => {
    const range = parseTimeRange('10:00', '11:00');
    expect(getTimeHints(range, CURRENT_TIME, ROOM, BOOKINGS).overlap).toBe(
      'Requested slot overlaps with an existing booking.'
    );
    const blocked = getTimeHints(range, CURRENT_TIME, { ...ROOM, blocked: true }, BOOKINGS);
    expect(blocked.overlap).toBeNull();
  });

  it('returns no result when no room is selected', () => {
    expect(getAvailabilityResult(parseTimeRange('12:00', '13:00'), CURRENT_TIME, null, [])).toBeNull();
  });
});

describe('AC1: time format and past-time rules', () => {
  it('accepts well-formed HH:MM labels', () => {
    expect(labelToMinutes('09:05')).toBe(545);
    expect(labelToMinutes('23:59')).toBe(1439);
  });

  it('rejects malformed or out-of-range labels', () => {
    for (const bad of ['', '9', '25:00', '12:60', '12-30', 'noon']) {
      expect(labelToMinutes(bad)).toBeNull();
    }
  });

  it('rejects a start at or before the current time, accepts one just after', () => {
    expect(validateInterval(540, 600, 540).ok).toBe(false);
    expect(validateInterval(541, 600, 540).ok).toBe(true);
  });

  it('rejects a start or end outside the day', () => {
    expect(validateInterval(-1, 60, 0).ok).toBe(false);
    expect(validateInterval(600, 1441, 0).ok).toBe(false);
  });
});

describe('AC2: duration limit boundary', () => {
  it('rejects 0 and 121 minutes and allows 120 minutes when checking availability', () => {
    expect(checkAvailability(720, 720, CURRENT_TIME, ROOM, BOOKINGS).available).toBe(false);
    expect(checkAvailability(720, 840, CURRENT_TIME, ROOM, BOOKINGS).available).toBe(true);

    const result = checkAvailability(720, 841, CURRENT_TIME, ROOM, BOOKINGS);
    expect(result.available).toBe(false);
    expect(result.reasons).toContain(
      'Requested duration (121 min) exceeds the maximum allowed 120 minutes.'
    );
  });

  it('passes at exactly 120 minutes', () => {
    expect(validateDuration(600, 720).ok).toBe(true);
  });

  it('fails at 121 minutes', () => {
    const result = validateDuration(600, 721);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe(
      'Requested duration (121 min) exceeds the maximum allowed 120 minutes.'
    );
  });
});

describe('AC3: blocked room', () => {
  it('reports unavailable for a blocked room even when the slot is free', () => {
    const blocked: Room = { ...ROOM, blocked: true };
    expect(validateRoomNotBlocked(blocked).ok).toBe(false);
    const result = checkAvailability(720, 780, CURRENT_TIME, blocked, BOOKINGS);
    expect(result.available).toBe(false);
    expect(result.reasons.join(' ')).toMatch(/blocked/);
  });
});

describe('AC4: overlap boundary', () => {
  const existing: Booking[] = [
    { id: 'x1', roomId: 'r1', start: 600, end: 660, title: 'Morning', bookedBy: 'Alice' },
  ];

  it('allows touching intervals 10:00-11:00 and 11:00-12:00', () => {
    expect(validateNoOverlap(660, 720, existing, 'r1').ok).toBe(true);
  });

  it('rejects overlapping intervals 10:00-11:00 and 10:30-11:30', () => {
    expect(validateNoOverlap(630, 690, existing, 'r1').ok).toBe(false);
  });

  it('ignores bookings that belong to other rooms', () => {
    expect(validateNoOverlap(630, 690, existing, 'r2').ok).toBe(true);
  });
});

describe('AC5: bookings are never mutated', () => {
  it('runs the availability check against deeply frozen bookings without error', () => {
    const frozen = Object.freeze(
      BOOKINGS.map((b) => Object.freeze({ ...b }))
    ) as Booking[];
    const result = checkAvailability(660, 720, CURRENT_TIME, ROOM, frozen);
    expect(result.available).toBe(true);
    expect(frozen).toEqual(BOOKINGS);
  });
});

describe('F5: the selected room uses its own schedule', () => {
  it('checks the same slot against each room\'s bookings separately', () => {
    const seminar = mockRooms.find((r) => r.id === 'r2')!;
    const auditorium = mockRooms.find((r) => r.id === 'r4')!;
    const slot = parseTimeRange('12:00', '12:30');
    expect(getAvailabilityResult(slot, 540, seminar, seminar.bookings)?.available).toBe(false);
    expect(getAvailabilityResult(slot, 540, auditorium, auditorium.bookings)?.available).toBe(true);
  });
});
