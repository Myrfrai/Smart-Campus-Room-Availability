import { Check, Users } from 'lucide-react';
import { EQUIPMENT_OPTIONS } from '@/types/room';
import type { Equipment } from '@/types/room';
import { inputClassFor } from '@/components/formStyles';

interface RoomFilterFormProps {
  attendeesInput: string;
  attendeesHint: string | null;
  onAttendeesChange: (value: string) => void;
  selectedEquipment: Equipment[];
  onToggleEquipment: (item: Equipment) => void;
  matchCount: number;
  totalCount: number;
}

export default function RoomFilterForm({
  attendeesInput,
  attendeesHint,
  onAttendeesChange,
  selectedEquipment,
  onToggleEquipment,
  matchCount,
  totalCount,
}: RoomFilterFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor="attendees"
          className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
        >
          <Users className="h-4 w-4 text-slate-400" /> Attendees
        </label>
        <input
          id="attendees"
          type="number"
          inputMode="numeric"
          min={1}
          value={attendeesInput}
          onChange={(e) => onAttendeesChange(e.target.value)}
          aria-invalid={attendeesHint !== null}
          className={inputClassFor(attendeesHint !== null)}
        />
        {attendeesHint && <p className="mt-1 text-xs text-red-600">{attendeesHint}</p>}
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-slate-700">Required equipment</legend>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_OPTIONS.map((item) => {
            const checked = selectedEquipment.includes(item);
            return (
              <label
                key={item}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition focus-within:ring-2 focus-within:ring-emerald-500 ${
                  checked
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => onToggleEquipment(item)}
                />
                {checked && <Check className="h-3.5 w-3.5" />}
                {item}
              </label>
            );
          })}
        </div>
      </fieldset>

      <p className="text-xs text-slate-500">
        Showing <span className="font-semibold text-slate-700">{matchCount}</span> of {totalCount}{' '}
        rooms
      </p>
    </div>
  );
}
