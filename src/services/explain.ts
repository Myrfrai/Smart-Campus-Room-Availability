import { minutesToLabel } from '@/services/availability';

/**
 * Mock AI explanation adapter. The deterministic checker in availability.ts stays
 * authoritative: this module only produces a short human-readable explanation of
 * an already-computed AvailabilityResult, never a decision.
 *
 * No network, no secrets: the adapter is local and deterministic, with simulated
 * failure modes ('timeout' | 'error') so the fallback path can be tested.
 *
 * Input fields are capped at MAX_INPUT_LENGTH and output at MAX_OUTPUT_LENGTH;
 * anything over budget or over the sentence limit degrades to the fixed fallback.
 */

export type MockAiMode = 'success' | 'timeout' | 'error';

export interface ExplanationInput {
  roomName: string;
  available: boolean;
  reasons: string[];
  start: number;
  end: number;
}

export type ExplanationOutcome =
  | { ok: true; text: string }
  | { ok: false; fallback: string };

export const EXPLANATION_TIMEOUT_MS = 3000;
export const MAX_EXPLANATION_SENTENCES = 2;
export const MAX_INPUT_LENGTH = 200;
export const MAX_OUTPUT_LENGTH = 400;
export const FALLBACK_EXPLANATION =
  'The AI explanation is temporarily unavailable. The Available/Unavailable status shown above remains the official result.';

/** Counts sentence-ending punctuation groups; a text with > 2 is rejected as unsafe. */
export function countSentences(text: string): number {
  const matches = text.match(/[^.!?]+[.!?]+(\s|$)/g);
  return matches ? matches.length : 0;
}

export function isWithinSentenceLimit(text: string): boolean {
  return countSentences(text) <= MAX_EXPLANATION_SENTENCES;
}

/** Catches long strings with no sentence punctuation, which the sentence count cannot see. */
export function isWithinOutputLength(text: string): boolean {
  return text.length <= MAX_OUTPUT_LENGTH;
}

function validateInput(input: ExplanationInput): boolean {
  return (
    typeof input.roomName === 'string' &&
    input.roomName.trim().length > 0 &&
    input.roomName.trim().length <= MAX_INPUT_LENGTH &&
    typeof input.available === 'boolean' &&
    Array.isArray(input.reasons) &&
    input.reasons.every((r) => typeof r === 'string' && r.length <= MAX_INPUT_LENGTH) &&
    Number.isFinite(input.start) &&
    Number.isFinite(input.end)
  );
}

/**
 * Deterministic mock generation: at most two sentences derived from the official
 * result. Only the first rejection reason is used, keeping the sentence budget.
 */
export function buildMockExplanation(input: ExplanationInput): string {
  const slot = `${minutesToLabel(input.start)}–${minutesToLabel(input.end)}`;
  if (input.available) {
    return `${input.roomName} is free between ${slot} because no booking rule blocks this slot. This summary is generated from the official checker result.`;
  }
  const reason = input.reasons[0] ?? 'one or more booking rules are not satisfied';
  const withReason = `${input.roomName} is unavailable for ${slot} because ${reason.charAt(0).toLowerCase()}${reason.slice(1)} The official reasons are listed above.`;
  if (isWithinSentenceLimit(withReason)) return withReason;
  // The embedded reason text itself is multi-sentence; keep the budget instead.
  return `${input.roomName} is unavailable for ${slot} because a booking rule is not satisfied. The official reasons are listed above.`;
}

/**
 * The mock adapter itself: resolves with generated text after a simulated delay.
 * In 'timeout' mode it delays far beyond any sane deadline; in 'error' mode it
 * rejects. Never throws for expected caller-side handling — callers use
 * requestExplanation, which catches everything.
 */
export function mockExplanationAdapter(
  input: ExplanationInput,
  mode: MockAiMode = 'success'
): Promise<string> {
  if (!validateInput(input)) {
    return Promise.reject(new Error('Invalid explanation input'));
  }
  const delayMs = mode === 'timeout' ? 60_000 : 300;
  return new Promise<string>((resolve, reject) => {
    setTimeout(() => {
      if (mode === 'error') {
        reject(new Error('Simulated adapter failure'));
        return;
      }
      resolve(buildMockExplanation(input));
    }, delayMs);
  });
}

/**
 * Runs the adapter with a hard timeout, validates the returned text against the
 * sentence budget, and degrades to a fixed fallback on any failure — input
 * problems, adapter errors, timeouts, or oversized/unsafe output.
 */
export async function requestExplanation(
  input: ExplanationInput,
  options?: { mode?: MockAiMode; timeoutMs?: number }
): Promise<ExplanationOutcome> {
  if (!validateInput(input)) {
    return { ok: false, fallback: FALLBACK_EXPLANATION };
  }
  const timeoutMs = options?.timeoutMs ?? EXPLANATION_TIMEOUT_MS;
  try {
    const timer = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Explanation timed out')), timeoutMs);
    });
    const text = await Promise.race([
      mockExplanationAdapter(input, options?.mode ?? 'success'),
      timer,
    ]);
    if (
      typeof text !== 'string' ||
      text.trim().length === 0 ||
      !isWithinSentenceLimit(text) ||
      !isWithinOutputLength(text)
    ) {
      return { ok: false, fallback: FALLBACK_EXPLANATION };
    }
    return { ok: true, text: text.trim() };
  } catch {
    return { ok: false, fallback: FALLBACK_EXPLANATION };
  }
}
