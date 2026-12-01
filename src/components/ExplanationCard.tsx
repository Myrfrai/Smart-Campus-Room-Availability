import { useEffect, useState } from 'react';
import { Sparkles, AlertTriangle } from 'lucide-react';
import { requestExplanation } from '@/services/explain';
import type { ExplanationInput, MockAiMode } from '@/services/explain';

/**
 * A single user-requested explanation run. The nonce lets the parent re-run the
 * request on repeated clicks of the same data; the parent resets it to null to
 * hide the explanation whenever inputs change.
 */
export type ExplanationRequest = ExplanationInput & { nonce: number };

interface ExplanationCardProps {
  request: ExplanationRequest | null;
  mode?: MockAiMode;
}

type ExplanationState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; text: string }
  | { status: 'fallback'; text: string };

/**
 * Displays the AI-generated explanation for an explicit user request only.
 * The AI text is always rendered with a visible "AI-generated" label and a
 * distinct style so users never confuse it with the official booking status.
 */
export default function ExplanationCard({ request, mode = 'success' }: ExplanationCardProps) {
  const [state, setState] = useState<ExplanationState>({ status: 'idle' });

  useEffect(() => {
    if (!request) {
      setState({ status: 'idle' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    requestExplanation(
      {
        roomName: request.roomName,
        available: request.available,
        reasons: request.reasons,
        start: request.start,
        end: request.end,
      },
      { mode }
    ).then((outcome) => {
      if (cancelled) return;
      setState(
        outcome.ok
          ? { status: 'ready', text: outcome.text }
          : { status: 'fallback', text: outcome.fallback }
      );
    });
    return () => {
      cancelled = true;
    };
  }, [request, mode]);

  if (state.status === 'idle' || !request) return null;

  return (
    <div
      className="rounded-lg border border-slate-200 bg-slate-50 p-3"
      data-testid="ai-explanation"
    >
      <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
        <Sparkles className="h-3.5 w-3.5 text-slate-400" />
        AI-generated explanation
        <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
          Not official
        </span>
      </p>
      {state.status === 'loading' ? (
        <p className="mt-1 animate-pulse text-xs text-slate-400">
          Generating explanation…
        </p>
      ) : (
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{state.text}</p>
      )}
      {state.status === 'fallback' && (
        <p className="mt-1 flex items-center gap-1 text-[10px] text-amber-600">
          <AlertTriangle className="h-3 w-3" />
          Shown instead of an AI answer after a temporary failure.
        </p>
      )}
    </div>
  );
}
