import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  DoorClosed,
  CheckCircle2,
  XCircle,
  Info,
  Lock,
  LockOpen,
  Sparkles,
} from 'lucide-react';
import { inputClassFor } from '@/components/formStyles';
import ExplanationCard, { type ExplanationRequest } from '@/components/ExplanationCard';
import {
  MAX_BOOKING_MINUTES,
  getAvailabilityResult,
  getTimeHints,
  minutesToLabel,
  parseTimeRange,
} from '@/services/availability';
import type { AvailabilityResult, CatalogRoom } from '@/types/room';
import type { MockAiMode } from '@/services/explain';

interface AvailabilityCheckerProps {
  room: CatalogRoom | null;
  currentTime: number;
  startLabel: string;
  endLabel: string;
  explanationMode?: MockAiMode;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  onToggleBlocked: () => void;
}

export default function AvailabilityChecker({
  room,
  currentTime,
  startLabel,
  endLabel,
  explanationMode,
  onStartChange,
  onEndChange,
  onToggleBlocked,
}: AvailabilityCheckerProps) {
  const range = useMemo(() => parseTimeRange(startLabel, endLabel), [startLabel, endLabel]);
  const bookings = room?.bookings ?? [];

  const hints = useMemo(
    () => getTimeHints(range, currentTime, room, bookings),
    [range, currentTime, room, bookings]
  );

  const result = useMemo(
    () => getAvailabilityResult(range, currentTime, room, bookings),
    [range, currentTime, room, bookings]
  );

  const durationMin = range.valid && range.end > range.start ? range.end - range.start : null;

  const hasFieldHints = hints.start !== null || hints.end !== null || hints.overlap !== null;
  const canExplain = room !== null && result !== null && range.valid && !hasFieldHints;

  const [explanationRequest, setExplanationRequest] = useState<ExplanationRequest | null>(null);

  // The explanation is user-triggered: reset it whenever any input changes so a
  // stale AI text is never shown against a new official result.
  useEffect(() => {
    setExplanationRequest(null);
  }, [room, currentTime, startLabel, endLabel]);

  const handleExplain = () => {
    if (!result || !canExplain || !room) return;
    setExplanationRequest((prev) => ({
      roomName: result.roomName ?? room.name,
      available: result.available,
      reasons: result.reasons,
      start: range.start,
      end: range.end,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  };

  return (
    <aside className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="space-y-3">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-700">
          <Clock className="h-4 w-4 text-slate-400" />
          Check a time slot
        </h2>

        {room && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
            <p className="text-sm font-medium text-slate-700">{room.name}</p>
            <button
              type="button"
              onClick={onToggleBlocked}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition active:scale-[0.98] ${
                room.blocked
                  ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
              aria-pressed={room.blocked}
            >
              {room.blocked ? (
                <>
                  <Lock className="h-3.5 w-3.5" /> Blocked — tap to unblock
                </>
              ) : (
                <>
                  <LockOpen className="h-3.5 w-3.5" /> Open — tap to block
                </>
              )}
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Start</label>
            <input
              type="time"
              value={startLabel}
              onChange={(e) => onStartChange(e.target.value)}
              className={inputClassFor(hints.start !== null)}
              aria-label="Start time"
              aria-invalid={hints.start !== null}
            />
            {hints.start && <p className="mt-1 text-xs text-red-600">{hints.start}</p>}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">End</label>
            <input
              type="time"
              value={endLabel}
              onChange={(e) => onEndChange(e.target.value)}
              className={inputClassFor(hints.end !== null)}
              aria-label="End time"
              aria-invalid={hints.end !== null}
            />
            {hints.end && <p className="mt-1 text-xs text-red-600">{hints.end}</p>}
          </div>
        </div>

        {hints.overlap && <p className="text-xs font-medium text-red-600">{hints.overlap}</p>}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Info className="h-3.5 w-3.5 text-slate-400" />
          {durationMin !== null ? (
            <span>
              Duration:{' '}
              <span
                className={
                  durationMin > MAX_BOOKING_MINUTES
                    ? 'font-semibold text-red-600'
                    : 'font-medium text-slate-700'
                }
              >
                {durationMin} min
              </span>{' '}
              · max {MAX_BOOKING_MINUTES} min
            </span>
          ) : (
            <span>
              Max {MAX_BOOKING_MINUTES} min. Times run 00:00–24:00 on a single reference day.
            </span>
          )}
        </div>

        {result && <ResultBanner result={result} />}

        <button
          type="button"
          onClick={handleExplain}
          disabled={!canExplain}
          className={
            canExplain
              ? 'flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 active:scale-[0.98]'
              : 'flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-400'
          }
        >
          <Sparkles className="h-3.5 w-3.5" />
          Explain availability
        </button>

        <ExplanationCard request={explanationRequest} mode={explanationMode} />
      </div>

      <div>
        <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-700">
          <DoorClosed className="h-4 w-4 text-slate-400" />
          Existing bookings
        </h3>
        {!room ? (
          <p className="text-sm text-slate-400">Adjust the filters to see a room&apos;s bookings.</p>
        ) : bookings.length === 0 ? (
          <p className="text-sm text-slate-400">No existing bookings for this room.</p>
        ) : (
          <ul className="space-y-2">
            {bookings.map((b) => (
              <li key={b.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                <p className="text-sm font-medium text-slate-700">{b.title}</p>
                <p className="text-xs text-slate-500">
                  {minutesToLabel(b.start)}–{minutesToLabel(b.end)} · {b.bookedBy}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

const bannerConfig = {
  available: {
    icon: CheckCircle2,
    container: 'border-emerald-200 bg-emerald-50',
    titleRow: 'text-emerald-800',
    body: 'text-emerald-700',
    label: 'Available',
  },
  unavailable: {
    icon: XCircle,
    container: 'border-red-200 bg-red-50',
    titleRow: 'text-red-800',
    body: 'text-red-700',
    label: 'Unavailable',
  },
} as const;

function ResultBanner({ result }: { result: AvailabilityResult }) {
  const config = result.available ? bannerConfig.available : bannerConfig.unavailable;
  const Icon = config.icon;

  return (
    <div className={`rounded-lg border p-4 ${config.container}`} role="status" aria-live="polite">
      <div className={`flex items-center gap-2 ${config.titleRow}`}>
        <Icon className="h-5 w-5" />
        <p className="font-semibold">{config.label}</p>
      </div>
      {result.available ? (
        <p className={`mt-1 text-sm ${config.body}`}>
          {result.roomName} is free for your selected interval.
        </p>
      ) : (
        <ul className={`mt-1.5 space-y-1 text-sm ${config.body}`}>
          {result.reasons.map((r, i) => (
            <li key={i} className="flex gap-1.5">
              <span className="mt-0.5">•</span> {r}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
