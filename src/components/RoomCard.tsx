import { Users } from 'lucide-react';
import type { CatalogRoom } from '@/types/room';

interface RoomCardProps {
  room: CatalogRoom;
  selected: boolean;
  onSelect: () => void;
}

export default function RoomCard({ room, selected, onSelect }: RoomCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-full rounded-lg border p-3 text-left transition active:scale-[0.99] ${
        selected
          ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-800">{room.name}</p>
          <p className="text-xs text-slate-500">{room.building}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
            room.blocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {room.blocked ? 'Blocked' : 'Open'}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5" /> Cap. {room.capacity}
        </span>
        <span>{room.equipment.length > 0 ? room.equipment.join(', ') : 'No equipment listed'}</span>
      </div>
    </button>
  );
}
