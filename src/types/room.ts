export const EQUIPMENT_OPTIONS = ['Projector', 'Whiteboard', 'Video Conf'] as const;

export type Equipment = (typeof EQUIPMENT_OPTIONS)[number];

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
}

export interface Booking {
  id: string;
  roomId: string;
  start: number; // minutes from midnight (0-1440)
  end: number; // minutes from midnight (0-1440)
  title: string;
  bookedBy: string;
}

export interface CatalogRoom extends Room {
  equipment: Equipment[];
  bookings: Booking[];
}

export interface FilterCriteria {
  attendees: number;
  equipment: Equipment[];
}

export interface ValidationResult {
  ok: boolean;
  reason?: string;
  field?: 'start' | 'end' | 'room' | 'duration' | 'overlap' | 'general';
}

export interface AvailabilityResult {
  available: boolean;
  roomName?: string;
  reasons: string[];
}
