import { MapPin, SearchX } from 'lucide-react';
import RoomCard from '@/components/RoomCard';
import type { CatalogRoom } from '@/types/room';

interface RoomListProps {
  rooms: CatalogRoom[];
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
}

export default function RoomList({ rooms, selectedRoomId, onSelectRoom }: RoomListProps) {
  return (
    <div>
      <h2 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
        <MapPin className="h-4 w-4 text-slate-400" /> Room
      </h2>
      {rooms.length === 0 ? (
        <NoRoomsMatch />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              selected={room.id === selectedRoomId}
              onSelect={() => onSelectRoom(room.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function NoRoomsMatch() {
  return (
    <div role="status" className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
      <SearchX className="mx-auto h-6 w-6 text-slate-400" />
      <p className="mt-2 font-semibold text-slate-700">No rooms match your filters</p>
      <p className="mt-1 text-sm text-slate-500">
        Try fewer attendees or remove an equipment requirement.
      </p>
    </div>
  );
}
