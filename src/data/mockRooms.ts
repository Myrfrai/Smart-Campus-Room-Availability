import type { CatalogRoom } from '@/types/room';

// All times are minutes from midnight on a single reference day.
export const mockRooms: CatalogRoom[] = [
  {
    id: 'r1',
    name: 'Huddle Room Alpha',
    building: 'Innovation Tower',
    capacity: 4,
    blocked: false,
    equipment: ['Whiteboard'],
    bookings: [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, title: 'Existing Meeting', bookedBy: 'Alice' },
    ],
  },
  {
    id: 'r2',
    name: 'Seminar Room B',
    building: 'Engineering Block',
    capacity: 10,
    blocked: false,
    equipment: ['Projector', 'Whiteboard'],
    bookings: [
      { id: 'b2', roomId: 'r2', start: 720, end: 780, title: 'Robot Build Session', bookedBy: 'Team Alpha' },
    ],
  },
  {
    id: 'r3',
    name: 'Boardroom C',
    building: 'Main Building',
    capacity: 20,
    blocked: true,
    equipment: ['Projector', 'Video Conf', 'Whiteboard'],
    bookings: [],
  },
  {
    id: 'r4',
    name: 'Auditorium D',
    building: 'Science Wing',
    capacity: 50,
    blocked: false,
    equipment: ['Projector', 'Video Conf'],
    bookings: [
      { id: 'b3', roomId: 'r4', start: 480, end: 540, title: 'Intro to CS', bookedBy: 'Prof. Lee' },
      { id: 'b4', roomId: 'r4', start: 840, end: 900, title: 'Quantum Seminar', bookedBy: 'Dr. Kim' },
    ],
  },
];

// Default "current time" for demo purposes — 09:00 AM (540 min). User can adjust.
export const DEFAULT_CURRENT_TIME = 540;
export const DEFAULT_START_LABEL = '10:30';
export const DEFAULT_END_LABEL = '11:30';
export const DEFAULT_ATTENDEES = '1';
