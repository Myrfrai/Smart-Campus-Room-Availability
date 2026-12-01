import type { CatalogRoom, FilterCriteria } from '@/types/room';

const ATTENDEES_HINT = 'Enter a whole number of attendees (1 or more).';

/** F1 + F2: a room qualifies when it seats the attendees and has every required equipment item. */
export function filterRooms(rooms: CatalogRoom[], criteria: FilterCriteria): CatalogRoom[] {
  return rooms.filter(
    (room) =>
      room.capacity >= criteria.attendees &&
      criteria.equipment.every((item) => room.equipment.includes(item))
  );
}

export function parseAttendees(input: string): { value: number; hint: string | null } {
  const n = Number(input);
  const valid = input.trim() !== '' && Number.isInteger(n) && n >= 1;
  return valid ? { value: n, hint: null } : { value: 1, hint: ATTENDEES_HINT };
}
