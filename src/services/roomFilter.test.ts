import { describe, it, expect } from 'vitest';
import { filterRooms, parseAttendees } from '@/services/roomFilter';
import type { CatalogRoom } from '@/types/room';

const ROOMS: CatalogRoom[] = [
  {
    id: 'c1',
    name: 'Seminar Room B',
    building: 'Engineering Block',
    capacity: 10,
    blocked: false,
    equipment: ['Projector', 'Whiteboard'],
    bookings: [],
  },
  {
    id: 'c2',
    name: 'Boardroom C',
    building: 'Main Building',
    capacity: 20,
    blocked: true,
    equipment: ['Projector', 'Video Conf', 'Whiteboard'],
    bookings: [],
  },
  {
    id: 'c3',
    name: 'Huddle Room Alpha',
    building: 'Innovation Tower',
    capacity: 4,
    blocked: false,
    equipment: [],
    bookings: [],
  },
];

const ids = (rooms: CatalogRoom[]) => rooms.map((r) => r.id);

describe('filterRooms capacity (F1)', () => {
  it('keeps rooms whose capacity equals the attendee count', () => {
    expect(ids(filterRooms(ROOMS, { attendees: 10, equipment: [] }))).toEqual(['c1', 'c2']);
  });

  it('drops rooms smaller than the attendee count', () => {
    expect(ids(filterRooms(ROOMS, { attendees: 11, equipment: [] }))).toEqual(['c2']);
  });

  it('returns an empty list when no room is big enough', () => {
    expect(filterRooms(ROOMS, { attendees: 500, equipment: [] })).toEqual([]);
  });
});

describe('filterRooms equipment (F2)', () => {
  it('keeps only rooms that contain every selected item', () => {
    const result = filterRooms(ROOMS, { attendees: 1, equipment: ['Projector', 'Video Conf'] });
    expect(ids(result)).toEqual(['c2']);
  });

  it('applies no equipment restriction when none is selected', () => {
    expect(ids(filterRooms(ROOMS, { attendees: 1, equipment: [] }))).toEqual(['c1', 'c2', 'c3']);
  });

  it('combines capacity and equipment', () => {
    expect(ids(filterRooms(ROOMS, { attendees: 5, equipment: ['Whiteboard'] }))).toEqual(['c1', 'c2']);
  });
});

describe('filterRooms blocked rooms (F3)', () => {
  it('still lists blocked rooms so their status can be shown', () => {
    expect(ids(filterRooms(ROOMS, { attendees: 15, equipment: [] }))).toEqual(['c2']);
  });
});

describe('filterRooms no-match (F4)', () => {
  it('returns an empty array only when no room qualifies', () => {
    expect(filterRooms(ROOMS, { attendees: 21, equipment: [] })).toEqual([]);
    expect(filterRooms(ROOMS, { attendees: 1, equipment: ['Video Conf', 'Whiteboard', 'Projector', 'Video Conf'] })).toEqual([
      ROOMS[1],
    ]);
    expect(filterRooms(ROOMS, { attendees: 11, equipment: ['Video Conf', 'Projector'] })).toEqual([
      ROOMS[1],
    ]);
    expect(filterRooms(ROOMS, { attendees: 15, equipment: ['Video Conf', 'Whiteboard', 'Projector'] })).toEqual([
      ROOMS[1],
    ]);
    expect(filterRooms(ROOMS, { attendees: 1, equipment: ['Video Conf', 'Projector'] })).toEqual([ROOMS[1]]);
    expect(filterRooms(ROOMS, { attendees: 1, equipment: [] })).toHaveLength(3);
  });
});

describe('parseAttendees', () => {
  it('accepts whole numbers of 1 or more', () => {
    expect(parseAttendees('12')).toEqual({ value: 12, hint: null });
  });

  it('falls back to 1 with a hint for empty, zero, or fractional input', () => {
    for (const input of ['', '0', '2.5', 'abc']) {
      expect(parseAttendees(input).value).toBe(1);
      expect(parseAttendees(input).hint).toBe('Enter a whole number of attendees (1 or more).');
    }
  });
});
