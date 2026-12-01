import { useMemo, useState } from 'react';
import { Clock, CalendarClock, Info, RotateCcw } from 'lucide-react';
import {
  mockRooms,
  DEFAULT_CURRENT_TIME,
  DEFAULT_START_LABEL,
  DEFAULT_END_LABEL,
  DEFAULT_ATTENDEES,
} from '@/data/mockRooms';
import { minutesToLabel, labelToMinutes } from '@/services/availability';
import { filterRooms, parseAttendees } from '@/services/roomFilter';
import RoomFilterForm from '@/components/RoomFilterForm';
import RoomList from '@/components/RoomList';
import AvailabilityChecker from '@/components/AvailabilityChecker';
import type { CatalogRoom, Equipment } from '@/types/room';

function App() {
  const [rooms, setRooms] = useState<CatalogRoom[]>(mockRooms);
  const [selectedRoomId, setSelectedRoomId] = useState(mockRooms[0].id);
  const [attendeesInput, setAttendeesInput] = useState(DEFAULT_ATTENDEES);
  const [requiredEquipment, setRequiredEquipment] = useState<Equipment[]>([]);
  const [startLabel, setStartLabel] = useState(DEFAULT_START_LABEL);
  const [endLabel, setEndLabel] = useState(DEFAULT_END_LABEL);
  const [currentTime, setCurrentTime] = useState(DEFAULT_CURRENT_TIME);

  const attendees = useMemo(() => parseAttendees(attendeesInput), [attendeesInput]);

  const filteredRooms = useMemo(
    () => filterRooms(rooms, { attendees: attendees.value, equipment: requiredEquipment }),
    [rooms, attendees.value, requiredEquipment]
  );

  const activeRoom: CatalogRoom | null =
    filteredRooms.find((r) => r.id === selectedRoomId) ?? filteredRooms[0] ?? null;

  const toggleEquipment = (item: Equipment) => {
    setRequiredEquipment((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
    );
  };

  const toggleBlocked = () => {
    if (!activeRoom) return;
    const roomId = activeRoom.id;
    setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, blocked: !r.blocked } : r)));
  };

  const resetAll = () => {
    setRooms(mockRooms);
    setSelectedRoomId(mockRooms[0].id);
    setAttendeesInput(DEFAULT_ATTENDEES);
    setRequiredEquipment([]);
    setStartLabel(DEFAULT_START_LABEL);
    setEndLabel(DEFAULT_END_LABEL);
    setCurrentTime(DEFAULT_CURRENT_TIME);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-800">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <CalendarClock className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                Smart Campus Room Availability
              </h1>
              <p className="text-sm text-slate-500">
                Check if a room is free for your chosen time slot — instantly.
              </p>
            </div>
          </div>
        </header>

        <div className="mb-6 flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <Clock className="h-4 w-4 text-emerald-600" />
            Current reference time (&quot;now&quot;)
          </div>
          <div className="flex items-center gap-3">
            <input
              type="time"
              value={minutesToLabel(currentTime)}
              onChange={(e) => {
                const m = labelToMinutes(e.target.value);
                if (m !== null) setCurrentTime(m);
              }}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              id="current-time"
              aria-label="Current reference time"
            />
            <span className="text-xs text-slate-400">{minutesToLabel(currentTime)}</span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
            <RoomFilterForm
              attendeesInput={attendeesInput}
              attendeesHint={attendees.hint}
              onAttendeesChange={setAttendeesInput}
              selectedEquipment={requiredEquipment}
              onToggleEquipment={toggleEquipment}
              matchCount={filteredRooms.length}
              totalCount={rooms.length}
            />
            <RoomList
              rooms={filteredRooms}
              selectedRoomId={activeRoom?.id ?? null}
              onSelectRoom={setSelectedRoomId}
            />
          </div>

          <div className="lg:col-span-2">
            <AvailabilityChecker
              room={activeRoom}
              currentTime={currentTime}
              startLabel={startLabel}
              endLabel={endLabel}
              onStartChange={setStartLabel}
              onEndChange={setEndLabel}
              onToggleBlocked={toggleBlocked}
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={resetAll}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 active:scale-[0.99]"
          >
            <RotateCcw className="h-4 w-4" /> Reset to defaults
          </button>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-500">
          <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-600">
            <Info className="h-4 w-4 text-slate-400" /> Validation rules
          </p>
          <ul className="list-inside list-disc space-y-0.5">
            <li>Start must be ≥ 00:00 and before end; end ≤ 24:00.</li>
            <li>Start must be strictly after the current reference time.</li>
            <li>Booking duration cannot exceed 120 minutes (120 is allowed).</li>
            <li>Blocked rooms cannot be booked.</li>
            <li>No overlaps with existing bookings (touching endpoints allowed).</li>
            <li>Rooms must seat all attendees and have every selected equipment item.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;
